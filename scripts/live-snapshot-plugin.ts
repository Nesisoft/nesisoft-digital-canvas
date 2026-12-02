import path from "node:path";
import { pathToFileURL } from "node:url";
import type { Plugin } from "vite";
import { DEFAULT_ESTIMATOR, type EstimatorConfig } from "../shared/estimator.js";

/**
 * What the live site is publishing when this build runs, so the prerendered
 * pages show it rather than the copies bundled with the code:
 *
 *   import prices from "virtual:estimator-snapshot"   the price list (/admin → Pricing)
 *   import projects from "virtual:projects-snapshot"  the published projects (/admin → Projects)
 *   import posts from "virtual:posts-snapshot"        the published blog posts, without their text
 *
 * Each is the API's answer, or null if it couldn't be read. The hooks that
 * use them (src/hooks/useEstimator.ts, useProjects.ts) show this until the
 * current data arrives, so anything changed after the build still shows once
 * the page loads. publishedProjects() gives the prerender and the sitemap the
 * same list (scripts/site-routes.ts), so a project drafted in /admin gets no
 * page and no sitemap entry, and one added there gets both. publishedPosts()
 * does the same for the blog, with each post's text for its page.
 *
 * Fetched once per build and shared on globalThis: the prerender builds its
 * server bundle in a second Vite build that loads this file again, and both
 * bundles must hold the same data to hydrate cleanly. If the live site can't
 * be reached (offline, its first deploy), the build carries on with null and
 * the bundled copies stand in, as before. `npm run dev` fetches nothing.
 */

const SNAPSHOTS = {
  estimator: { path: "/api/estimator", label: "price list", read: readEstimator },
  projects: { path: "/api/projects", label: "published projects", read: readProjects },
} as const;
type Name = keyof typeof SNAPSHOTS;

const virtualId = (name: Name) => `virtual:${name}-snapshot`;

const POSTS_ID = "virtual:posts-snapshot";

export function liveSnapshotPlugin(siteUrl: string): Plugin {
  let isBuild = false;
  let root = process.cwd();
  return {
    name: "nesisoft-live-snapshot",
    configResolved(config) {
      isBuild = config.command === "build";
      root = config.root;
    },
    resolveId(id) {
      const name = (Object.keys(SNAPSHOTS) as Name[]).find((n) => virtualId(n) === id);
      return name || id === POSTS_ID ? `\0${id}` : undefined;
    },
    async load(id) {
      if (id === `\0${POSTS_ID}`) {
        // The lists only need each post's summary; an article's text travels
        // with its own prerendered page (prerender-plugin.ts).
        const posts = isBuild ? await publishedPosts(root) : null;
        const summaries = posts?.map(({ content: _content, ...summary }) => summary) ?? null;
        return `export default ${JSON.stringify(summaries)};`;
      }
      const name = (Object.keys(SNAPSHOTS) as Name[]).find((n) => `\0${virtualId(n)}` === id);
      if (!name) return undefined;
      const data = isBuild ? await liveSnapshot(siteUrl, name) : null;
      return `export default ${JSON.stringify(data)};`;
    },
  };
}

/** A published project, as the prerender and sitemap need it. */
export interface PublishedProject {
  slug: string;
  platform: boolean;
}

/** The projects the live site publishes, or null if it couldn't be read. */
export async function publishedProjects(siteUrl: string): Promise<PublishedProject[] | null> {
  const projects = await liveSnapshot(siteUrl, "projects");
  return projects?.map((p) => ({ slug: p.slug, platform: p.type === "Internal platform" })) ?? null;
}

/** A blog post as the public API serves it (BlogPost in src/lib/api.ts). */
export interface LivePost {
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  image: string;
  category: string;
  author: string;
  date: string;
  readTime: string;
}

/**
 * The blog posts the live site will publish once this deploy is done, newest
 * first, or null. Unlike projects this can't come from the live API: a deploy
 * copies its Markdown files into the database only after the build
 * (deploy.js), so the API doesn't have a post added in this commit yet and
 * can't tell it from one unpublished in /admin. A build with the database
 * (DATABASE_URL, as production deploys have) asks it directly, applying the
 * deploy's own rules (server/src/buildPosts.js). Without it (previews, local
 * builds) this is null and the Markdown files are used, as before.
 */
export function publishedPosts(root: string): Promise<LivePost[] | null> {
  const cache = ((globalThis as Cache).__nesisoftLiveSnapshots ??= new Map());
  const key = `posts:${root}`;
  if (!cache.has(key)) cache.set(key, readPosts(root));
  return cache.get(key) as Promise<LivePost[] | null>;
}

async function readPosts(root: string): Promise<LivePost[] | null> {
  if (!process.env.DATABASE_URL) {
    console.log("\n[live] no DATABASE_URL: the blog is built from the Markdown files\n");
    return null;
  }
  try {
    // Loaded by path at run time, so Vite doesn't bundle server code into its config.
    const url = pathToFileURL(path.join(root, "server", "src", "buildPosts.js")).href;
    const { postsForBuild } = (await import(url)) as { postsForBuild: () => Promise<LivePost[]> };
    const posts = await postsForBuild();
    console.log(`\n[live] building the blog from the database: ${posts.length} published posts\n`);
    return posts;
  } catch (err) {
    console.warn(
      `\n[live] couldn't read the blog posts from the database: ${(err as Error).message}. ` +
        "The blog is built from the Markdown files.\n"
    );
    return null;
  }
}

type Cache = typeof globalThis & { __nesisoftLiveSnapshots?: Map<string, Promise<unknown>> };

function liveSnapshot(siteUrl: string, name: "estimator"): Promise<EstimatorConfig | null>;
function liveSnapshot(siteUrl: string, name: "projects"): Promise<LiveProject[] | null>;
function liveSnapshot(siteUrl: string, name: Name): Promise<unknown>;
function liveSnapshot(siteUrl: string, name: Name): Promise<unknown> {
  const cache = ((globalThis as Cache).__nesisoftLiveSnapshots ??= new Map());
  const url = `${siteUrl}${SNAPSHOTS[name].path}`;
  if (!cache.has(url)) cache.set(url, fetchSnapshot(url, name));
  return cache.get(url)!;
}

async function fetchSnapshot(url: string, name: Name): Promise<unknown> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(10_000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = SNAPSHOTS[name].read(await response.json());
    console.log(`\n[live] building with the live site's ${SNAPSHOTS[name].label} (${url})\n`);
    return data;
  } catch (err) {
    console.warn(
      `\n[live] couldn't read the live site's ${SNAPSHOTS[name].label} (${url}): ${(err as Error).message}. ` +
        "Prerendered pages use the copy bundled with the code until the live one loads.\n"
    );
    return null;
  }
}

const LISTS = ["types", "sizes", "features", "designs", "approaches", "paces"] as const;

/** The price list, or a throw saying why the calculator couldn't use it. */
function readEstimator(saved: unknown): EstimatorConfig {
  const config = { ...DEFAULT_ESTIMATOR, ...(saved as Partial<EstimatorConfig>) };
  if (!(config.usdRate > 0)) throw new Error("no exchange rate");
  if (!(config.spread?.low > 0 && config.spread?.high > 0)) throw new Error("no price range");
  for (const list of LISTS) {
    const options = config[list] as unknown;
    if (!Array.isArray(options) || options.length === 0) throw new Error(`no ${list}`);
    if (!options.every((option) => typeof option?.id === "string")) throw new Error(`${list} without ids`);
  }
  const priced = [...config.types, ...config.features].every((option) => typeof option.price === "number");
  const multiplied = [...config.sizes, ...config.designs, ...config.approaches, ...config.paces].every(
    (option) => typeof option.factor === "number" && typeof option.weeksFactor === "number"
  );
  if (!priced || !multiplied) throw new Error("a price or multiplier isn't a number");
  return config;
}

interface LiveProject {
  slug: string;
  name: string;
  type: "Internal platform" | "Client work";
}

const SLUG = /^[a-z0-9][a-z0-9-]*$/;

/**
 * The published projects, or a throw. An empty list is a real answer (every
 * project drafted); a project without a usable slug, name or type means the
 * response isn't what the site expects, so none of it is used.
 */
function readProjects(data: unknown): LiveProject[] {
  if (!Array.isArray(data)) throw new Error("not a list");
  for (const p of data) {
    if (typeof p?.slug !== "string" || !SLUG.test(p.slug)) throw new Error("a project without a slug");
    if (typeof p.name !== "string" || !p.name) throw new Error(`${p.slug} has no name`);
    if (p.type !== "Internal platform" && p.type !== "Client work") throw new Error(`${p.slug} has no type`);
  }
  return data as LiveProject[];
}
