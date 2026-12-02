import { useQuery } from "@tanstack/react-query";
import snapshot from "virtual:projects-snapshot";
import { fetchProjects } from "@/lib/api";
import { projects as bundledProjects, type Project } from "@/data/projects";

/**
 * Until the live list arrives: the projects published when the site was
 * built (scripts/live-snapshot-plugin.ts), or the bundled
 * `src/data/projects.ts` if the build couldn't read them (the seed source and
 * offline fallback). Prerendered pages are rendered with this too, so a
 * project drafted in /admin isn't shown, even for a moment, after the next
 * build.
 */
const BUILT_IN: Project[] = snapshot ?? bundledProjects;

/** The published projects, edited in /admin and served live from the API. */
export function useProjects(): Project[] {
  const { data } = useQuery({
    queryKey: ["projects"],
    queryFn: fetchProjects,
    placeholderData: BUILT_IN,
  });
  return data ?? BUILT_IN;
}
