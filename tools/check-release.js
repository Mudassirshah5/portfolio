const assert = require("node:assert/strict"),
  fs = require("node:fs");
const dir = "dist/",
  files = fs.readdirSync(dir);
assert.deepEqual(fs.readdirSync(dir + "admin").sort(), [
  "index.html",
  "login.html",
]);
const sitemap = fs.readFileSync(dir + "sitemap.xml", "utf8");
const verification = "google2b234f11607049c7.html";
assert.equal(
  fs.readFileSync(dir + verification, "utf8"),
  "google-site-verification: " + verification,
);
assert(!sitemap.includes(verification));
assert(
  fs
    .readFileSync(dir + "index.html", "utf8")
    .split("</head>")[0]
    .includes(
      '<meta name="google-site-verification" content="wdGWIdb-nSdHGIApavRITiDRfI6v-yYSll-1H4c-vR0" />',
    ),
);
const urls = new Set();
for (const f of files) {
  assert(
    /^(admin|assets|site\.js|style\.css|release\.json|robots\.txt|sitemap\.xml|[\w-]+\.html)$/.test(
      f,
    ),
    f,
  );
  if (f === verification || !f.endsWith(".html")) continue;
  const html = fs.readFileSync(dir + f, "utf8");
  assert.equal((html.match(/<h1[ >]/g) || []).length, 1, f);
  if (f === "404.html") {
    assert(
      html.includes('name="robots" content="noindex"') &&
        !sitemap.includes("404.html"),
    );
    for (const [, href] of html.matchAll(/href="([^"]+)"/g)) {
      const u = new URL(href);
      assert(
        u.origin === "https://mudassirshah5.github.io" &&
          u.pathname.startsWith("/portfolio/"),
      );
      assert(fs.existsSync(dir + (u.pathname.slice(11) || "index.html")));
    }
    continue;
  }
  const url = html.match(/rel="canonical" href="([^"]+)"/)[1];
  assert(!urls.has(url), url);
  urls.add(url);
  for (const tag of [
    "<title>",
    'name="description" content="',
    'property="og:image" content="',
  ]) {
    const content = html.split(tag)[1]?.split(/["<]/)[0];
    assert(content, f + " " + tag);
  }
  assert(sitemap.includes("<loc>" + url + "</loc>"), url);
  JSON.parse(html.match(/application\/ld\+json">(.+?)<\/script>/s)[1]);
  for (const [, href] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (/^(https:|mailto:|data:)/.test(href)) continue;
    const [path, anchor] = href.split("#");
    if (anchor)
      assert(
        fs
          .readFileSync(dir + (path || f), "utf8")
          .includes('id="' + anchor + '"'),
        f + " broken " + href,
      );
    assert(fs.existsSync(dir + href.split(/[?#]/)[0]), f + " missing " + href);
  }
}
console.log(
  "Verified public files, metadata, local links and sitemap for",
  files.filter((x) => x !== verification && x.endsWith(".html")).length,
  "pages",
);
