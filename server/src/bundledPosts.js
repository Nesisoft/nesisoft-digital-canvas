import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * The Markdown posts bundled with the site (src/content/blog): reading them,
 * fingerprinting them, and deciding what a production deploy does with each.
 * Shared by the deploy's sync (syncBundledPosts in seed.js), which copies
 * them into the database, and the build (postsForBuild in buildPosts.js),
 * which prerenders what that sync will leave published. Keeping the decision
 * here, in one place, is what keeps those two from disagreeing. No side
 * effects on import: the build loads this in Vite's process.
 */

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const BLOG_DIR = path.join(__dirname, "..", "..", "src", "content", "blog");

export function parseFrontmatter(raw) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(raw);
  if (!match) return { data: {}, body: raw };
  const data = {};
  for (const line of match[1].split(/\r?\n/)) {
    const idx = line.indexOf(":");
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    let value = line.slice(idx + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (key) data[key] = value;
  }
  return { data, body: raw.slice(match[0].length) };
}

export const blogFiles = () => fs.readdirSync(BLOG_DIR).filter((f) => f.endsWith(".md"));
const md5 = (text) => createHash("md5").update(text).digest("hex");

// The fields a Markdown post sets, in a fixed order (see postHash).
export const POST_FIELDS = ["title", "excerpt", "content", "image", "category", "author", "date"];

/** One Markdown post: its slug, the hash of the file, and its column values. */
export function readBundledPost(file) {
  const raw = fs.readFileSync(path.join(BLOG_DIR, file), "utf8");
  const { data, body } = parseFrontmatter(raw);
  const slug = file.replace(/\.md$/, "");
  return {
    slug,
    fileHash: md5(raw),
    values: {
      title: data.title || slug,
      excerpt: data.excerpt || "",
      content: body.trim(),
      image: data.image || "",
      category: data.category || "Uncategorized",
      author: data.author || "Nesisoft Team",
      date: data.date ? new Date(data.date) : new Date(),
    },
  };
}

/**
 * A fingerprint of a post's content: a blog_posts row, or a file's values.
 * Recorded when a file is copied in, to tell later whether /admin has changed
 * the post since. Migration 010 stores some, so keep the recipe as it is.
 * (`published` isn't part of it: unpublishing alone doesn't count as an edit.)
 */
export function postHash(post) {
  return md5(
    JSON.stringify(
      POST_FIELDS.map((field) => (field === "date" ? new Date(post.date).toISOString() : post[field]))
    )
  );
}

// post_hash for a post that's left to /admin: no real fingerprint matches it.
export const LEFT_TO_ADMIN = "";

/**
 * What a deploy's sync does with one bundled post, given its bundled_posts
 * row (`tracked`, if any; migration 010 explains the columns) and its
 * blog_posts row (`row`, if any):
 *
 *   "left-already"      left to /admin before; nothing to do
 *   "unchanged"         the file is as last copied in; nothing to do
 *   "deleted-in-admin"  copied in before and removed in /admin since: stays gone
 *   "add"               a new file: copied in (published)
 *   "edited-in-admin"   changed in /admin since it was copied in: left to /admin
 *   "follow-file"       untouched in /admin: the database takes the file's version
 *
 * After "left-already", "unchanged" and "edited-in-admin" the database's
 * version is the post; after "add" and "follow-file" the file's is. Whether
 * it's published is the row's own `published` (a new file is published).
 */
export function bundledPostAction(post, tracked, row) {
  if (tracked?.post_hash === LEFT_TO_ADMIN) return "left-already";
  if (tracked?.post_hash && tracked.file_hash === post.fileHash) return "unchanged";
  if (!row) return tracked ? "deleted-in-admin" : "add";
  // Is the post still as it was copied in? With a recorded fingerprint,
  // compare with it; without one (a slug the database had before it was
  // tracked), go by whether it has ever been saved in /admin.
  const untouched = tracked?.post_hash
    ? postHash(row) === tracked.post_hash
    : row.updated_at.getTime() === row.created_at.getTime();
  return untouched ? "follow-file" : "edited-in-admin";
}
