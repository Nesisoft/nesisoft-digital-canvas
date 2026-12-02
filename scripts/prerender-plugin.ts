import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { build, type Plugin, type ResolvedConfig } from "vite";
import { unfilledPrices } from "../shared/price-tokens.js";
import { publishedPosts, publishedProjects, type LivePost } from "./live-snapshot-plugin";
import { getSiteRoutes } from "./site-routes";

/**
 * The files each prerendered route is written to, relative to dist/.
 * Render doesn't document whether it serves /blog from blog/index.html or
 * from blog.html, so for now every route gets both. Once the live host is
 * confirmed, drop the one it doesn't use here.
 */
function outputFilesFor(route: string): string[] {
  if (route === "/") return ["index.html"];
  const file = route.slice(1);
  return [`${file}/index.html`, `${file}.html`];
}

/** Any URL no route matches renders the NotFound page. */
const NOT_FOUND_URL = "/404";

/**
 * Goes in each prerendered page's <head>, so it runs before anything paints.
 * A page carries the path it was rendered for (data-prerendered on <html>);
 * if the host serves it for another URL — say a catch-all rewrite of /admin
 * to /index.html — this hides it behind the boot loader so the wrong page
 * never flashes, and src/main.tsx renders the right one from scratch. A
 * trailing slash (/blog/ for /blog) still counts as the same page.
 */
const MISMATCH_GUARD = `<script>
  if ((location.pathname.replace(/\\/+$/, "") || "/") !== document.documentElement.dataset.prerendered) {
    document.documentElement.setAttribute("data-prerender-mismatch", "");
  }
</script>
<style>
  #prerender-boot { display: none; }
  [data-prerender-mismatch] #root { display: none; }
  [data-prerender-mismatch] #prerender-boot { display: block; }
</style>`;

/** Query data a page is rendered with: [queryKey, data] (src/entry-server.tsx). */
type Seed = [readonly unknown[], unknown];
type Rendered = { html: string; head: string; state: string | null };
type Render = (url: string, seeds?: Seed[]) => Promise<Rendered>;

/**
 * Build-time prerender. After the client build, renders every public page —
 * the sitemap's routes, from site-routes.ts — to static HTML with React's
 * server renderer (src/entry-server.tsx), so crawlers and link previews that
 * don't run JavaScript get the real content and that page's own <head> tags.
 * In the browser, src/main.tsx hydrates the markup.
 *
 * A blog post's page is rendered with that post as the live site will serve
 * it (live-snapshot-plugin.ts: its text from the database when it was
 * written or edited in /admin), and carries that data in the page, so the
 * browser hydrates the same text instead of the Markdown file's.
 *
 * Writes into dist/:
 *  - index.html and every other route's files (see outputFilesFor)
 *  - 404.html: the NotFound page, served with a 404 status for unknown URLs
 *  - 200.html: the untouched client-only shell (boot loader, no content) —
 *    for /admin, and for posts, projects and platforms added in /admin since
 *    the build (server/src/pages.js gives it their head tags)
 *
 * The server bundle is built into a temp dir and deleted afterwards, so none
 * of it ships.
 */
export function prerenderPlugin(siteUrl: string): Plugin {
  let config: ResolvedConfig;

  return {
    name: "nesisoft-prerender",
    // Not in the SSR build below, which reuses this config file.
    apply: (_, env) => env.command === "build" && !env.isSsrBuild,
    configResolved(resolved) {
      config = resolved;
    },
    async closeBundle() {
      const started = Date.now();
      const outDir = path.resolve(config.root, config.build.outDir);
      const template = fs.readFileSync(path.join(outDir, "index.html"), "utf8");
      const ssrDir = fs.mkdtempSync(path.join(os.tmpdir(), "nesisoft-prerender-"));

      try {
        await build({
          configFile: config.configFile,
          mode: config.mode,
          logLevel: "warn",
          build: {
            ssr: path.resolve(config.root, "src/entry-server.tsx"),
            outDir: ssrDir,
            emptyOutDir: true,
            copyPublicDir: false,
            minify: false,
            rollupOptions: {
              // .mjs because the temp dir has no package.json saying "type": "module".
              output: { entryFileNames: "[name].mjs", chunkFileNames: "[name]-[hash].mjs" },
            },
          },
          // One self-contained bundle: Node never has to resolve (or CJS/ESM
          // interop) the app's dependencies from the temp dir.
          ssr: { noExternal: true },
        });
        const entry = pathToFileURL(path.join(ssrDir, "entry-server.mjs")).href;
        const { render } = (await import(entry)) as { render: Render };

        const write = (file: string, html: string) => {
          const target = path.join(outDir, file);
          fs.mkdirSync(path.dirname(target), { recursive: true });
          fs.writeFileSync(target, html);
        };

        // The template is the client-only shell; keep a copy before index.html
        // is overwritten with the prerendered homepage.
        write("200.html", template);

        // What the live site publishes, as the app's bundles have it: a project
        // or post unpublished in /admin gets no page, one added there its own.
        const projects = await publishedProjects(siteUrl);
        const posts = await publishedPosts(config.root);
        const postsBySlug = new Map<string, LivePost>(posts?.map((post) => [post.slug, post]) ?? []);
        const routes = getSiteRoutes(config.root, projects, posts).map((route) => route.path);
        for (const route of routes) {
          const post = route.startsWith("/blog/") ? postsBySlug.get(route.slice("/blog/".length)) : undefined;
          const rendered = await render(route, post ? [[["post", post.slug], post]] : []);
          // A price placeholder neither price list could fill (a typo, or
          // one in a title or excerpt) would be published as written.
          const unfilled = unfilledPrices(rendered.html + rendered.head);
          if (unfilled.length) {
            throw new Error(
              `[prerender] ${route} has price placeholders that don't match the price list: ` +
                `${[...new Set(unfilled)].join(", ")} (see shared/price-tokens.js)`
            );
          }
          const page = toPage(template, route, rendered);
          outputFilesFor(route).forEach((file) => write(file, page));
        }
        write("404.html", toPage(template, NOT_FOUND_URL, await render(NOT_FOUND_URL)));

        const seconds = ((Date.now() - started) / 1000).toFixed(1);
        config.logger.info(
          `\n[prerender] ${routes.length} pages, 404.html and 200.html written in ${seconds}s\n`
        );
      } finally {
        fs.rmSync(ssrDir, { recursive: true, force: true });
      }
    },
  };
}

/**
 * Fills the built index.html with one rendered page: marks <html> with its
 * path, swaps the template's default SEO tags (between the seo markers) for
 * the page's own, and puts the markup in #root — byte for byte what React
 * hydrates, so the boot loader moves out to #prerender-boot. The data the page
 * was rendered with, if any, follows as JSON for src/main.tsx to load first.
 */
function toPage(template: string, route: string, { html, head, state }: Rendered) {
  let page = replace(template, /<html([^>]*)>/, (_, attrs) => `<html${attrs} data-prerendered="${route}">`);
  page = replace(page, /( *)<!-- seo -->[\s\S]*?<!-- \/seo -->/, (_, indent: string) =>
    `${head}\n${MISMATCH_GUARD}`.replace(/^/gm, indent)
  );
  page = replace(
    page,
    /<div id="root">([\s\S]*)<\/div>(\s*<\/body>)/,
    (_, boot, end) =>
      `<div id="root">${html}</div>\n    <div id="prerender-boot">${boot}</div>` +
      (state ? `\n    <script type="application/json" id="query-state">${state}</script>` : "") +
      end
  );
  return page;
}

/** String.replace that fails loudly when index.html no longer has what it expects. */
function replace(source: string, pattern: RegExp, replacer: (...groups: string[]) => string) {
  if (!pattern.test(source)) {
    throw new Error(`[prerender] index.html no longer matches ${pattern}`);
  }
  return source.replace(pattern, replacer);
}
