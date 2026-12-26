const test = require("node:test");
const assert = require("node:assert/strict");
const { published } = require("../lib/content");
const { render, routes } = require("../lib/render");
const source = require("../data/portfolio-data.json");

test("navigation highlights the company page and respects unpublished projects", () => {
  const data = structuredClone(source);
  const site = published(data);
  const company = render(site, "project-proj-1.html", "test");
  assert.match(
    company,
    /href="project-proj-1.html" aria-current="page">BazUp Media/,
  );
  assert.match(company, /Discuss a partnership/);
  assert.equal(company.match(/aria-current=/g).length, 1);
  data.projects.find((x) => x.id === "proj-1").draft = true;
  assert.doesNotMatch(
    render(published(data), "index.html", "test").split("</nav>")[0],
    /project-proj-1.html/,
  );
});
test("public pages keep location regional and prioritize partnerships", () => {
  const site = published(source);
  for (const route of routes(site))
    assert.doesNotMatch(render(site, route, "test"), /Batkhela/i);
  const page = render(site, "index.html", "test");
  assert.match(page, /KPK, Pakistan/);
  assert.match(page, /id="topics"><option>Business partnership/);
  assert.doesNotMatch(
    page,
    /Open to internships|Hiring for an internship|<option>Employment/,
  );
});
