import snapshot from "virtual:posts-snapshot";
import type { PostSummary } from "@/lib/api";

/**
 * The blog posts the live site published when this build ran, newest first,
 * without their text (scripts/live-snapshot-plugin.ts), or null when the build
 * couldn't tell (previews and local builds, which use the Markdown files).
 * Lists show these until the live list loads, so a post unpublished in /admin
 * never flashes in them.
 */
export const builtPosts: PostSummary[] | null = snapshot;

const builtSlugs = snapshot ? new Set(snapshot.map((post) => post.slug)) : null;

/**
 * Whether the Markdown copy of a post may stand in for it while the live one
 * loads (or if the API is down): not when the build knows the post isn't
 * published, or a post unpublished in /admin would show from its file.
 */
export const mayUseBundledPost = (slug: string | undefined) =>
  Boolean(slug) && (builtSlugs === null || builtSlugs.has(slug!));
