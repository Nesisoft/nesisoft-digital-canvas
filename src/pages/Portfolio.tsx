import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, FolderOpen, Lock, SearchX } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Seo, breadcrumbsJsonLd } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader, PageShell } from "@/components/ui/page-shell";
import { Section } from "@/components/ui/section";
import { ProjectCard } from "@/components/ProjectCard";
import { ProjectFilterBar } from "@/components/ProjectFilters";
import { useProjectFilters } from "@/hooks/useProjectFilters";
import { useProjects } from "@/hooks/useProjects";
import { fitGrid } from "@/lib/fitGrid";
import { cn } from "@/lib/utils";
import type { Project } from "@/data/projects";

type Kind = "all" | Project["type"];
const KINDS: { kind: Kind; label: string }[] = [
  { kind: "all", label: "All work" },
  { kind: "Client work", label: "Client projects" },
  { kind: "Internal platform", label: "Our platforms" },
];

/**
 * /portfolio: everything we've built in one list, client projects and our
 * own platforms, in the order set in /admin. /projects and /platforms stay
 * as the pages for each kind on its own.
 */
const Portfolio = () => {
  const everything = useProjects();
  const [kind, setKind] = useState<Kind>("all");
  const counts = {
    all: everything.length,
    "Client work": everything.filter((p) => p.type === "Client work").length,
    "Internal platform": everything.filter((p) => p.type === "Internal platform").length,
  };
  // The switch only means something when there is some of each.
  const mixed = counts["Client work"] > 0 && counts["Internal platform"] > 0;
  const ofKind = kind === "all" ? everything : everything.filter((p) => p.type === kind);
  // Filters whenever they can narrow the list, even a short one (three platforms).
  const filters = useProjectFilters(ofKind, { minProjects: 2 });
  const projects = filters.shown;
  const grid = fitGrid(projects.length, { md: 2, lg: 3 });
  const anyNda = projects.some((p) => p.nda && p.type === "Client work");

  const choose = (next: Kind) => {
    setKind(next);
    // A filter chosen for one kind may not exist in the other.
    filters.clear();
  };

  return (
    <>
      <Seo
        title="Portfolio: Client Projects and Our Platforms"
        description="Everything Nesisoft has built: web, mobile and custom software for clients across Africa, and the platforms we build and run ourselves. Filter by industry or technology."
        jsonLd={breadcrumbsJsonLd([
          { name: "Home", path: "/" },
          { name: "Portfolio", path: "/portfolio" },
        ])}
      />
      <PageShell>
        <Navbar />
        <PageHeader
          eyebrow="Portfolio"
          title="Everything we've built"
          description="Software we've built for businesses across Africa, and the platforms we build and run ourselves. Open any one for the full story."
        />
        <Section className="pt-0">
          {mixed && (
            <div role="group" aria-label="Show" className="mb-6 flex flex-wrap gap-2">
              {KINDS.map(({ kind: k, label }) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={kind === k}
                  onClick={() => choose(k)}
                  className={cn(
                    "inline-flex h-11 items-center gap-2 rounded-xl border px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400",
                    kind === k
                      ? "border-violet-400/40 bg-violet-500/15 text-violet-100"
                      : "border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.06] hover:text-white"
                  )}
                >
                  {label}
                  <span className={cn("text-xs", kind === k ? "text-violet-200" : "text-slate-500")}>{counts[k]}</span>
                </button>
              ))}
            </div>
          )}
          <ProjectFilterBar state={filters} noun={kind === "Internal platform" ? "platforms" : "projects"} />
          {anyNda && (
            <div className="mb-8 flex items-start gap-3 border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-300 md:items-center">
              <Lock aria-hidden className="mt-0.5 h-4 w-4 flex-shrink-0 text-violet-300 md:mt-0" />
              <p>
                <span className="font-medium text-white">We keep to NDAs.</span> Projects marked{" "}
                <span className="font-medium text-white">Under NDA</span> leave out the client's name and
                anything that would identify them. Yours would get the same care.
              </p>
            </div>
          )}
          {everything.length === 0 ? (
            <EmptyState
              title="Our portfolio is on the way"
              description="We're writing up what we've built. Tell us what you're building and we'll share examples like it."
              icon={<FolderOpen className="h-5 w-5" />}
            />
          ) : projects.length === 0 ? (
            <EmptyState
              title="Nothing matches"
              description="Try another industry, service or technology."
              icon={<SearchX className="h-5 w-5" />}
              action={
                <Button
                  variant="outline"
                  onClick={filters.clear}
                  className="rounded-lg border-white/15 bg-white/[0.02] text-white hover:bg-white/[0.06] hover:text-white"
                >
                  Clear filters
                </Button>
              }
            />
          ) : projects.length === 1 ? (
            <ProjectCard project={projects[0]} heading="h2" layout="wide" showType={mixed} />
          ) : (
            <div className={cn("grid gap-6", grid.columns)}>
              {projects.map((project, i) => (
                <ProjectCard key={project.slug} project={project} heading="h2" showType={mixed} className={grid.item(i)} />
              ))}
            </div>
          )}
          <div className="mt-12 flex flex-col items-start gap-4 border-t border-white/10 pt-8 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-slate-300">Have a project like these in mind? We'll come back with a plan, a timeline and an estimate.</p>
            <div className="flex flex-wrap gap-3">
              <Button asChild className="h-11 bg-violet-600 px-5 text-white hover:bg-violet-500">
                <Link to="/contact">
                  Start a project <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" className="h-11 border-white/15 bg-transparent px-5 text-white hover:bg-white/[0.06] hover:text-white">
                <Link to="/app-cost-calculator">Estimate the cost</Link>
              </Button>
            </div>
          </div>
        </Section>
        <Footer />
      </PageShell>
    </>
  );
};

export default Portfolio;
