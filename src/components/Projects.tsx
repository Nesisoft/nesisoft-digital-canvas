import { Link } from "react-router-dom";
import { Section, SectionHeading } from "@/components/ui/section";
import { ProjectCard } from "@/components/ProjectCard";
import { useProjects } from "@/hooks/useProjects";
import { fitGrid } from "@/lib/fitGrid";
import { cn } from "@/lib/utils";

// The homepage shows a taste; /portfolio lists everything (and /platforms and /projects each kind).
const MAX_PLATFORMS = 4;
const MAX_CLIENT_PROJECTS = 3;

function GroupHeading({ title, link, linkLabel }: { title: string; link: string; linkLabel: string }) {
  return (
    <div className="mb-6 flex items-baseline justify-between gap-4">
      <h3 className="text-sm font-medium uppercase tracking-wider text-slate-400">{title}</h3>
      <Link to={link} className="text-sm font-medium text-violet-300 hover:text-violet-200">
        {linkLabel} →
      </Link>
    </div>
  );
}

const CAROUSEL_ITEM =
  "shrink-0 basis-[82%] snap-start rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090b] sm:basis-[55%] md:basis-auto md:shrink";

/**
 * The homepage's work: our platforms, then client projects. Each group sizes
 * itself to what's published (one project gets a wide card; two share the
 * row; a short last row is centred), a group with nothing in it is left out,
 * and so is the section when both are empty.
 */
const Projects = () => {
  const projects = useProjects();
  const platforms = projects.filter((p) => p.type === "Internal platform").slice(0, MAX_PLATFORMS);
  const clientProjects = projects.filter((p) => p.type === "Client work").slice(0, MAX_CLIENT_PROJECTS);
  if (!platforms.length && !clientProjects.length) return null;

  const platformGrid = fitGrid(platforms.length, { sm: 2, lg: 4 });
  const clientGrid = fitGrid(clientProjects.length, { md: 2, lg: 3 });
  const description =
    platforms.length && clientProjects.length
      ? "Our own platforms and client builds making a difference across Africa."
      : platforms.length
        ? "Platforms we build and run for everyday problems across Africa."
        : "Software we've built for businesses across Africa.";

  return (
    <Section id="projects">
      <SectionHeading eyebrow="Work" title="Selected projects" description={description} />

      {platforms.length > 0 && (
        <div className="mt-16">
          <GroupHeading title="Our platforms" link="/platforms" linkLabel="All platforms" />
          {platforms.length === 1 ? (
            <ProjectCard project={platforms[0]} heading="h4" layout="wide" />
          ) : (
            <div className={cn("grid gap-6", platformGrid.columns)}>
              {platforms.map((project, i) => (
                <ProjectCard
                  key={project.slug}
                  project={project}
                  heading="h4"
                  className={platformGrid.item(i)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {clientProjects.length > 0 && (
        <div className="mt-16">
          <GroupHeading title="Client work" link="/projects" linkLabel="More projects" />
          {clientProjects.length === 1 ? (
            <ProjectCard project={clientProjects[0]} heading="h4" layout="wide" />
          ) : (
            // A swipeable row on phones, a grid from tablets up.
            <div
              className={cn(
                "-mx-6 flex snap-x snap-mandatory gap-5 overflow-x-auto px-6 pb-4 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:mx-0 md:grid md:gap-6 md:overflow-visible md:px-0 md:pb-0",
                clientGrid.columns
              )}
            >
              {clientProjects.map((project, i) => (
                <ProjectCard
                  heading="h4"
                  key={project.slug}
                  project={project}
                  className={cn(CAROUSEL_ITEM, clientGrid.item(i))}
                />
              ))}
            </div>
          )}
        </div>
      )}

      <div className="mt-12 flex justify-center">
        <Link
          to="/portfolio"
          className="inline-flex h-11 items-center rounded-lg border border-white/15 px-5 text-sm font-medium text-white transition-colors hover:bg-white/[0.06]"
        >
          See the full portfolio <span aria-hidden className="ml-2">→</span>
        </Link>
      </div>
    </Section>
  );
};

export default Projects;
