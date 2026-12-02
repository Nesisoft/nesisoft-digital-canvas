import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Boxes } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Seo, breadcrumbsJsonLd } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader, PageShell } from "@/components/ui/page-shell";
import { Section } from "@/components/ui/section";
import { PlatformMark, StatusPill } from "@/components/PlatformBits";
import { useProjects } from "@/hooks/useProjects";
import { resolveImage } from "@/lib/api";
import { fitGrid } from "@/lib/fitGrid";
import { cn } from "@/lib/utils";
import type { Project } from "@/data/projects";

/**
 * One platform's card. `wide` lays it out sideways, image beside the text,
 * for when it's the only one, so it fills the row.
 */
function PlatformCard({ platform, wide, className }: { platform: Project; wide?: boolean; className?: string }) {
  return (
    <Link
      to={`/platforms/${platform.slug}`}
      className={cn(
        "group flex flex-col overflow-hidden border border-white/10 bg-white/[0.03] transition-colors hover:border-violet-500/30 hover:bg-white/[0.05]",
        wide && "md:flex-row",
        className
      )}
    >
      {platform.image && (
        <div
          className={cn(
            "relative aspect-[16/9] overflow-hidden border-b border-white/10",
            wide && "md:aspect-auto md:min-h-[24rem] md:w-1/2 md:flex-shrink-0 md:border-b-0 md:border-r lg:w-[55%]"
          )}
        >
          <img
            src={resolveImage(platform.image)}
            alt=""
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </div>
      )}
      <div className={cn("flex flex-1 flex-col p-6 md:p-8", wide && "md:justify-center lg:p-12")}>
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <PlatformMark project={platform} />
            <div>
              <h2 className="font-display text-2xl font-bold text-white">{platform.name}</h2>
              <p className="text-sm text-slate-400">{platform.category}</p>
            </div>
          </div>
          <StatusPill status={platform.status} />
        </div>
        <p className={cn("mt-5 flex-1 text-lg leading-relaxed text-slate-200", wide && "md:flex-none")}>
          {platform.tagline || platform.description}
        </p>
        {wide && platform.tagline && platform.description && (
          <p className="mt-3 hidden leading-relaxed text-slate-400 md:block">{platform.description}</p>
        )}
        <span className="mt-6 inline-flex items-center text-sm font-medium text-violet-300">
          Explore {platform.name}
          <ArrowUpRight className="ml-1 h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </span>
      </div>
    </Link>
  );
}

/** /platforms: the products Nesisoft builds and runs, each linking to its page. */
const Platforms = () => {
  const platforms = useProjects().filter((p) => p.type === "Internal platform");
  // Two to a row; one lies sideways across it, and an odd one out is centred.
  const grid = fitGrid(platforms.length, { md: 2 });

  return (
    <>
      <Seo
        title="Our Platforms: Products Built in Ghana for Africa"
        description={`Alongside client work, Nesisoft builds and runs its own platforms${
          platforms.length ? `: ${platforms.map((p) => p.name).join(", ")}` : ""
        }. See what each one does and get early access.`}
        jsonLd={breadcrumbsJsonLd([
          { name: "Home", path: "/" },
          { name: "Platforms", path: "/platforms" },
        ])}
      />
      <PageShell>
        <Navbar />
        <PageHeader
          eyebrow="Platforms"
          title="Products we build and run"
          description="Alongside client work, we build our own platforms for everyday problems across Africa: errands, tutoring, online learning and commerce."
        />
        <Section className="pt-0">
          {platforms.length === 0 ? (
            <EmptyState
              title="Our first platforms are on the way"
              description="We're getting them ready to show. In the meantime, see what we've built for clients, or tell us what you need."
              icon={<Boxes className="h-5 w-5" />}
              action={
                <div className="flex flex-wrap justify-center gap-3">
                  <Button asChild className="bg-violet-600 text-white hover:bg-violet-500">
                    <Link to="/projects">See client projects</Link>
                  </Button>
                  <Button asChild variant="outline" className="border-white/15 bg-transparent text-white hover:bg-white/[0.06] hover:text-white">
                    <Link to="/contact">
                      Start a project <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              }
            />
          ) : platforms.length === 1 ? (
            <PlatformCard platform={platforms[0]} wide />
          ) : (
            <div className={cn("grid gap-6", grid.columns)}>
              {platforms.map((platform, i) => (
                <PlatformCard key={platform.slug} platform={platform} className={grid.item(i)} />
              ))}
            </div>
          )}
        </Section>
        <Footer />
      </PageShell>
    </>
  );
};

export default Platforms;
