import type { ReactNode } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  Clock,
  Handshake,
  Layers3,
  Lock,
  MapPin,
  Quote,
  Users,
  type LucideIcon,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Seo, breadcrumbsJsonLd } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader, PageShell } from "@/components/ui/page-shell";
import { Section, SectionHeading } from "@/components/ui/section";
import { Paragraphs } from "@/components/AboutBits";
import { siteConfig } from "@/config/site";
import { fetchProject, resolveImage } from "@/lib/api";
import { useProjects } from "@/hooks/useProjects";
import { projectPath, type Module, type Project } from "@/data/projects";
import { NdaBadge, ProjectCard } from "@/components/ProjectCard";
import { balancedColumns, fitGrid } from "@/lib/fitGrid";
import { cn } from "@/lib/utils";

const statusClass = {
  Completed: "border-emerald-400/25 bg-emerald-400/10 text-emerald-200",
  "In development": "border-sky-400/25 bg-sky-400/10 text-sky-200",
  "Beta testing": "border-amber-400/25 bg-amber-400/10 text-amber-200",
};

const eyebrow = "font-mono text-xs font-medium uppercase tracking-[0.16em] text-gold-300";
const card = "rounded-2xl border border-white/10 bg-white/[0.03]";

/** An image this page may load: https://, or a file on this site. */
const imageSrc = (src?: string) => (src && /^(https?:\/\/|\/[^/])/i.test(src) ? resolveImage(src) : "");
/** A link this page may open: https:// only. */
const safeLink = (href?: string) => (href && /^https?:\/\/\S+$/i.test(href) ? href : "");
const filled = (list?: string[]) => (list ?? []).map((item) => item.trim()).filter(Boolean);

/** A heading on the left and its content on the right, on wide screens. */
function SideBySide({ heading, children }: { heading: ReactNode; children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-12">
      <div>{heading}</div>
      <div>{children}</div>
    </div>
  );
}

/** One part of what we built: its text beside its screenshots, alternating sides. */
function ModuleRow({ module, index, name }: { module: Module; index: number; name: string }) {
  const images = filled(module.images).map(imageSrc).filter(Boolean);
  const text = (
    <div className={cn(!images.length && "max-w-3xl")}>
      <span className={eyebrow}>{String(index + 1).padStart(2, "0")}</span>
      {module.title && (
        <h3 className="mt-3 font-display text-2xl font-bold tracking-tight text-white md:text-3xl">
          {module.title}
        </h3>
      )}
      {module.description && <Paragraphs text={module.description} className="mt-4 leading-7 text-slate-300" />}
    </div>
  );
  if (!images.length) return text;
  const grid = fitGrid(images.length, { base: images.length > 1 ? 2 : 1 });
  return (
    <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-2 lg:gap-12">
      <div className={cn(index % 2 === 1 && "lg:order-2")}>{text}</div>
      <div className={cn("grid gap-3", grid.columns)}>
        {images.map((src, i) => (
          <img
            key={src}
            src={src}
            alt={`${name}: ${module.title || "screen"} ${images.length > 1 ? i + 1 : ""}`.trim()}
            loading="lazy"
            className={cn(
              "w-full border border-white/10 object-cover",
              images.length === 1 ? "aspect-[16/10]" : "aspect-[4/5]",
              grid.item(i)
            )}
          />
        ))}
      </div>
    </div>
  );
}

const ProjectDetails = () => {
  const { projectId } = useParams();
  const allProjects = useProjects();
  // The projects list (live, or bundled when the API is unreachable) already
  // holds this project: render it instantly and if the detail request fails.
  const listed = allProjects.find((p) => p.slug === projectId);
  const { data, isLoading } = useQuery({
    queryKey: ["project", projectId],
    queryFn: () => fetchProject(projectId!),
    enabled: !!projectId,
    retry: false,
    placeholderData: listed,
  });
  const project = data ?? listed;

  if (isLoading && !project) {
    return (
      <>
        <Seo title="Loading…" noindex />
        <PageShell>
          <Navbar />
          <PageHeader
            backTo="/projects"
            backLabel="All projects"
            eyebrow="Project"
            title="Loading project…"
            description="Fetching the latest case study."
          />
          <Footer />
        </PageShell>
      </>
    );
  }

  if (!project) {
    return (
      <>
        <Seo title="Project Not Found" noindex />
        <PageShell>
          <Navbar />
          <PageHeader
            backTo="/projects"
            backLabel="All projects"
            eyebrow="Project"
            title="Project not found"
            description="That project does not exist or may have moved."
          />
          <Section className="pt-0">
            <EmptyState
              title="No matching project"
              description="Browse the current project library from the homepage."
              action={
                <Button asChild className="rounded-lg bg-violet-600 text-white hover:bg-violet-500">
                  <Link to="/projects">
                    View projects
                  </Link>
                </Button>
              }
            />
          </Section>
          <Footer />
        </PageShell>
      </>
    );
  }

  // Platforms have product pages of their own.
  if (project.type === "Internal platform") return <Navigate to={projectPath(project)} replace />;

  return <CaseStudy project={project} allProjects={allProjects} />;
};

/**
 * A client project's case study. Every part is edited in /admin → Projects
 * and every part is optional: a section with nothing in it is left out, so a
 * case study with only a few details still reads as finished.
 */
function CaseStudy({ project, allProjects }: { project: Project; allProjects: Project[] }) {
  const challenges = filled(project.challenges);
  const services = filled(project.services);
  const goals = (project.goals ?? []).filter((g) => g.title || g.description);
  const process = (project.process ?? []).filter((s) => s.title || s.description);
  const modules = (project.modules ?? []).filter((m) => m.title || m.description || filled(m.images).length);
  const stack = (project.stack ?? []).filter((g) => filled(g.items).length);
  const results = (project.results ?? []).filter((r) => r.metric || r.title || r.description);
  const testimonials = (project.testimonials ?? []).filter((t) => t.quote?.trim());
  const technologies = filled(project.technologies);
  const features = filled(project.features);
  const about = project.about?.trim() ?? "";
  const client = project.nda ? "" : (project.client?.trim() ?? "");

  // Screenshots already shown with the part they belong to aren't repeated in the gallery.
  const moduleImages = new Set(modules.flatMap((m) => filled(m.images)));
  const gallery = filled(project.gallery).filter((src) => !moduleImages.has(src));

  const facts: { label: string; value: string; Icon: LucideIcon }[] = [
    { label: "Industry", value: project.category, Icon: Briefcase },
    { label: "Client", value: client, Icon: Handshake },
    { label: "Country", value: project.country ?? "", Icon: MapPin },
    { label: "Year", value: project.year ?? "", Icon: CalendarDays },
    { label: "Timeline", value: project.timeline, Icon: Clock },
    { label: "Team", value: project.teamSize, Icon: Users },
  ].filter((fact) => fact.value?.trim());

  // At a glance: the goals, the parts built and the results, side by side,
  // once at least two of them have something in them.
  const glance = [
    { title: "The goals", items: goals.map((g) => g.title).filter(Boolean) },
    { title: "What we built", items: modules.map((m) => m.title).filter(Boolean) },
    {
      title: "The results",
      items: results.map((r) => [r.metric, r.title].filter(Boolean).join(" ")).filter(Boolean),
    },
  ].filter((column) => column.items.length);

  // Other client work, the same industry first.
  const related = allProjects
    .filter((p) => p.type === "Client work" && p.slug !== project.slug)
    .sort((a, b) => Number(b.category === project.category) - Number(a.category === project.category))
    .slice(0, 3);

  // A second call to action halfway down, on a case study long enough to need one.
  const detailed = [about, challenges.length, goals.length, process.length, modules.length, results.length].filter(Boolean).length >= 3;

  const factGrid = fitGrid(facts.length, { base: 2, md: balancedColumns(facts.length, 3), lg: facts.length }, "fill");
  const glanceGrid = fitGrid(glance.length, { md: glance.length });
  const goalGrid = fitGrid(goals.length, { md: 2, lg: balancedColumns(goals.length, 3, 2) });
  const processGrid = fitGrid(process.length, { sm: 2, lg: balancedColumns(process.length, 4) }, "start");
  const stackGrid = fitGrid(stack.length, { sm: 2, lg: balancedColumns(stack.length, 3) });
  const featureGrid = fitGrid(features.length, { sm: 2 }, "fill");
  const resultGrid = fitGrid(results.length, { md: balancedColumns(results.length, 3, 2) });
  const quoteGrid = fitGrid(testimonials.length, { md: testimonials.length });
  const galleryGrid = fitGrid(gallery.length, { md: balancedColumns(gallery.length, 3, 2) });
  const relatedGrid = fitGrid(related.length, { md: 2, lg: 3 });

  // The one-line summary plus who built it fits a search snippet (~160 chars)
  // where the full description usually runs over. Projects are edited in
  // /admin, so fall back when either field was saved empty.
  const summary = project.description?.trim();
  const seoDescription = summary
    ? `${/[.!?]$/.test(summary) ? summary : `${summary}.`} Case study by Nesisoft, software developers in Accra, Ghana.`
    : project.fullDescription || siteConfig.description;

  return (
    <>
      <Seo
        title={`${project.name} Case Study`}
        description={seoDescription}
        image={project.image}
        type="article"
        jsonLd={breadcrumbsJsonLd([
          { name: "Home", path: "/" },
          { name: "Projects", path: "/projects" },
          { name: project.name, path: `/projects/${project.slug}` },
        ])}
      />
      <PageShell>
        <Navbar />
        <PageHeader
          backTo="/projects"
          backLabel="All projects"
          eyebrow="Case study"
          title={project.name}
          description={project.fullDescription}
        >
          <div className="flex flex-wrap gap-3">
            {project.nda && <NdaBadge className="px-3 py-1.5 text-sm" />}
            {project.category && (
              <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-sm text-slate-300">
                {project.category}
              </span>
            )}
            <span
              className={`rounded-full border px-3 py-1.5 text-sm ${statusClass[project.status as keyof typeof statusClass] ?? "border-white/15 bg-white/5 text-slate-200"}`}
            >
              {project.status}
            </span>
          </div>
        </PageHeader>

        <Section className="pt-0">
          {project.nda && (
            <div className="mb-6 flex items-start gap-3 border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-300">
              <Lock aria-hidden className="mt-0.5 h-4 w-4 flex-shrink-0 text-violet-300" />
              <p>
                <span className="font-medium text-white">Delivered under a non-disclosure agreement.</span>{" "}
                To respect it, we've left out the client's name and anything that would identify
                them. We're happy to walk you through the work on a call.{" "}
                <Link to="/contact" className="font-medium text-violet-300 hover:text-violet-200">
                  Get in touch
                </Link>
              </p>
            </div>
          )}
          {imageSrc(project.image) && (
            <div className="overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03]">
              <img
                src={imageSrc(project.image)}
                alt={project.name}
                className="h-[20rem] w-full object-cover opacity-90 sm:h-[24rem] md:h-[34rem]"
              />
            </div>
          )}
          {facts.length > 0 && (
            <dl
              className={cn(
                "mt-4 grid gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10",
                factGrid.columns
              )}
            >
              {facts.map(({ label, value, Icon }, i) => (
                <div key={label} className={cn("bg-[#09090b]/90 p-5", factGrid.item(i))}>
                  <Icon aria-hidden className="mb-3 h-5 w-5 text-violet-300" />
                  <dt className="text-sm text-slate-400">{label}</dt>
                  <dd className="mt-1 font-medium text-white">{value}</dd>
                </div>
              ))}
            </dl>
          )}
          {services.length > 0 && (
            <div className="mt-6 flex flex-wrap items-center gap-2">
              <span className="mr-2 text-sm text-slate-400">What we did:</span>
              {services.map((service) => (
                <span
                  key={service}
                  className="rounded-full border border-violet-400/25 bg-violet-500/10 px-3 py-1 text-sm text-violet-100"
                >
                  {service}
                </span>
              ))}
            </div>
          )}
        </Section>

        {glance.length >= 2 && (
          <Section className="border-y border-white/10 bg-white/[0.025]">
            <h2 className={eyebrow}>At a glance</h2>
            <div className={cn("mt-8 grid gap-6", glanceGrid.columns)}>
              {glance.map((column, i) => (
                <div key={column.title} className={cn(card, "p-6", glanceGrid.item(i))}>
                  <h3 className="font-display text-xl font-bold text-white">{column.title}</h3>
                  <ul className="mt-4 space-y-3">
                    {column.items.map((item) => (
                      <li key={item} className="flex items-start gap-3 text-slate-300">
                        <CheckCircle2 aria-hidden className="mt-0.5 h-5 w-5 flex-shrink-0 text-gold-300" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </Section>
        )}

        {about && (
          <Section>
            <SideBySide heading={<SectionHeading align="left" eyebrow="The client" title="About the project" />}>
              <Paragraphs text={about} className="text-lg leading-8 text-slate-300" />
            </SideBySide>
          </Section>
        )}

        {(project.challenge?.trim() || challenges.length > 0) && (
          <Section className={cn(about && "pt-0")}>
            <SideBySide heading={<SectionHeading align="left" eyebrow="The problem" title="Business challenges" />}>
              {project.challenge?.trim() && (
                <Paragraphs text={project.challenge} className="text-lg leading-8 text-slate-300" />
              )}
              {challenges.length > 0 && (
                <ul className={cn("space-y-3", project.challenge?.trim() && "mt-6")}>
                  {challenges.map((item, i) => (
                    <li key={item} className={cn(card, "flex items-start gap-4 p-5")}>
                      <span className="font-mono text-sm text-gold-300">{String(i + 1).padStart(2, "0")}</span>
                      <span className="text-slate-200">{item}</span>
                    </li>
                  ))}
                </ul>
              )}
            </SideBySide>
          </Section>
        )}

        {goals.length > 0 && (
          <Section className="border-y border-white/10 bg-white/[0.025]">
            <SectionHeading align="left" eyebrow="The brief" title="Project goals" />
            <div className={cn("mt-10 grid gap-6", goalGrid.columns)}>
              {goals.map((goal, i) => (
                <div key={goal.title || i} className={cn(card, "p-6 md:p-7", goalGrid.item(i))}>
                  <span className="font-mono text-sm text-gold-300">{String(i + 1).padStart(2, "0")}</span>
                  {goal.title && <h3 className="mt-3 text-xl font-semibold text-white">{goal.title}</h3>}
                  {goal.description && <p className="mt-3 leading-7 text-slate-300">{goal.description}</p>}
                </div>
              ))}
            </div>
          </Section>
        )}

        {detailed && (
          <Section className="py-10 md:py-12">
            <div className="flex flex-col items-start gap-6 border border-violet-400/20 bg-violet-500/[0.07] p-6 md:flex-row md:items-center md:justify-between md:p-8">
              <div>
                <h2 className="font-display text-2xl font-bold tracking-tight text-white">Building something similar?</h2>
                <p className="mt-2 max-w-xl text-slate-300">
                  Tell us what you have in mind, or get a price range for it in about two minutes.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Button asChild className="h-11 bg-violet-600 px-5 text-white hover:bg-violet-500">
                  <Link to="/contact">
                    Talk to us <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild variant="outline" className="h-11 border-white/15 bg-transparent px-5 text-white hover:bg-white/[0.06] hover:text-white">
                  <Link to="/app-cost-calculator">Estimate the cost</Link>
                </Button>
              </div>
            </div>
          </Section>
        )}

        {process.length > 0 && (
          <Section>
            <SectionHeading align="left" eyebrow="Our approach" title="How we worked" />
            <ol className={cn("mt-10 grid gap-6", processGrid.columns)}>
              {process.map((stage, i) => (
                <li key={stage.title || i} className={cn("border-t-2 border-violet-500/60 pt-5", processGrid.item(i))}>
                  <span className="font-mono text-sm text-gold-300">{String(i + 1).padStart(2, "0")}</span>
                  {stage.title && <h3 className="mt-2 text-lg font-semibold text-white">{stage.title}</h3>}
                  {stage.description && <p className="mt-2 leading-7 text-slate-300">{stage.description}</p>}
                </li>
              ))}
            </ol>
          </Section>
        )}

        {(modules.length > 0 || features.length > 0 || project.solution?.trim()) && (
          <Section className={cn(process.length > 0 && "pt-0")}>
            <SectionHeading
              align="left"
              eyebrow="The solution"
              title="What we built"
              description={project.solution?.trim() || undefined}
            />
            {modules.length > 0 && (
              <div className="mt-12 space-y-16 md:space-y-20">
                {modules.map((module, i) => (
                  <ModuleRow key={module.title || i} module={module} index={i} name={project.name} />
                ))}
              </div>
            )}
            {features.length > 0 && modules.length === 0 && (
              <div className={cn("mt-10 grid gap-4", featureGrid.columns)}>
                {features.map((feature, i) => (
                  <div key={feature} className={cn(card, "p-5", featureGrid.item(i))}>
                    <CheckCircle2 aria-hidden className="mb-4 h-5 w-5 text-gold-400" />
                    <p className="font-medium text-white">{feature}</p>
                  </div>
                ))}
              </div>
            )}
            {features.length > 0 && modules.length > 0 && (
              <div className="mt-14">
                <h3 className="text-sm font-medium uppercase tracking-wider text-slate-400">Key features</h3>
                <div className="mt-4 flex flex-wrap gap-2">
                  {features.map((feature) => (
                    <span key={feature} className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm text-slate-200">
                      <CheckCircle2 aria-hidden className="h-4 w-4 text-gold-300" />
                      {feature}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </Section>
        )}

        {(stack.length > 0 || technologies.length > 0) && (
          <Section className="border-y border-white/10 bg-white/[0.025]">
            <SectionHeading align="left" eyebrow="Stack" title="Technology used" />
            {stack.length > 0 ? (
              <div className={cn("mt-10 grid gap-4", stackGrid.columns)}>
                {stack.map((group, i) => (
                  <div key={group.group || i} className={cn(card, "p-6", stackGrid.item(i))}>
                    {group.group && <h3 className="font-semibold text-white">{group.group}</h3>}
                    <div className={cn("flex flex-wrap gap-2", group.group && "mt-4")}>
                      {filled(group.items).map((item) => (
                        <span key={item} className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-sm text-slate-300">
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-8 flex flex-wrap gap-3">
                {technologies.map((tech) => (
                  <span key={tech} className="rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm font-medium text-slate-300">
                    {tech}
                  </span>
                ))}
              </div>
            )}
          </Section>
        )}

        {(results.length > 0 || project.result?.trim()) && (
          <Section>
            <SectionHeading
              align="left"
              eyebrow="Outcome"
              title="Results"
              description={results.length > 0 ? project.result?.trim() || undefined : undefined}
            />
            {results.length > 0 ? (
              <div className={cn("mt-10 grid gap-6", resultGrid.columns)}>
                {results.map((r, i) => (
                  <div key={r.title || r.metric || i} className={cn(card, "p-6 md:p-7", resultGrid.item(i))}>
                    {r.metric && (
                      <p className="font-display text-4xl font-bold tracking-tight text-gold-300 md:text-5xl">{r.metric}</p>
                    )}
                    {r.title && <h3 className={cn("text-lg font-semibold text-white", r.metric && "mt-3")}>{r.title}</h3>}
                    {r.description && <p className="mt-2 leading-7 text-slate-300">{r.description}</p>}
                  </div>
                ))}
              </div>
            ) : (
              <div className={cn(card, "mt-8 flex items-start gap-4 p-6 md:p-8")}>
                <Layers3 aria-hidden className="mt-1 h-6 w-6 flex-shrink-0 text-violet-300" />
                <p className="text-lg leading-8 text-slate-200">{project.result}</p>
              </div>
            )}
          </Section>
        )}

        {testimonials.length > 0 && (
          <Section className="border-y border-white/10 bg-white/[0.025]">
            <SectionHeading align="left" eyebrow="In their words" title="What the client said" />
            <div className={cn("mt-10 grid gap-6", quoteGrid.columns, testimonials.length === 1 && "max-w-4xl")}>
              {testimonials.map((t, i) => {
                const company = project.nda ? "" : t.company?.trim();
                const byline = [t.role?.trim(), company].filter(Boolean).join(", ");
                const link = safeLink(t.link);
                return (
                  <figure key={i} className={cn(card, "p-6 md:p-8", quoteGrid.item(i))}>
                    <Quote aria-hidden className="h-7 w-7 text-violet-400" strokeWidth={1.5} />
                    <blockquote className="mt-5 text-lg leading-8 text-slate-100">
                      <p>“{t.quote.trim()}”</p>
                    </blockquote>
                    {(t.name || byline || link) && (
                      <figcaption className="mt-6 border-t border-white/10 pt-5">
                        {t.name && <p className="font-semibold text-white">{t.name}</p>}
                        {byline && <p className="mt-0.5 text-sm text-violet-300">{byline}</p>}
                        {link && (
                          <a
                            href={link}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-slate-300 hover:text-white"
                          >
                            Read the review <ArrowUpRight aria-hidden className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </figcaption>
                    )}
                  </figure>
                );
              })}
            </div>
          </Section>
        )}

        {gallery.length > 0 && (
          <Section className={cn(testimonials.length === 0 && "pt-0")}>
            <SectionHeading align="left" eyebrow="Visuals" title={modules.length > 0 ? "More screens" : "Gallery"} />
            <div className={cn("mt-8 grid gap-4", galleryGrid.columns, gallery.length === 1 && "mx-auto max-w-4xl")}>
              {gallery.map((image, index) => (
                <div key={image} className={cn("overflow-hidden", card, galleryGrid.item(index))}>
                  <img
                    src={imageSrc(image)}
                    alt={`${project.name} screen ${index + 1}`}
                    loading="lazy"
                    className={cn(
                      "w-full object-cover opacity-90 transition-transform duration-500 hover:scale-105",
                      gallery.length === 1 ? "h-72 md:h-[28rem]" : "h-64"
                    )}
                  />
                </div>
              ))}
            </div>
          </Section>
        )}

        <Section>
          <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-8 md:p-10">
            <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-center">
              <div>
                <h2 className="text-2xl font-semibold text-white">Have a project like this in mind?</h2>
                <p className="mt-3 max-w-2xl text-slate-300">
                  Tell us what you're building. We'll come back with a plan, a timeline and an estimate.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Button asChild className="h-11 rounded-lg bg-violet-600 px-5 text-white hover:bg-violet-500">
                  <Link to="/contact">
                    Start a project
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild variant="outline" className="h-11 rounded-lg border-white/15 bg-transparent px-5 text-white hover:bg-white/[0.06] hover:text-white">
                  <Link to="/app-cost-calculator">Estimate the cost</Link>
                </Button>
              </div>
            </div>
          </div>
        </Section>

        {related.length > 0 && (
          <Section className="pt-0">
            <div className="flex items-baseline justify-between gap-4">
              <SectionHeading align="left" eyebrow="More work" title="More case studies" />
              <Link to="/projects" className="shrink-0 text-sm font-medium text-violet-300 hover:text-violet-200">
                All projects →
              </Link>
            </div>
            <div className="mt-8">
              {related.length === 1 ? (
                <ProjectCard project={related[0]} layout="wide" />
              ) : (
                <div className={cn("grid gap-6", relatedGrid.columns)}>
                  {related.map((item, i) => (
                    <ProjectCard key={item.slug} project={item} className={relatedGrid.item(i)} />
                  ))}
                </div>
              )}
            </div>
          </Section>
        )}

        <Footer />
      </PageShell>
    </>
  );
}

export default ProjectDetails;
