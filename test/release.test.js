const test = require("node:test"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  { spawnSync } = require("node:child_process");
test("manual live build only accepts published snapshots and preserves last release on failure", (t) => {
  const dir = fs.mkdtempSync(
    path.join(require("node:os").tmpdir(), "portfolio-build-"),
  );
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  for (const file of [
    "google2b234f11607049c7.html",
    "public",
    "lib",
    "build.js",
    "tools/check-release.js",
  ])
    fs.cpSync(file, path.join(dir, file), { recursive: true });
  const data = structuredClone(require("../data/portfolio-data.json"));
  const thumbs = require("../lib/thumbnails.json");
  const cards = require("../lib/cards.json");
  const [hiddenProject, reused, gallery] = data.projects.filter(
    (p) => cards[thumbs[p.image]],
  );
  hiddenProject.draft = reused.draft = true;
  gallery.gallery = reused.image;
  const item = data.blogs[0];
  item.pending = { ...item, content: "PRIVATE-FIXTURE" };
  data.blogs[1].draft = true;
  data.blogs[1].content = "HIDDEN-FIXTURE";
  fs.writeFileSync(
    path.join(dir, "snapshot.json"),
    JSON.stringify({ revision: crypto.randomUUID(), data }),
  );
  fs.writeFileSync(
    path.join(dir, "local.cjs"),
    'global.fetch=async()=>({ok:!process.env.TEST_OFFLINE,json:async()=>require("./snapshot.json")})',
  );
  const run = (offline = "") =>
    spawnSync(process.execPath, ["-r", "./local.cjs", "build.js", "--live"], {
      cwd: dir,
      env: { TEST_OFFLINE: offline },
    });
  const first = run();
  assert.equal(first.status, 0, first.stderr.toString());
  const check = spawnSync(process.execPath, ["tools/check-release.js"], {
    cwd: dir,
  });
  assert.equal(check.status, 0, check.stderr.toString());
  const folder = path.join(dir, "dist");
  for (const file of fs.readdirSync(folder, { recursive: true })) {
    const p = path.join(folder, file);
    if (fs.statSync(p).isFile())
      assert(!fs.readFileSync(p).includes("-FIXTURE"));
  }
  const hiddenImage = thumbs[hiddenProject.image];
  assert(!fs.existsSync(path.join(folder, hiddenImage)));
  assert(!fs.existsSync(path.join(folder, cards[hiddenImage])));
  assert(fs.existsSync(path.join(folder, thumbs[reused.image])));
  const release = () =>
    fs.readFileSync(path.join(folder, "release.json"), "utf8");
  const before = release();
  assert.notEqual(run("yes").status, 0);
  assert.equal(before, release());
});
