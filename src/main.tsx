import { createRoot, hydrateRoot } from 'react-dom/client'
import { hydrate } from '@tanstack/react-query'
import App from './App.tsx'
import './index.css'
import { initAnalytics } from './lib/analytics'
import { recordFirstVisit } from './lib/attribution'
import { createQueryClient } from './lib/queryClient'

initAnalytics();
// How this visitor found us, sent along with any inquiry (src/lib/attribution.ts).
recordFirstVisit();

const container = document.getElementById("root")!;

// The data a prerendered page was rendered with (a blog post as the live
// site serves it; scripts/prerender-plugin.ts), loaded first so the app
// renders the same markup it's about to hydrate. It's refreshed from the API
// as usual once the page is up.
const queryClient = createQueryClient();
const queryState = document.getElementById("query-state");
if (queryState?.textContent) {
  try {
    hydrate(queryClient, JSON.parse(queryState.textContent));
  } catch (err) {
    console.error("[app] couldn't read the page's data", err);
  }
}
// Prerendered pages (scripts/prerender-plugin.ts) carry the path they were
// rendered for; the client-only shell (200.html) and the dev server don't.
const prerenderedPath = document.documentElement.dataset.prerendered;
// /blog/ is the same page as /blog (must match the guard in prerender-plugin.ts).
const currentPath = window.location.pathname.replace(/\/+$/, "") || "/";

if (prerenderedPath === currentPath) {
  // #root already holds this page's markup: attach to it, don't re-render.
  hydrateRoot(container, <App queryClient={queryClient} />);
} else {
  if (prerenderedPath !== undefined) {
    // A prerendered page served for another URL (a host's catch-all rewrite).
    // Its inline guard is hiding it behind the boot loader; put the loader in
    // its place, as in the shell, and render the right page from scratch.
    const boot = document.getElementById("prerender-boot");
    container.replaceChildren(...Array.from(boot?.childNodes ?? []));
    boot?.remove();
    document.documentElement.removeAttribute("data-prerender-mismatch");
  }
  createRoot(container).render(<App queryClient={queryClient} />);
}
