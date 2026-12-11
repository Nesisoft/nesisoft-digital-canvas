import { useState } from "react";
import type { Project } from "@/data/projects";
import { techList } from "@/lib/techLogos";

/**
 * Industry, service and technology filters for a list of projects (/projects
 * and /portfolio); ProjectFilterBar draws them. Filter state is local rather
 * than in the URL, so the prerendered page and the browser agree on first
 * render.
 */

export type FilterKey = "industry" | "service" | "technology";
type Filters = Record<FilterKey, string>;
const NO_FILTERS: Filters = { industry: "", service: "", technology: "" };

/** What each project offers to filter on, read from what was entered in /admin. */
const VALUES: Record<FilterKey, (p: Project) => string[]> = {
  industry: (p) => [p.category],
  service: (p) => p.services ?? [],
  // Under the names the case study shows them by: "NodeJS" and "Node.js" are one choice.
  technology: (p) =>
    techList([...(p.technologies ?? []), ...(p.stack ?? []).flatMap((g) => g.items ?? [])]).map((t) => t.name),
};
export const FILTER_LABELS: Record<FilterKey, string> = {
  industry: "Industry",
  service: "Service",
  technology: "Technology",
};

const valuesOf = (p: Project, key: FilterKey) =>
  Array.from(new Set(VALUES[key](p).map((v) => v?.trim()).filter(Boolean)));

/**
 * The choices for one filter, most used first. A choice every project shares
 * narrows nothing, so it's left out, and a filter with fewer than two
 * choices isn't shown at all.
 */
function options(projects: Project[], key: FilterKey): string[] {
  const counts = new Map<string, number>();
  for (const p of projects) for (const v of valuesOf(p, key)) counts.set(v, (counts.get(v) ?? 0) + 1);
  const useful = [...counts].filter(([, n]) => n < projects.length);
  if (useful.length < 2) return [];
  return useful.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([v]) => v);
}

/** By default, filters wait until there are a few projects to choose between. */
const MIN_PROJECTS_TO_FILTER = 4;

/**
 * The filters for a list and the projects they leave. `minProjects` lowers
 * the threshold: at 2, a filter appears whenever it can narrow the list (a
 * choice every project shares is never offered, so it can't be a dead end).
 */
export function useProjectFilters(projects: Project[], { minProjects = MIN_PROJECTS_TO_FILTER } = {}) {
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const groups = (Object.keys(FILTER_LABELS) as FilterKey[])
    .map((key) => ({ key, choices: projects.length >= Math.max(2, minProjects) ? options(projects, key) : [] }))
    .filter((group) => group.choices.length > 0);
  const filtering = groups.some((g) => filters[g.key]);
  const shown = projects.filter((p) =>
    groups.every(({ key }) => !filters[key] || valuesOf(p, key).includes(filters[key]))
  );
  return {
    groups,
    filters,
    filtering,
    shown,
    total: projects.length,
    set: (key: FilterKey, value: string) => setFilters((f) => ({ ...f, [key]: value })),
    clear: () => setFilters(NO_FILTERS),
  };
}

export type ProjectFilterState = ReturnType<typeof useProjectFilters>;
