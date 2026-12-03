/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Web3Forms access key — enables contact-form and newsletter-signup delivery. */
  readonly VITE_WEB3FORMS_ACCESS_KEY?: string;
  /** Plausible analytics domain — enables privacy-friendly analytics. */
  readonly VITE_PLAUSIBLE_DOMAIN?: string;
  /** Groq API key — DEV ONLY, powers the Blog Studio. Never deploy with this set. */
  readonly VITE_GROQ_API_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

/** The bundled posts' frontmatter, newest first (scripts/blog-index-plugin.ts). */
declare module "virtual:blog-index" {
  const posts: import("@/lib/api").BlogIndexEntry[];
  export default posts;
}

/**
 * The saved price list as the live site served it when this build ran, or
 * null (scripts/live-snapshot-plugin.ts).
 */
declare module "virtual:estimator-snapshot" {
  const snapshot: import("@shared/estimator.js").EstimatorConfig | null;
  export default snapshot;
}

/**
 * The projects the live site published when this build ran, or null
 * (scripts/live-snapshot-plugin.ts).
 */
declare module "virtual:projects-snapshot" {
  const snapshot: import("@/data/projects").Project[] | null;
  export default snapshot;
}

/**
 * The blog posts the live site published when this build ran, without their
 * text, or null (scripts/live-snapshot-plugin.ts; src/lib/builtPosts.ts).
 */
declare module "virtual:posts-snapshot" {
  const snapshot: import("@/lib/api").PostSummary[] | null;
  export default snapshot;
}
