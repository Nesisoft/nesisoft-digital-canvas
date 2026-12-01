import type { Plugin } from "vite";
import { DEFAULT_ESTIMATOR, type EstimatorConfig } from "../shared/estimator.js";

const ID = "virtual:estimator-snapshot";
const RESOLVED_ID = `\0${ID}`;

const LISTS = ["types", "sizes", "features", "designs", "approaches", "paces"] as const;

/**
 * `import snapshot from "virtual:estimator-snapshot"`: the cost calculator's
 * saved price list (/admin → Pricing) as the live site served it when this
 * build ran, or null. src/hooks/useEstimator.ts shows it until the current
 * list arrives, so the prerendered pages (the calculator, the cost article's
 * prices, the AI page) carry real prices rather than the starting ones in
 * shared/estimator.js. Prices saved after the build still show: the page
 * fetches them as it loads.
 *
 * Fetched once per build, so the browser bundle and the prerender's server
 * bundle hold the same list and hydrate cleanly. If the live site can't be
 * reached (offline, its first deploy), the build carries on with null, and
 * the starting prices stand in as before. `npm run dev` doesn't fetch it.
 */
export function estimatorSnapshotPlugin(siteUrl: string): Plugin {
  let isBuild = false;
  return {
    name: "nesisoft-estimator-snapshot",
    configResolved(config) {
      isBuild = config.command === "build";
    },
    resolveId(id) {
      return id === ID ? RESOLVED_ID : undefined;
    },
    async load(id) {
      if (id !== RESOLVED_ID) return undefined;
      const snapshot = isBuild ? await liveEstimator(`${siteUrl}/api/estimator`) : null;
      return `export default ${JSON.stringify(snapshot)};`;
    },
  };
}

type Cache = typeof globalThis & { __nesisoftEstimatorSnapshot?: Map<string, Promise<EstimatorConfig | null>> };

/**
 * The prerender builds its server bundle in a second Vite build, which loads
 * this file again, so the fetch is shared on globalThis: both builds get the
 * same answer.
 */
function liveEstimator(url: string): Promise<EstimatorConfig | null> {
  const cache = ((globalThis as Cache).__nesisoftEstimatorSnapshot ??= new Map());
  if (!cache.has(url)) cache.set(url, fetchEstimator(url));
  return cache.get(url)!;
}

async function fetchEstimator(url: string): Promise<EstimatorConfig | null> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(10_000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const saved = (await response.json()) as Partial<EstimatorConfig>;
    const config = { ...DEFAULT_ESTIMATOR, ...saved };
    const problem = shapeProblem(config);
    if (problem) throw new Error(problem);
    console.log(`\n[prices] building with the live price list from ${url}\n`);
    return config;
  } catch (err) {
    console.warn(
      `\n[prices] couldn't read the live price list (${url}): ${(err as Error).message}. ` +
        "Prerendered pages use the starting prices in shared/estimator.js until the saved ones load.\n"
    );
    return null;
  }
}

/** What's wrong with a price list, if the calculator couldn't use it. */
function shapeProblem(config: EstimatorConfig): string | null {
  if (!(config.usdRate > 0)) return "no exchange rate";
  if (!(config.spread?.low > 0 && config.spread?.high > 0)) return "no price range";
  for (const list of LISTS) {
    const options = config[list] as unknown;
    if (!Array.isArray(options) || options.length === 0) return `no ${list}`;
    if (!options.every((option) => typeof option?.id === "string")) return `${list} without ids`;
  }
  const priced = [...config.types, ...config.features].every((option) => typeof option.price === "number");
  const multiplied = [...config.sizes, ...config.designs, ...config.approaches, ...config.paces].every(
    (option) => typeof option.factor === "number" && typeof option.weeksFactor === "number"
  );
  return priced && multiplied ? null : "a price or multiplier isn't a number";
}
