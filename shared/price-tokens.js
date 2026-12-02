/**
 * Prices in a blog post that come from the cost calculator's price list
 * (/admin → Pricing), so an article always quotes the same numbers as the
 * calculator. Write a placeholder in the post's Markdown and it's replaced
 * with the figure when the post is shown (figures here at December 2026's prices):
 *
 *   {{price from:website}}        GH₵4,300          the "from" price of a project type
 *   {{price typical:website}}     GH₵6,800–10,000   a medium build, custom design, no extra features
 *   {{weeks typical:website}}     2–4 weeks         (also weeks from:<type>)
 *   {{price feature:payments}}    GH₵3,000          what a feature adds
 *   {{price estimate:type=mobile&approach=ai-assisted}}   GH₵24,000–36,000   any estimate's range
 *   {{weeks estimate:type=mobile&approach=ai-assisted}}   5–10 weeks         and its weeks
 *   {{cost size:large}}           60% more          a size, design, approach or pace's price,
 *   {{time pace:fast}}            25% less time     or its timeline, against the default option
 *   {{estimate type=webapp&size=medium&features=accounts,payments&design=custom&approach=traditional&pace=standard}}
 *        **GH₵30,000–46,000** over 8–13 weeks ([see this estimate](/app-cost-calculator?…))
 *
 * `estimate` (on its own, or after `price` or `weeks`) takes the answers as
 * the calculator's own link has them, so the query from "Copy a link" can be
 * pasted in (with or without the address in front of it); answers left out
 * use the calculator's defaults: a medium build, custom design, traditional
 * team, standard pace and no extra features.
 *
 * A placeholder is filled from the saved price list. If that list no longer
 * has something it names (a feature that was removed, say), the starting
 * prices in shared/estimator.js fill it instead; if they don't have it
 * either, it's left as written, so the mistake shows. The build fails if a
 * bundled post leaves one unfilled (scripts/prerender-plugin.ts).
 *
 * Placeholders work in a post's text only, not in its title or excerpt: those
 * also go into feeds and link previews, which are made without the price list.
 */

import {
  CURRENCY_SYMBOLS,
  DEFAULT_ESTIMATOR,
  computeEstimate,
  defaultOption,
  estimatePath,
  featureApplies,
  formatNumber,
  formatRange,
  formatWeeks,
  resolveSelection,
  startingEstimate,
  typicalEstimate,
} from "./estimator.js";

/** One placeholder: `{{<kind> <what>}}`. Global: reset lastIndex before reusing it with exec or test. */
export const PRICE_TOKEN = /\{\{\s*(price|weeks|cost|time|estimate)\s+([^\s{}]+)\s*\}\}/g;

const MULTIPLIER_LISTS = { size: "sizes", design: "designs", approach: "approaches", pace: "paces" };

const byId = (list, id) => list.find((option) => option.id === id);

const cedis = (amount) => `${CURRENCY_SYMBOLS.GHS}${formatNumber(amount)}`;

/** "60% more" or "25% less" (with " time" after it for a timeline). */
function change(option, base, key, suffix) {
  if (!(base[key] > 0)) return null;
  const percent = Math.round((option[key] / base[key] - 1) * 100);
  return `${Math.abs(percent)}% ${percent < 0 ? "less" : "more"}${suffix}`;
}

/** The estimate for a calculator link's answers, and that link; null if this price list can't price them. */
function estimateFor(answers, config) {
  const params = new URLSearchParams(answers.includes("?") ? answers.slice(answers.indexOf("?") + 1) : answers);
  const type = byId(config.types, params.get("type"));
  if (!type) return null;
  // Everything it names has to be in this price list, or the figure would
  // quietly leave part of the example out.
  for (const [key, list] of Object.entries(MULTIPLIER_LISTS)) {
    const id = params.get(key);
    if (id && !byId(config[list], id)) return null;
  }
  const features = (params.get("features") ?? "").split(",").filter(Boolean);
  for (const id of features) {
    const feature = byId(config.features, id);
    if (!feature || !featureApplies(feature, type)) return null;
  }

  const selection = resolveSelection(config, {
    type: type.id,
    size: params.get("size") ?? undefined,
    design: params.get("design") ?? undefined,
    approach: params.get("approach") ?? undefined,
    pace: params.get("pace") ?? undefined,
    features,
  });
  const link = estimatePath({
    type: type.id,
    size: selection.size.id,
    design: selection.design.id,
    approach: selection.approach.id,
    pace: selection.pace.id,
    features: selection.features.map((feature) => feature.id),
  });
  return { estimate: computeEstimate(config, selection), link };
}

/** A placeholder's text from one price list, or null if that list can't fill it. */
function fill(kind, what, config) {
  if (kind === "estimate") {
    const found = estimateFor(what, config);
    if (!found) return null;
    const { estimate, link } = found;
    return `**${formatRange(estimate)}** over ${formatWeeks(estimate)} ([see this estimate](${link}))`;
  }

  const colon = what.indexOf(":");
  if (colon < 1) return null;
  const scope = what.slice(0, colon);
  const id = what.slice(colon + 1);

  if (kind === "price" && scope === "feature") {
    const feature = byId(config.features, id);
    return feature ? cedis(feature.price) : null;
  }
  if ((kind === "price" || kind === "weeks") && scope === "estimate") {
    const found = estimateFor(id, config);
    if (!found) return null;
    return kind === "weeks" ? formatWeeks(found.estimate) : formatRange(found.estimate);
  }
  if ((kind === "price" || kind === "weeks") && (scope === "from" || scope === "typical")) {
    const type = byId(config.types, id);
    if (!type) return null;
    const estimate = scope === "from" ? startingEstimate(config, type) : typicalEstimate(config, type);
    if (kind === "weeks") return formatWeeks(estimate);
    return scope === "from" ? cedis(estimate.low) : formatRange(estimate);
  }
  if ((kind === "cost" || kind === "time") && MULTIPLIER_LISTS[scope]) {
    const options = config[MULTIPLIER_LISTS[scope]];
    const option = byId(options, id);
    if (!option) return null;
    return kind === "cost"
      ? change(option, defaultOption(options), "factor", "")
      : change(option, defaultOption(options), "weeksFactor", " time");
  }
  return null;
}

/** Markdown with its price placeholders filled from a price list (the saved one, as the calculator has it). */
export function fillPrices(markdown, config = DEFAULT_ESTIMATOR) {
  if (!markdown) return markdown;
  return markdown.replace(
    PRICE_TOKEN,
    (token, kind, what) => fill(kind, what, config) ?? fill(kind, what, DEFAULT_ESTIMATOR) ?? token
  );
}

/** The placeholders neither price list can fill (typos, mostly), as written. */
export function unfilledPrices(text) {
  return [...(text ?? "").matchAll(PRICE_TOKEN)].map((match) => match[0]);
}
