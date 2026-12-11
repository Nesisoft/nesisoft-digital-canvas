import { deleteRow, insertRow, query, rethrowAsClientError, updateRow } from "../db.js";

/** Portfolio projects (table projects), edited in /admin. */

const ERRORS = {
  23505: "A project with that slug already exists",
  23514: "Type must be \"Internal platform\" or \"Client work\"; status must be \"Completed\", \"In development\" or \"Beta testing\"",
};

/** API field → column, for every field /admin can write besides slug. */
export const PROJECT_COLUMNS = {
  name: "name",
  category: "category",
  type: "type",
  description: "description",
  fullDescription: "full_description",
  image: "image",
  gallery: "gallery",
  technologies: "technologies",
  features: "features",
  timeline: "timeline",
  teamSize: "team_size",
  status: "status",
  challenge: "challenge",
  solution: "solution",
  result: "result",
  order: "sort_order",
  published: "published",
  // Client work delivered under a non-disclosure agreement.
  nda: "nda",
  // Product page (/platforms/<slug>), for internal platforms.
  tagline: "tagline",
  logo: "logo",
  websiteUrl: "website_url",
  appStoreUrl: "app_store_url",
  playStoreUrl: "play_store_url",
  audiences: "audiences",
  steps: "steps",
  faqs: "faqs",
  // Case study (/projects/<slug>), for client work: migration 011.
  client: "client",
  country: "country",
  year: "project_year",
  services: "services",
  about: "about",
  challenges: "challenges",
  goals: "goals",
  process: "process",
  modules: "modules",
  stack: "stack",
  results: "results",
  testimonials: "testimonials",
};

/** jsonb columns: written as JSON text (pg would send a JS array as a Postgres array). */
export const PROJECT_JSON_FIELDS = [
  "audiences",
  "steps",
  "faqs",
  "goals",
  "process",
  "modules",
  "stack",
  "results",
  "testimonials",
];

/** Shape the public site reads (Project in src/data/projects.ts). */
export function toPublicProject(row) {
  return {
    slug: row.slug,
    name: row.name,
    category: row.category,
    type: row.type,
    description: row.description,
    fullDescription: row.full_description,
    image: row.image,
    gallery: row.gallery,
    technologies: row.technologies,
    features: row.features,
    timeline: row.timeline,
    teamSize: row.team_size,
    status: row.status,
    challenge: row.challenge,
    solution: row.solution,
    result: row.result,
    nda: row.nda ?? false,
    tagline: row.tagline ?? "",
    logo: row.logo ?? "",
    websiteUrl: row.website_url ?? "",
    appStoreUrl: row.app_store_url ?? "",
    playStoreUrl: row.play_store_url ?? "",
    audiences: row.audiences ?? [],
    steps: row.steps ?? [],
    faqs: row.faqs ?? [],
    // The client's name is never published for work under NDA, whatever was saved.
    client: row.nda ? "" : (row.client ?? ""),
    country: row.country ?? "",
    year: row.project_year ?? "",
    services: row.services ?? [],
    about: row.about ?? "",
    challenges: row.challenges ?? [],
    goals: row.goals ?? [],
    process: row.process ?? [],
    modules: row.modules ?? [],
    stack: row.stack ?? [],
    results: row.results ?? [],
    // Under NDA a quote keeps its words, name and role, but not the company or
    // a review link: a review page usually names the client.
    testimonials: (row.testimonials ?? []).map((t) => (row.nda ? { ...t, company: "", link: "" } : t)),
  };
}

/** A published internal platform by slug (product pages, early-access signups). */
export async function findPublishedPlatform(slug) {
  const { rows } = await query(
    "select * from projects where slug = $1 and published and type = 'Internal platform'",
    [slug]
  );
  return rows[0] ?? null;
}

/** Shape /admin reads (AdminProject in src/lib/adminApi.ts). */
export function toAdminProject(row) {
  return {
    _id: row.id,
    ...toPublicProject(row),
    // /admin sees what it saved, NDA or not (toPublicProject hides these).
    client: row.client ?? "",
    testimonials: row.testimonials ?? [],
    order: row.sort_order,
    published: row.published,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

export async function listPublishedProjects() {
  const { rows } = await query(
    "select * from projects where published order by sort_order, created_at"
  );
  return rows;
}

export async function findPublishedProject(slug) {
  const { rows } = await query(
    "select * from projects where slug = $1 and published",
    [slug]
  );
  return rows[0] ?? null;
}

export async function listProjects() {
  const { rows } = await query("select * from projects order by sort_order, created_at");
  return rows;
}

export async function findProject(id) {
  const { rows } = await query("select * from projects where id = $1", [id]);
  return rows[0] ?? null;
}

export function createProject(values) {
  return insertRow("projects", values).catch((err) => rethrowAsClientError(err, ERRORS));
}

export function updateProject(id, values) {
  return updateRow("projects", id, values).catch((err) => rethrowAsClientError(err, ERRORS));
}

export const deleteProject = (id) => deleteRow("projects", id);
