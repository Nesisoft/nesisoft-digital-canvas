import { Writable } from "node:stream";
import type { ReactNode } from "react";
import { renderToPipeableStream } from "react-dom/server";
import { dehydrate, hashKey, type QueryKey } from "@tanstack/react-query";
import { StaticRouter } from "react-router-dom";
import App from "./App";
import { createQueryClient } from "./lib/queryClient";
import { SeoHeadCollector, seoHeadToHtml, type SeoHead } from "./lib/seo-head";

/**
 * Prerender entry — built and run at build time by
 * scripts/prerender-plugin.ts, never shipped to the browser. Renders one URL
 * with the same <App> tree main.tsx hydrates, and returns the markup for
 * #root plus the page's <head> tags.
 *
 * `seeds` are query data to render with (a blog post as the live site will
 * serve it); they come back as `state`, JSON for the page to carry, so
 * main.tsx starts from the same data and hydrates the same markup.
 */
export async function render(
  url: string,
  seeds: [QueryKey, unknown][] = []
): Promise<{ html: string; head: string; state: string | null }> {
  let head: SeoHead | undefined;
  const queryClient = createQueryClient();
  for (const [key, data] of seeds) queryClient.setQueryData(key, data);
  const seeded = new Set(seeds.map(([key]) => hashKey(key)));
  const Router = ({ children }: { children?: ReactNode }) => (
    <StaticRouter location={url}>{children}</StaticRouter>
  );

  try {
    const html = await renderComplete(
      <SeoHeadCollector.Provider value={(tags) => (head = tags)}>
        <App router={Router} queryClient={queryClient} />
      </SeoHeadCollector.Provider>
    );
    if (!head) throw new Error(`${url} rendered no <Seo>, so its page would have no title`);
    const state = seeds.length
      ? dehydrate(queryClient, { shouldDehydrateQuery: (query) => seeded.has(query.queryHash) })
      : null;
    return { html, head: seoHeadToHtml(head), state: state && scriptSafeJson(state) };
  } finally {
    // Nothing fetches on the server, but queries still schedule their cache
    // timers — clear them so the build exits as soon as it's done.
    queryClient.clear();
  }
}

/**
 * Waits for every lazy route and Suspense boundary to resolve (onAllReady),
 * so the markup holds the page itself, not its RouteFallback. An unlimited
 * progressiveChunkSize keeps every boundary inline: no hidden segments that
 * need a script to reveal them.
 */
function renderComplete(element: ReactNode): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    const { pipe } = renderToPipeableStream(element, {
      progressiveChunkSize: Number.POSITIVE_INFINITY,
      onAllReady() {
        pipe(
          new Writable({
            write(chunk: Buffer, _encoding, done) {
              chunks.push(chunk);
              done();
            },
            final(done) {
              // Decoded once at the end, so no character is split across chunks.
              resolve(Buffer.concat(chunks).toString("utf8"));
              done();
            },
          })
        );
      },
      // Any error would leave a page half-rendered: fail the build instead.
      onShellError: reject,
      onError: reject,
    });
  });
}

/**
 * JSON that can sit inside a <script> element: "<" is escaped, so text in a
 * post (say "</script>") can't end the element early. JSON.parse reads it back
 * unchanged.
 */
function scriptSafeJson(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
