/**
 * Rebuilds the live site after a change in /admin that its prerendered pages
 * show. Pages, the sitemap and what a page shows before its data loads are
 * built from what the site publishes at build time
 * (scripts/live-snapshot-plugin.ts), so without a rebuild a project or post
 * unpublished in /admin keeps its prerendered page, and flashes in lists,
 * until the next deploy.
 *
 * Set DEPLOY_HOOK_URL to a Vercel Deploy Hook for the production branch
 * (Project Settings → Git → Deploy Hooks). It's a secret: anyone with the
 * URL can start a deploy, so it's never logged or sent to the browser.
 * Unset, nothing is rebuilt and the change reaches the prerendered pages at
 * the next deploy (the live data still shows once a page loads).
 */

/** "started", "failed", or "off" when no hook is set. */
export async function requestSiteRebuild(reason) {
  const hook = (process.env.DEPLOY_HOOK_URL || "").trim();
  if (!hook) return "off";
  let url;
  try {
    url = new URL(hook);
    if (url.protocol !== "https:") throw new Error("not https");
  } catch {
    console.error("[rebuild] DEPLOY_HOOK_URL isn't an https URL, so the site wasn't rebuilt");
    return "failed";
  }
  try {
    const response = await fetch(url, { method: "POST", signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error(`the hook answered HTTP ${response.status}`);
    console.log(`[rebuild] requested a rebuild: ${reason}`);
    return "started";
  } catch (err) {
    console.error(`[rebuild] couldn't request a rebuild (${reason}): ${err.message}`);
    return "failed";
  }
}
