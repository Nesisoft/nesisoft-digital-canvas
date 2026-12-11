import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Briefcase, Lock, SearchX } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Seo, breadcrumbsJsonLd } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader, PageShell } from "@/components/ui/page-shell";
import { Section } from "@/components/ui/section";
import { ProjectCard } from "@/components/ProjectCard";
import { useProjects } from "@/hooks/useProjects";
import { fitGrid } from "@/lib/fitGrid";
import { cn } from "@/lib/utils";
import type { Project } from "@/data/projects";
import { techList } from "@/lib/techLogos";

type FilterKey = "industry" | "service" | "technology";
type Filters = Record<FilterKey, string>;
const NO_FILTERS: Filters = { industry: "", service: "", technology: "" };

/** What each project offers to filter on, read from what was entered in /admin. */
const VALUES: Record<FilterKey, (p: Project) => string[]> = {
  industry: (p) => [p.category],
  service: (p) => p.services ?? [],
  // Under the names the case study shows them by: "NodeJS" and "Node.js" are one choice.
  technology: (p) => techList([...(p.technologies ?? []), ...(p.stack ?? []).flatMap((g) => g.items ?? [])]).map((t) => t.name),
};
const LABELS: Record<FilterKey, string> = { industry: "Industry", service: "Service", technology: "Technology" };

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

/** Filters help once there are a few projects to choose between. */
const MIN_PROJECTS_TO_FILTER = 4;

/** /projects: every client project, each linking to its case study. */
const ClientProjects = () => {
  const allProjects = useProjects().filter((p) => p.type === "Client work");
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const groups = (Object.keys(LABELS) as FilterKey[])
    .map((key) => ({ key, choices: allProjects.length >= MIN_PROJECTS_TO_FILTER ? options(allProjects, key) : [] }))
    .filter((group) => group.choices.length > 0);
  const filtering = groups.some((g) => filters[g.key]);
  const projects = allProjects.filter((p) =>
    groups.every(({ key }) => !filters[key] || valuesOf(p, key).includes(filters[key]))
  );
  // Sized to what's shown: one lies sideways across the row, two share
  // it, and a short last row is centred.
  const grid = fitGrid(projects.length, { md: 2, lg: 3 });

  return (
    <>
      <Seo
        title="Client Projects & Case Studies"
        description="Web, mobile and custom software Nesisoft has built for clients across Africa, from fintech and e-commerce to healthcare and logistics. Some of it under NDA."
        jsonLd={breadcrumbsJsonLd([
          { name: "Home", path: "/" },
          { name: "Projects", path: "/projects" },
        ])}
      />
      <PageShell>
        <Navbar />
        <PageHeader
          eyebrow="Client work"
          title="Projects we've built for clients"
          description="Web, mobile and custom software for businesses across Africa. Open any project for the challenge, our approach and the result."
        />
        <Section className="pt-0">
          {allProjects.length > 0 && (
            <div className="mb-8 flex items-start gap-3 border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-300 md:items-center">
              <Lock aria-hidden className="mt-0.5 h-4 w-4 flex-shrink-0 text-violet-300 md:mt-0" />
              <p>
                <span className="font-medium text-white">We keep to NDAs.</span> Projects marked{" "}
                <span className="font-medium text-white">Under NDA</span> leave out the client's name and
                anything that would identify them. Yours would get the same care.
              </p>
            </div>
          )}
          {groups.length > 0 && (
            <div className="mb-8 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-end">
                {groups.map(({ key, choices }) => (
                  <label key={key} className="flex min-w-0 flex-col gap-1.5 md:w-56">
                    <span className="text-xs font-medium uppercase tracking-wider text-slate-400">{LABELS[key]}</span>
                    <select
                      value={filters[key]}
                      onChange={(event) => setFilters((f) => ({ ...f, [key]: event.target.value }))}
                      className="h-11 w-full rounded-xl border border-white/10 bg-[#111114] px-3 text-sm text-white outline-none transition-colors focus:border-violet-400/60 focus:ring-2 focus:ring-violet-400/20"
                    >
                      <option value="">All</option>
                      {choices.map((choice) => (
                        <option key={choice} value={choice}>
                          {choice}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
                <p className="text-sm text-slate-400 md:ml-auto md:pb-3" aria-live="polite">
                  {filtering ? `${projects.length} of ${allProjects.length} projects` : `${allProjects.length} projects`}
                  {filtering && (
                    <button
                      type="button"
                      onClick={() => setFilters(NO_FILTERS)}
                      className="ml-3 font-medium text-violet-300 hover:text-violet-200"
                    >
                      Clear
                    </button>
                  )}
                </p>
              </div>
            </div>
          )}
          {allProjects.length > 0 && projects.length === 0 ? (
            <EmptyState
              title="No projects match"
              description="Try another industry, service or technology."
              icon={<SearchX className="h-5 w-5" />}
              action={
                <Button
                  variant="outline"
                  onClick={() => setFilters(NO_FILTERS)}
                  className="rounded-lg border-white/15 bg-white/[0.02] text-white hover:bg-white/[0.06] hover:text-white"
                >
                  Clear filters
                </Button>
              }
            />
          ) : projects.length === 0 ? (
            <EmptyState
              title="Case studies are on the way"
              description="We're writing up recent client work. Tell us what you're building and we'll share examples like it."
              icon={<Briefcase className="h-5 w-5" />}
            />
          ) : projects.length === 1 ? (
            <ProjectCard project={projects[0]} heading="h2" layout="wide" />
          ) : (
            <div className={cn("grid gap-6", grid.columns)}>
              {projects.map((project, i) => (
                <ProjectCard key={project.slug} project={project} heading="h2" className={grid.item(i)} />
              ))}
            </div>
          )}
          <div className="mt-12 flex flex-col items-start gap-4 border-t border-white/10 pt-8 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-slate-300">
              Looking for our own products?{" "}
              <Link to="/platforms" className="font-medium text-violet-300 hover:text-violet-200">
                See our platforms
              </Link>
              .
            </p>
            <Button asChild className="h-11 bg-violet-600 px-5 text-white hover:bg-violet-500">
              <Link to="/contact">
                Start a project <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </Section>
        <Footer />
      </PageShell>
    </>
  );
};

export default ClientProjects;
