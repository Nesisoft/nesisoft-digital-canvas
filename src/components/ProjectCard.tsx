import { Link } from "react-router-dom";
import { ArrowUpRight, Lock, MapPin } from "lucide-react";
import { resolveImage } from "@/lib/api";
import { cn } from "@/lib/utils";
import { projectPath, type Project } from "@/data/projects";

/** "Under NDA" marker for client work delivered under a non-disclosure agreement. */
export function NdaBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 border border-white/15 bg-slate-950/80 px-2.5 py-1 text-xs font-medium text-slate-100 backdrop-blur",
        className
      )}
    >
      <Lock aria-hidden className="h-3 w-3" />
      Under NDA
    </span>
  );
}

/**
 * A project card: platforms open their product page, client work its case
 * study. `heading` keeps the page's outline in order: h2 straight under a
 * page title, h3 under a section heading (the default), h4 under a group title.
 * `layout="wide"` lays it out sideways (image beside the text) for a list
 * that holds just this one project, so it fills the row instead of sitting
 * alone in the first column.
 */
export function ProjectCard({
  project,
  className,
  heading: Heading = "h3",
  layout = "card",
  showType = false,
}: {
  project: Project;
  className?: string;
  heading?: "h2" | "h3" | "h4";
  layout?: "card" | "wide";
  /** Say whether it's client work or our own platform, for a list that mixes them. */
  showType?: boolean;
}) {
  const wide = layout === "wide";
  return (
    <Link to={projectPath(project)} className={className}>
      <div
        className={cn(
          "group flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] transition-colors hover:border-violet-500/30 hover:bg-white/[0.05]",
          wide && "md:flex-row"
        )}
      >
        <div
          className={cn(
            "relative aspect-[16/10] overflow-hidden",
            wide && "md:aspect-auto md:min-h-[22rem] md:w-1/2 md:flex-shrink-0 lg:w-[55%]"
          )}
        >
          <img
            src={resolveImage(project.image)}
            alt={project.name}
            loading="lazy"
            className={cn(
              "h-full w-full object-cover transition-transform duration-500 group-hover:scale-105",
              wide && "md:absolute md:inset-0"
            )}
          />
          <span className="absolute left-3 top-3 rounded-full border border-white/10 bg-slate-950/70 px-3 py-1 text-xs font-medium text-slate-200 backdrop-blur">
            {project.category}
          </span>
          {project.nda && project.type === "Client work" && <NdaBadge className="absolute right-3 top-3" />}
        </div>
        <div className={cn("flex flex-1 flex-col p-6", wide && "md:justify-center md:p-10")}>
          {showType && (
            <p className="mb-2 font-mono text-[0.7rem] font-medium uppercase tracking-[0.14em] text-gold-300">
              {project.type === "Internal platform" ? "Our platform" : "Client project"}
            </p>
          )}
          <Heading
            className={cn(
              "mb-2 text-lg font-semibold text-white",
              wide && "md:mb-3 md:font-display md:text-3xl md:font-bold md:tracking-tight"
            )}
          >
            {project.name}
          </Heading>
          {project.type === "Client work" && project.country?.trim() && (
            <p className={cn("mb-2 flex items-center gap-1.5 text-sm text-slate-400", wide && "md:mb-3")}>
              <MapPin aria-hidden className="h-3.5 w-3.5" />
              {project.country}
            </p>
          )}
          {wide && project.tagline && (
            <p className="mb-3 hidden text-lg font-medium text-violet-200 md:block">{project.tagline}</p>
          )}
          <p
            className={cn(
              "mb-4 flex-1 text-sm leading-relaxed text-slate-300",
              wide && "md:mb-8 md:flex-none md:text-base"
            )}
          >
            {project.description}
          </p>
          <span className="inline-flex items-center text-sm font-medium text-violet-400">
            {project.type === "Internal platform" ? "View platform" : "View project"}
            <ArrowUpRight className="ml-1 h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}
