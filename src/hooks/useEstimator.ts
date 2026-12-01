import { useQuery } from "@tanstack/react-query";
import snapshot from "virtual:estimator-snapshot";
import { fetchEstimator } from "@/lib/api";
import { DEFAULT_ESTIMATOR, type EstimatorConfig } from "@shared/estimator.js";

/**
 * Until the live list arrives: the saved prices as they were when the site
 * was built (scripts/estimator-snapshot-plugin.ts), or the starting prices
 * in shared/estimator.js if the build couldn't read them. Prerendered pages
 * are rendered with this too, so they hydrate without a mismatch.
 */
const BUILT_IN: EstimatorConfig = snapshot ?? DEFAULT_ESTIMATOR;

/**
 * The cost calculator's price list, edited in /admin → Pricing: used by the
 * calculator, the AI development page and banner, and the prices in blog
 * posts (shared/price-tokens.js). The built-in list stands in until the live
 * one arrives, so they work at once (and in the prerendered page).
 */
export function useEstimator(): EstimatorConfig {
  const { data } = useQuery({
    queryKey: ["estimator"],
    queryFn: fetchEstimator,
    placeholderData: BUILT_IN,
  });
  return data ?? BUILT_IN;
}
