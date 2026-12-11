import { useEffect, useState } from "react";
import { ExternalLink, Plus, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { ImageField } from "./ImageField";
import { Field, FormRow } from "./formBits";
import type { AdminProject } from "@/lib/adminApi";
import type { CaseResult, Faq, Step, Testimonial, TitledText } from "@/data/projects";
import { TechChip } from "@/components/TechLogo";
import { techList } from "@/lib/techLogos";

const TYPES = ["Internal platform", "Client work"] as const;
const STATUSES = ["Completed", "In development", "Beta testing"] as const;

const selectClass =
  "w-full rounded-md border border-white/10 bg-black/20 px-3 py-2 text-sm text-white";

const smallButton =
  "border-white/15 bg-transparent text-slate-300 hover:bg-white/[0.06] hover:text-white";

interface ProjectFormProps {
  project: AdminProject | null;
  saving: boolean;
  onSave: (payload: Partial<AdminProject>) => void;
  onDelete: () => void;
}

/** An audience while editing: its points as one per line. */
type AudienceDraft = { role: string; title: string; description: string; points: string };
/** A module while editing: its screenshots as one URL per line. */
type ModuleDraft = { title: string; description: string; images: string };
/** A technology group while editing: its items as one per line. */
type StackDraft = { group: string; items: string };

type FormState = {
  name: string;
  slug: string;
  category: string;
  type: string;
  status: string;
  description: string;
  fullDescription: string;
  image: string;
  gallery: string;
  technologies: string;
  features: string;
  timeline: string;
  teamSize: string;
  challenge: string;
  solution: string;
  result: string;
  order: number;
  published: boolean;
  nda: boolean;
  tagline: string;
  logo: string;
  websiteUrl: string;
  appStoreUrl: string;
  playStoreUrl: string;
  audiences: AudienceDraft[];
  steps: Step[];
  faqs: Faq[];
  // Case study (client work)
  client: string;
  country: string;
  year: string;
  services: string;
  about: string;
  challenges: string;
  goals: TitledText[];
  process: TitledText[];
  modules: ModuleDraft[];
  stack: StackDraft[];
  results: CaseResult[];
  testimonials: Testimonial[];
};

/** The form fields that are lists of cards. */
type ListKey =
  | "audiences"
  | "steps"
  | "faqs"
  | "goals"
  | "process"
  | "modules"
  | "stack"
  | "results"
  | "testimonials";

const lines = (arr?: string[]) => (arr ?? []).join("\n");
const toLines = (text: string) => text.split("\n").map((l) => l.trim()).filter(Boolean);

// Keep in step with PROJECT_ITEM_SPECS in server/src/routes/admin.js.
const LIMITS = {
  audiences: 4,
  steps: 6,
  faqs: 12,
  goals: 6,
  process: 6,
  modules: 8,
  stack: 8,
  results: 6,
  testimonials: 2,
};

/** A repeatable group of fields (an audience, a step, a question). */
function ItemCard({ label, onRemove, children }: { label: string; onRemove: () => void; children: React.ReactNode }) {
  return (
    <div className="space-y-3 border border-white/10 p-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wider text-slate-500">{label}</span>
        <Button type="button" variant="outline" onClick={onRemove} aria-label={`Remove ${label}`} className={`h-8 px-2 ${smallButton}`}>
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
      {children}
    </div>
  );
}

/** A heading inside the case-study section. */
/**
 * What the page will show for a list of technologies: each name's logo, or
 * the plain icon for a name the site has no logo for.
 */
function TechPreview({ text }: { text: string }) {
  const techs = techList(text.split("\n"));
  if (!techs.length) return null;
  const missing = techs.filter((t) => !t.logo).length;
  return (
    <div className="mt-2 space-y-1.5">
      <div className="flex flex-wrap gap-1.5">
        {techs.map((t) => (
          <TechChip key={t.name} tech={t} className="py-1 pl-1 pr-3 text-xs" />
        ))}
      </div>
      {missing > 0 && (
        <p className="text-xs text-slate-500">
          {missing === 1 ? "One name has" : `${missing} names have`} no logo on the site and will show a plain icon.
        </p>
      )}
    </div>
  );
}

function SubHeading({ children }: { children: React.ReactNode }) {
  return <h4 className="pt-2 text-xs font-semibold uppercase tracking-wider text-slate-400">{children}</h4>;
}

function AddButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <Button type="button" variant="outline" onClick={onClick} className={smallButton}>
      <Plus className="mr-2 h-4 w-4" /> {children}
    </Button>
  );
}

export function ProjectForm({ project, saving, onSave, onDelete }: ProjectFormProps) {
  const [form, setForm] = useState<FormState>({
    name: "", slug: "", category: "", type: "Client work", status: "In development",
    description: "", fullDescription: "", image: "", gallery: "", technologies: "",
    features: "", timeline: "", teamSize: "", challenge: "", solution: "", result: "",
    order: 0, published: true, nda: false,
    tagline: "", logo: "", websiteUrl: "", appStoreUrl: "", playStoreUrl: "",
    audiences: [], steps: [], faqs: [],
    client: "", country: "", year: "", services: "", about: "", challenges: "",
    goals: [], process: [], modules: [], stack: [], results: [], testimonials: [],
  });

  useEffect(() => {
    setForm({
      name: project?.name ?? "",
      slug: project?.slug ?? "",
      category: project?.category ?? "",
      type: project?.type ?? "Client work",
      status: project?.status ?? "In development",
      description: project?.description ?? "",
      fullDescription: project?.fullDescription ?? "",
      image: project?.image ?? "",
      gallery: lines(project?.gallery),
      technologies: lines(project?.technologies),
      features: lines(project?.features),
      timeline: project?.timeline ?? "",
      teamSize: project?.teamSize ?? "",
      challenge: project?.challenge ?? "",
      solution: project?.solution ?? "",
      result: project?.result ?? "",
      order: project?.order ?? 0,
      published: project?.published ?? true,
      nda: project?.nda ?? false,
      tagline: project?.tagline ?? "",
      logo: project?.logo ?? "",
      websiteUrl: project?.websiteUrl ?? "",
      appStoreUrl: project?.appStoreUrl ?? "",
      playStoreUrl: project?.playStoreUrl ?? "",
      audiences: (project?.audiences ?? []).map((a) => ({ ...a, points: lines(a.points) })),
      steps: project?.steps ?? [],
      faqs: project?.faqs ?? [],
      client: project?.client ?? "",
      country: project?.country ?? "",
      year: project?.year ?? "",
      services: lines(project?.services),
      about: project?.about ?? "",
      challenges: lines(project?.challenges),
      goals: project?.goals ?? [],
      process: project?.process ?? [],
      modules: (project?.modules ?? []).map((m) => ({ ...m, images: lines(m.images) })),
      stack: (project?.stack ?? []).map((g) => ({ ...g, items: lines(g.items) })),
      results: project?.results ?? [],
      testimonials: project?.testimonials ?? [],
    });
  }, [project]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  /** Changes one item of a list field (audiences, steps, goals, …). */
  const setItem = <K extends ListKey>(
    key: K,
    index: number,
    patch: Partial<FormState[K][number]>
  ) =>
    setForm((f) => ({
      ...f,
      [key]: (f[key] as FormState[K][number][]).map((item, i) => (i === index ? { ...item, ...patch } : item)),
    }));
  const removeItem = (key: ListKey, index: number) =>
    setForm((f) => ({ ...f, [key]: (f[key] as unknown[]).filter((_, i) => i !== index) }));

  const isPlatform = form.type === "Internal platform";

  const submit = () =>
    onSave({
      name: form.name,
      slug: form.slug,
      category: form.category,
      type: form.type as AdminProject["type"],
      status: form.status as AdminProject["status"],
      description: form.description,
      fullDescription: form.fullDescription,
      image: form.image,
      gallery: toLines(form.gallery),
      technologies: toLines(form.technologies),
      features: toLines(form.features),
      timeline: form.timeline,
      teamSize: form.teamSize,
      challenge: form.challenge,
      solution: form.solution,
      result: form.result,
      order: Number(form.order) || 0,
      published: form.published,
      nda: isPlatform ? false : form.nda,
      tagline: form.tagline,
      logo: form.logo,
      websiteUrl: form.websiteUrl,
      appStoreUrl: form.appStoreUrl,
      playStoreUrl: form.playStoreUrl,
      audiences: form.audiences.map((a) => ({ ...a, points: toLines(a.points) })),
      steps: form.steps,
      faqs: form.faqs,
      client: form.client,
      country: form.country,
      year: form.year,
      services: toLines(form.services),
      about: form.about,
      challenges: toLines(form.challenges),
      goals: form.goals,
      process: form.process,
      modules: form.modules.map((m) => ({ ...m, images: toLines(m.images) })),
      stack: form.stack.map((g) => ({ ...g, items: toLines(g.items) })),
      results: form.results,
      testimonials: form.testimonials,
    });

  return (
    <div className="space-y-5">
      <FormRow>
        <Field label="Name">
          <Input value={form.name} onChange={(e) => set("name", e.target.value)} />
        </Field>
        <Field label="Slug (URL)" hint="Leave blank to derive from name">
          <Input value={form.slug} onChange={(e) => set("slug", e.target.value)} placeholder="auto from name" />
        </Field>
      </FormRow>
      <FormRow>
        <Field label="Category">
          <Input value={form.category} onChange={(e) => set("category", e.target.value)} />
        </Field>
        <Field label="Type" hint={isPlatform ? "Our own product: gets a product page at /platforms/<slug>" : "A client project: gets a case study at /projects/<slug>"}>
          <select value={form.type} onChange={(e) => set("type", e.target.value)} className={selectClass}>
            {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </Field>
      </FormRow>
      {project && (
        <a
          href={isPlatform ? `/platforms/${project.slug}` : `/projects/${project.slug}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 text-sm text-violet-300 hover:text-violet-200"
        >
          View its page <ExternalLink className="h-3.5 w-3.5" />
        </a>
      )}
      <Field label="Short description" hint="Shown on cards">
        <Textarea value={form.description} onChange={(e) => set("description", e.target.value)} className="min-h-[4rem]" />
      </Field>
      <Field label="Full description" hint={isPlatform ? "Under the headline at the top of the product page" : "Shown at the top of the case study"}>
        <Textarea value={form.fullDescription} onChange={(e) => set("fullDescription", e.target.value)} className="min-h-[5rem]" />
      </Field>
      <Field label="Cover image" hint={isPlatform ? "The big image beside the headline: a screenshot or mockup of the product works best" : "Paste a URL or upload (stored in Supabase Storage)"}>
        <ImageField value={form.image} onChange={(url) => set("image", url)} />
      </Field>
      <Field label={isPlatform ? "Screenshots" : "Gallery image URLs"} hint="One image URL per line">
        <Textarea value={form.gallery} onChange={(e) => set("gallery", e.target.value)} className="min-h-[5rem] font-mono text-xs" />
      </Field>
      <FormRow>
        <Field label="Technologies" hint="One per line">
          <Textarea value={form.technologies} onChange={(e) => set("technologies", e.target.value)} className="min-h-[6rem]" />
          <TechPreview text={form.technologies} />
        </Field>
        <Field label="Features" hint="One per line">
          <Textarea value={form.features} onChange={(e) => set("features", e.target.value)} className="min-h-[6rem]" />
        </Field>
      </FormRow>
      <FormRow>
        <Field label="Status" hint={isPlatform ? "Completed shows as Live; until then the page offers early access" : undefined}>
          <select value={form.status} onChange={(e) => set("status", e.target.value)} className={selectClass}>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </Field>
        <Field label="Display order" hint="Lower shows first">
          <Input type="number" value={form.order} onChange={(e) => set("order", Number(e.target.value))} />
        </Field>
      </FormRow>

      {isPlatform ? (
        <section className="space-y-5 border-t border-white/10 pt-6">
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-violet-300">Product page</h3>
            <p className="mt-1 text-xs text-slate-500">Sections left empty are left off the page.</p>
          </div>
          <Field label="Tagline" hint="One line: the page's headline, e.g. Errands done by reliable runners.">
            <Input value={form.tagline} onChange={(e) => set("tagline", e.target.value)} maxLength={160} />
          </Field>
          <Field label="Logo" hint="Square, ideally on a white or transparent background">
            <ImageField value={form.logo} onChange={(url) => set("logo", url)} />
          </Field>
          <Field label="Website" hint="Once it's live: the page's main button links here">
            <Input value={form.websiteUrl} onChange={(e) => set("websiteUrl", e.target.value)} placeholder="https://" />
          </Field>
          <FormRow>
            <Field label="App Store link">
              <Input value={form.appStoreUrl} onChange={(e) => set("appStoreUrl", e.target.value)} placeholder="https://apps.apple.com/…" />
            </Field>
            <Field label="Google Play link">
              <Input value={form.playStoreUrl} onChange={(e) => set("playStoreUrl", e.target.value)} placeholder="https://play.google.com/…" />
            </Field>
          </FormRow>

          <Field label="Who it's for" hint="e.g. customers and runners. The role names are the choices in the early-access form.">
            <div className="space-y-3">
              {form.audiences.map((audience, i) => (
                <ItemCard key={i} label={`Audience ${i + 1}`} onRemove={() => removeItem("audiences", i)}>
                  <FormRow>
                    <Input value={audience.role} placeholder="Role, e.g. Runner" aria-label={`Audience ${i + 1} role`} onChange={(e) => setItem("audiences", i, { role: e.target.value })} />
                    <Input value={audience.title} placeholder="Heading, e.g. For runners" aria-label={`Audience ${i + 1} heading`} onChange={(e) => setItem("audiences", i, { title: e.target.value })} />
                  </FormRow>
                  <Input value={audience.description} placeholder="One sentence for them" aria-label={`Audience ${i + 1} description`} onChange={(e) => setItem("audiences", i, { description: e.target.value })} />
                  <Textarea value={audience.points} placeholder="What they get, one per line" aria-label={`Audience ${i + 1} points`} onChange={(e) => setItem("audiences", i, { points: e.target.value })} className="min-h-[5.5rem]" />
                </ItemCard>
              ))}
              {form.audiences.length < LIMITS.audiences && (
                <AddButton onClick={() => set("audiences", [...form.audiences, { role: "", title: "", description: "", points: "" }])}>
                  Add audience
                </AddButton>
              )}
            </div>
          </Field>

          <Field label="How it works" hint="The steps, in order">
            <div className="space-y-3">
              {form.steps.map((step, i) => (
                <ItemCard key={i} label={`Step ${i + 1}`} onRemove={() => removeItem("steps", i)}>
                  <Input value={step.title} placeholder="e.g. Post an errand" aria-label={`Step ${i + 1} title`} onChange={(e) => setItem("steps", i, { title: e.target.value })} />
                  <Input value={step.description} placeholder="One short sentence" aria-label={`Step ${i + 1} description`} onChange={(e) => setItem("steps", i, { description: e.target.value })} />
                </ItemCard>
              ))}
              {form.steps.length < LIMITS.steps && (
                <AddButton onClick={() => set("steps", [...form.steps, { title: "", description: "" }])}>Add step</AddButton>
              )}
            </div>
          </Field>

          <Field label="Questions" hint="Shown as an FAQ, and given to search engines as one">
            <div className="space-y-3">
              {form.faqs.map((faq, i) => (
                <ItemCard key={i} label={`Question ${i + 1}`} onRemove={() => removeItem("faqs", i)}>
                  <Input value={faq.question} placeholder="Question" aria-label={`Question ${i + 1}`} onChange={(e) => setItem("faqs", i, { question: e.target.value })} />
                  <Textarea value={faq.answer} placeholder="Answer" aria-label={`Answer ${i + 1}`} onChange={(e) => setItem("faqs", i, { answer: e.target.value })} className="min-h-[4.5rem]" />
                </ItemCard>
              ))}
              {form.faqs.length < LIMITS.faqs && (
                <AddButton onClick={() => set("faqs", [...form.faqs, { question: "", answer: "" }])}>Add question</AddButton>
              )}
            </div>
          </Field>
        </section>
      ) : (
        <section className="space-y-5 border-t border-white/10 pt-6">
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-violet-300">Case study</h3>
            <p className="mt-1 text-xs text-slate-500">
              In the order the page reads. Anything left empty is left off the page, so fill in
              what you have. Real figures, screenshots and the client's own words do the most.
            </p>
          </div>

          <Field
            label="Non-disclosure agreement"
            hint="Shows an Under NDA badge and a note that the client's details are left out. The client's name below is never shown; keep identifying details out of the text and images too."
          >
            <label className="flex items-center gap-3">
              <Switch checked={form.nda} onCheckedChange={(v) => set("nda", v)} aria-label="Under NDA" />
              <span className="text-sm text-slate-300">{form.nda ? "Under NDA" : "Not under NDA"}</span>
            </label>
          </Field>

          <SubHeading>The facts at the top</SubHeading>
          <FormRow>
            <Field label="Client" hint={form.nda ? "Not shown: this project is under NDA" : "Their name, if they're happy to be named"}>
              <Input value={form.client} onChange={(e) => set("client", e.target.value)} maxLength={120} />
            </Field>
            <Field label="Country">
              <Input value={form.country} onChange={(e) => set("country", e.target.value)} placeholder="Ghana" maxLength={80} />
            </Field>
          </FormRow>
          <FormRow>
            <Field label="Year" hint="When it started or launched">
              <Input value={form.year} onChange={(e) => set("year", e.target.value)} placeholder="2025" maxLength={40} />
            </Field>
            <Field label="Timeline">
              <Input value={form.timeline} onChange={(e) => set("timeline", e.target.value)} placeholder="6 months" />
            </Field>
          </FormRow>
          <FormRow>
            <Field label="Team size">
              <Input value={form.teamSize} onChange={(e) => set("teamSize", e.target.value)} placeholder="5 specialists" />
            </Field>
            <Field label="What we did" hint="One per line, e.g. UI/UX design, Mobile app, Backend. Also a filter on /projects.">
              <Textarea value={form.services} onChange={(e) => set("services", e.target.value)} className="min-h-[5.5rem]" />
            </Field>
          </FormRow>

          <SubHeading>About the project</SubHeading>
          <Field label="About the client and the project" hint="Who they are and what they needed. Leave a blank line between paragraphs.">
            <Textarea value={form.about} onChange={(e) => set("about", e.target.value)} className="min-h-[6rem]" />
          </Field>

          <SubHeading>Business challenges</SubHeading>
          <Field label="Introduction" hint="A sentence or two on the situation before we started">
            <Textarea value={form.challenge} onChange={(e) => set("challenge", e.target.value)} className="min-h-[4.5rem]" />
          </Field>
          <Field label="The challenges" hint="One per line. Figures help: '3 days to reconcile payments by hand'.">
            <Textarea value={form.challenges} onChange={(e) => set("challenges", e.target.value)} className="min-h-[5.5rem]" />
          </Field>

          <Field label="Goals" hint="What the project had to achieve">
            <div className="space-y-3">
              {form.goals.map((goal, i) => (
                <ItemCard key={i} label={`Goal ${i + 1}`} onRemove={() => removeItem("goals", i)}>
                  <Input value={goal.title} placeholder="e.g. Automate fee collection" aria-label={`Goal ${i + 1} title`} onChange={(e) => setItem("goals", i, { title: e.target.value })} />
                  <Textarea value={goal.description} placeholder="Why it mattered and what it involved" aria-label={`Goal ${i + 1} description`} onChange={(e) => setItem("goals", i, { description: e.target.value })} className="min-h-[4rem]" />
                </ItemCard>
              ))}
              {form.goals.length < LIMITS.goals && (
                <AddButton onClick={() => set("goals", [...form.goals, { title: "", description: "" }])}>Add goal</AddButton>
              )}
            </div>
          </Field>

          <Field label="How we worked" hint="The stages, in order: discovery, design, build, launch…">
            <div className="space-y-3">
              {form.process.map((stage, i) => (
                <ItemCard key={i} label={`Stage ${i + 1}`} onRemove={() => removeItem("process", i)}>
                  <Input value={stage.title} placeholder="e.g. Discovery (2 weeks)" aria-label={`Stage ${i + 1} title`} onChange={(e) => setItem("process", i, { title: e.target.value })} />
                  <Textarea value={stage.description} placeholder="What we did and what came out of it" aria-label={`Stage ${i + 1} description`} onChange={(e) => setItem("process", i, { description: e.target.value })} className="min-h-[4rem]" />
                </ItemCard>
              ))}
              {form.process.length < LIMITS.process && (
                <AddButton onClick={() => set("process", [...form.process, { title: "", description: "" }])}>Add stage</AddButton>
              )}
            </div>
          </Field>

          <SubHeading>What we built</SubHeading>
          <Field label="Introduction" hint="The solution in a sentence or two">
            <Textarea value={form.solution} onChange={(e) => set("solution", e.target.value)} className="min-h-[4.5rem]" />
          </Field>
          <Field label="The parts we built" hint="Each part with what it does and its own screenshots (one image URL per line)">
            <div className="space-y-3">
              {form.modules.map((part, i) => (
                <ItemCard key={i} label={`Part ${i + 1}`} onRemove={() => removeItem("modules", i)}>
                  <Input value={part.title} placeholder="e.g. Parent mobile app" aria-label={`Part ${i + 1} title`} onChange={(e) => setItem("modules", i, { title: e.target.value })} />
                  <Textarea value={part.description} placeholder="What it does and how" aria-label={`Part ${i + 1} description`} onChange={(e) => setItem("modules", i, { description: e.target.value })} className="min-h-[5rem]" />
                  <Textarea value={part.images} placeholder="Screenshot URLs, one per line (up to 6)" aria-label={`Part ${i + 1} screenshots`} onChange={(e) => setItem("modules", i, { images: e.target.value })} className="min-h-[3.5rem] font-mono text-xs" />
                </ItemCard>
              ))}
              {form.modules.length < LIMITS.modules && (
                <AddButton onClick={() => set("modules", [...form.modules, { title: "", description: "", images: "" }])}>Add part</AddButton>
              )}
            </div>
          </Field>

          <Field label="Technology, grouped" hint="e.g. a Mobile group with React Native and Expo, one per line. Without groups, the Technologies list above is shown.">
            <div className="space-y-3">
              {form.stack.map((group, i) => (
                <ItemCard key={i} label={`Group ${i + 1}`} onRemove={() => removeItem("stack", i)}>
                  <Input value={group.group} placeholder="e.g. Mobile, Web, Backend, Integrations" aria-label={`Group ${i + 1} name`} onChange={(e) => setItem("stack", i, { group: e.target.value })} />
                  <Textarea value={group.items} placeholder="One per line" aria-label={`Group ${i + 1} items`} onChange={(e) => setItem("stack", i, { items: e.target.value })} className="min-h-[4.5rem]" />
                  <TechPreview text={group.items} />
                </ItemCard>
              ))}
              {form.stack.length < LIMITS.stack && (
                <AddButton onClick={() => set("stack", [...form.stack, { group: "", items: "" }])}>Add group</AddButton>
              )}
            </div>
          </Field>

          <SubHeading>Results</SubHeading>
          <Field label="Summary" hint="The outcome in one sentence">
            <Textarea value={form.result} onChange={(e) => set("result", e.target.value)} className="min-h-[3.5rem]" />
          </Field>
          <Field label="The results" hint="With a figure where you have one, e.g. 40% / Less time on admin">
            <div className="space-y-3">
              {form.results.map((r, i) => (
                <ItemCard key={i} label={`Result ${i + 1}`} onRemove={() => removeItem("results", i)}>
                  <FormRow>
                    <Input value={r.metric} placeholder="Figure, e.g. 40%" aria-label={`Result ${i + 1} figure`} onChange={(e) => setItem("results", i, { metric: e.target.value })} />
                    <Input value={r.title} placeholder="e.g. Less time on admin" aria-label={`Result ${i + 1} title`} onChange={(e) => setItem("results", i, { title: e.target.value })} />
                  </FormRow>
                  <Textarea value={r.description} placeholder="How it was achieved, or how it was measured" aria-label={`Result ${i + 1} description`} onChange={(e) => setItem("results", i, { description: e.target.value })} className="min-h-[4rem]" />
                </ItemCard>
              ))}
              {form.results.length < LIMITS.results && (
                <AddButton onClick={() => set("results", [...form.results, { metric: "", title: "", description: "" }])}>Add result</AddButton>
              )}
            </div>
          </Field>

          <Field label="What the client said" hint="Their own words, with their permission">
            <div className="space-y-3">
              {form.testimonials.map((t, i) => (
                <ItemCard key={i} label={`Quote ${i + 1}`} onRemove={() => removeItem("testimonials", i)}>
                  <Textarea value={t.quote} placeholder="The quote" aria-label={`Quote ${i + 1}`} onChange={(e) => setItem("testimonials", i, { quote: e.target.value })} className="min-h-[4.5rem]" />
                  <FormRow>
                    <Input value={t.name} placeholder="Name" aria-label={`Quote ${i + 1} name`} onChange={(e) => setItem("testimonials", i, { name: e.target.value })} />
                    <Input value={t.role} placeholder="Role, e.g. Head of Operations" aria-label={`Quote ${i + 1} role`} onChange={(e) => setItem("testimonials", i, { role: e.target.value })} />
                  </FormRow>
                  <FormRow>
                    <Input value={t.company} placeholder={form.nda ? "Company (not shown under NDA)" : "Company"} aria-label={`Quote ${i + 1} company`} onChange={(e) => setItem("testimonials", i, { company: e.target.value })} />
                    <Input value={t.link} placeholder={form.nda ? "Review link (not shown under NDA)" : "Review link, e.g. on Clutch (https://)"} aria-label={`Quote ${i + 1} link`} onChange={(e) => setItem("testimonials", i, { link: e.target.value })} />
                  </FormRow>
                </ItemCard>
              ))}
              {form.testimonials.length < LIMITS.testimonials && (
                <AddButton onClick={() => set("testimonials", [...form.testimonials, { quote: "", name: "", role: "", company: "", link: "" }])}>
                  Add quote
                </AddButton>
              )}
            </div>
          </Field>
        </section>
      )}

      <label className="flex items-center gap-3">
        <Switch checked={form.published} onCheckedChange={(v) => set("published", v)} />
        <span className="text-sm text-slate-300">Published</span>
      </label>

      <div className="flex items-center gap-3 border-t border-white/10 pt-5">
        <Button disabled={saving} onClick={submit} className="rounded-lg bg-violet-600 text-white hover:bg-violet-500">
          {saving ? "Saving…" : project ? "Save changes" : "Create project"}
        </Button>
        <span className="flex-1" />
        {project && (
          <Button
            variant="outline"
            onClick={onDelete}
            className="rounded-lg border-red-500/40 bg-transparent text-red-300 hover:bg-red-500/10 hover:text-red-200"
          >
            <Trash2 className="mr-2 h-4 w-4" /> Delete
          </Button>
        )}
      </div>
    </div>
  );
}
