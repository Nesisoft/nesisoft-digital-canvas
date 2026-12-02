import type { Plugin } from "vite";
import { DEFAULT_ESTIMATOR, type EstimatorConfig } from "../shared/estimator.js";

/**
 * What the live site is publishing when this build runs, so the prerendered
 * pages show it rather than the copies bundled with the code:
 *
 *   import prices from "virtual:estimator-snapshot"   the price list (/admin → Pricing)
 *   import projects from "virtual:projects-snapshot"  the published projects (/admin → Projects)
 *
 * Each is the API's answer, or null if it couldn't be read. The hooks that
 * use them (src/hooks/useEstimator.ts, useProjects.ts) show this until the
 * current data arrives, so anything changed after the build still shows once
 * the page loads. publishedProjects() gives the prerender and the sitemap the
 * same list (scripts/site-routes.ts), so a project drafted in /admin gets no
 * page and no sitemap entry, and one added there gets both.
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

export function liveSnapshotPlugin(siteUrl: string): Plugin {
  let isBuild = false;
  return {
    name: "nesisoft-live-snapshot",
    configResolved(config) {
      isBuild = config.command === "build";
    },
    resolveId(id) {
      const name = (Object.keys(SNAPSHOTS) as Name[]).find((n) => virtualId(n) === id);
      return name ? `\0${id}` : undefined;
    },
    async load(id) {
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
