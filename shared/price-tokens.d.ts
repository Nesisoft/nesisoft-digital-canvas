/** Types for shared/price-tokens.js (prices in a blog post, from the cost calculator's price list). */

import type { EstimatorConfig } from "./estimator.js";

export const PRICE_TOKEN: RegExp;
export function fillPrices(markdown: string, config?: EstimatorConfig): string;
export function unfilledPrices(text: string | null | undefined): string[];
