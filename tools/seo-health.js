// Read only the public Pages origin. No dashboard credentials are required.
const { base } = require("../lib/render");
const assert = require("node:assert/strict"),
  fs = require("node:fs");
async function fetchText(url) {
  assert(url.startsWith(base));
  let error;
  for (let i = 0; i < 3; i++) {
    try {
      const response = await fetch(url, {
        redirect: "error",
        signal: AbortSignal.timeout(15000),
      });
      assert.equal(response.status, 200);
      assert(!/noindex/i.test(response.headers.get("x-robots-tag") || ""));
      return await response.text();
    } catch (e) {
      error = e;
      if (i < 2)
        await new Promise((resolve) => setTimeout(resolve, 1500 * (i + 1)));
    }
  }
  throw error;
}
function inspect(url, html) {
  assert(html.includes('rel="canonical" href="' + url + '"'), "canonical");
  assert.equal((html.match(/<h1[ >]/g) || []).length, 1, "heading");
  assert(!/<meta[^>]*noindex/i.test(html), "noindex");
  const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
  const description = html.match(/name="description" content="([^"]+)"/)?.[1];
  assert(title?.trim() && description?.trim(), "missing metadata");
  const schema = JSON.parse(
    html.match(/application\/ld\+json">(.+?)<\/script>/s)?.[1],
  );
  assert.equal(schema.url, url, "structured URL");
  if (url === base)
    assert(html.includes('name="google-site-verification"'), "verification");
  return { title, description };
}
async function run() {
  const xml = await fetchText(base + "sitemap.xml");
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert(
    xml.includes("<urlset") &&
      xml.includes("</urlset>") &&
      urls.includes(base) &&
      urls.length === new Set(urls).size,
    "Check sitemap",
  );
  const allowed = new Set(urls),
    errors = [],
    seen = { title: new Set(), description: new Set() };
  let index = 0;
  async function worker() {
    while (index < urls.length) {
      const url = urls[index++];
      try {
        assert(
          /^https:\/\/mudassirshah5\.github\.io\/portfolio\/(?:[\w-]+\.html)?$/.test(
            url,
          ),
        );
        const page = await fetchText(url),
          meta = inspect(url, page);
        for (const key of Object.keys(seen)) {
          if (seen[key].has(meta[key])) errors.push(url + " duplicate " + key);
          seen[key].add(meta[key]);
        }
        for (const [, href] of page.matchAll(
          /href="([\w-]+\.html)(?:#[^"]*)?"/g,
        ))
          if (href !== "index.html" && !allowed.has(base + href))
            errors.push(url + " unlisted page " + href);
      } catch (e) {
        errors.push(url + " " + e.message);
      }
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker));
  const summary =
    [
      "## Public SEO check",
      urls.length + " sitemap URLs checked · " + errors.length + " problems",
      ...errors,
    ].join("\n\n") + "\n";
  console.log(summary);
  if (process.env.GITHUB_STEP_SUMMARY)
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
  if (errors.length) process.exitCode = 1;
}
if (require.main === module)
  run().catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
module.exports = { inspect };
