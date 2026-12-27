const fs = require("node:fs"),
  { published } = require("./lib/content"),
  { render, routes, base, api } = require("./lib/render");
async function build() {
  let data,
    revision = "baseline";
  if (process.argv.includes("--live")) {
    const res = await fetch(api + "/api/snapshot", {
      signal: AbortSignal.timeout(100000),
    });
    if (!res.ok) throw Error("Snapshot unavailable");
    const snapshot = await res.json();
    revision = snapshot.revision;
    if (!/^[a-f0-9-]{36}$/.test(revision)) throw Error("Missing revision");
    data = published(snapshot.data);
  } else data = published(require("./data/portfolio-data.json"));
  const out = fs.mkdtempSync("./dist-build-");
  fs.cpSync("public", out, {
    recursive: true,
    filter: (path) => !path.endsWith("schema.js"),
  });
  const write = (file, text) => fs.writeFileSync(out + "/" + file, text);
  const verification = "google2b234f11607049c7.html";
  fs.copyFileSync(verification, out + "/" + verification);
  for (const [url, path] of Object.entries(require("./lib/thumbnails.json")))
    if (
      ![...data.projects, ...data.certifications, ...data.blogs].some(
        (x) => x.image === url || x.gallery?.split(/\s+/).includes(url),
      ) &&
      data.profile[0]?.photo !== url
    ) {
      fs.rmSync(out + "/" + path, { force: true });
      const card = require("./lib/cards.json")[path];
      if (card) fs.rmSync(out + "/" + card, { force: true });
    }
  write(
    "release.json",
    JSON.stringify({ revision, builtAt: new Date().toISOString() }),
  );
  for (const file of routes(data)) write(file, render(data, file, revision));
  write("404.html", require("./lib/missing")(base));
  write(
    "sitemap.xml",
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      routes(data)
        .map(
          (f) =>
            "<url><loc>" +
            base +
            (f === "index.html" ? "" : f) +
            "</loc></url>",
        )
        .join("") +
      "</urlset>",
  );
  write(
    "robots.txt",
    "User-agent: *\nAllow: /portfolio/\nSitemap: " + base + "sitemap.xml\n",
  );
  fs.rmSync("dist", { force: true, recursive: true });
  fs.renameSync(out, "dist");
}
build();
