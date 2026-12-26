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
  fs.cpSync("public", out, { recursive: true });
  const write = (file, text) => fs.writeFileSync(out + "/" + file, text);
  for (const file of routes(data)) write(file, render(data, file, revision));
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
