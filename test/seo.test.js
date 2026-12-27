const test = require("node:test");
const assert = require("node:assert/strict");
const { render, routes, base } = require("../lib/render");
const { published } = require("../lib/content");
const site = published(require("../data/portfolio-data.json"));

test("public search metadata identifies the profile and detail pages", () => {
  const titles = new Set(), descriptions = new Set();
  for (const file of routes(site)) {
    const html = render(site, file, "test");
    const schema = JSON.parse(html.match(/application\/ld\+json">(.+?)<\/script>/s)[1]);
    const title = html.match(/<title>(.*?)<\/title>/)[1];
    assert(!titles.has(title) && !descriptions.has(schema.description), file);
    titles.add(title);
    descriptions.add(schema.description);
    if (file === "index.html") {
      assert(title.startsWith(site.profile[0].name));
      assert.equal(schema.mainEntity["@id"], base + "#person");
    } else if (/^(article|project)-/.test(file)) {
      assert.match(html, /aria-label="Breadcrumb"/);
      const trail = schema.mainEntityOfPage.breadcrumb.itemListElement;
      assert.equal(trail[2].item, base + file);
      assert.equal(trail[2].name, schema.headline);
    }
  }
});
test("related work links disappear when a project is unpublished", () => {
  const copy = structuredClone(site);
  assert.match(render(copy, "article-blog-1.html", "test"), /project-proj-7.html/);
  copy.projects = copy.projects.filter(x => x.id !== "proj-7");
  assert.doesNotMatch(render(copy, "article-blog-1.html", "test"), /project-proj-7.html/);
});

test("the public privacy policy survives rebuilds and is linked across the site", () => {
  assert(routes(site).includes("privacy.html"));
  for (const file of routes(site))
    assert.match(render(site, file, "test"), /href="privacy.html">Privacy policy/);
  const policy = render(site, "privacy.html", "test");
  assert.match(policy, /BazUp Media Analytics Dashboard/);
  assert.match(policy, /myaccount.google.com\/connections/);
  assert.match(policy, /mailto:/);
});
