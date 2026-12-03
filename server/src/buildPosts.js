import fs from "node:fs";

import { BLOG_DIR, blogFiles, bundledPostAction, readBundledPost } from "./bundledPosts.js";
import { closePool, query } from "./db.js";
import { toPublicPost } from "./models/posts.js";

/**
 * The blog posts the live site will publish once this deploy is done, as the
 * public API serves them (newest first), for the build to prerender
 * (scripts/live-snapshot-plugin.ts).
 *
 * The build runs before the deploy's sync (deploy.js) copies the Markdown
 * files into the database, so the database alone can't say: a file added in
 * this commit isn't there yet. So for each file this asks what the sync will
 * do with it (bundledPostAction, the sync's own rule) and takes:
 *
 *   - a new file: published, with the file's text;
 *   - a file the database follows: the file's text, if its post is published;
 *   - a post edited in /admin: the database's text, if it's published;
 *   - a post deleted in /admin, or unpublished there: nothing.
 *
 * Posts that exist only in the database (written in /admin) are added if
 * published. Reads only, and closes its connection when done, so the build
 * can exit.
 */
export async function postsForBuild() {
  try {
    const files = fs.existsSync(BLOG_DIR) ? blogFiles().map(readBundledPost) : [];
    const { rows: trackedRows } = await query("select slug, file_hash, post_hash from bundled_posts");
    const { rows } = await query("select * from blog_posts");
    const tracked = new Map(trackedRows.map((row) => [row.slug, row]));
    const bySlug = new Map(rows.map((row) => [row.slug, row]));

    const posts = [];
    for (const file of files) {
      const row = bySlug.get(file.slug);
      bySlug.delete(file.slug);
      const action = bundledPostAction(file, tracked.get(file.slug), row);
      if (action === "add") {
        posts.push(fromFile(file));
      } else if (row?.published && action !== "deleted-in-admin") {
        posts.push(action === "follow-file" ? fromFile(file) : toPublicPost(row));
      }
    }
    for (const row of bySlug.values()) {
      if (row.published) posts.push(toPublicPost(row));
    }
    return posts.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  } finally {
    await closePool();
  }
}

/** A file's post as the API will serve it once the sync has copied it in. */
const fromFile = (file) => toPublicPost({ slug: file.slug, ...file.values });
