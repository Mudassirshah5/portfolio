const test = require("node:test");
const assert = require("node:assert/strict");
const { published } = require("../lib/content");
const { render } = require("../lib/render");
const baseline = require("../data/portfolio-data.json");
function strip(data) {
  return (
    render(published(data), "index.html", "test").match(
      /<div role="group" class="counts".*?<\/div>/,
    )?.[0] || ""
  );
}
test("business figures link to published evidence and are readable before scripts", () => {
  const html = strip(baseline);
  assert.match(html, /data-count="39">39<\/span>/);
  assert.equal(html.match(/data-count=/g).length, 3);
  assert.doesNotMatch(html, /LOVCUS|sales calls/i);
  for (const url of [
    "skills.html",
    "projects.html",
    "certifications.html",
  ])
    assert.ok(html.includes('href="' + url + '"'));
});
test("totals follow publication and hidden sections", () => {
  const d = structuredClone(baseline);
  d.projects[0].draft = true;
  d.certifications[0].draft = true;
  d.achievements.find((r) => r.id === "search-plan").draft = true;
  const html = strip(d);
  assert.match(html, /data-count="12"/);
  assert.match(html, /data-count="9"/);
  assert.doesNotMatch(html, /data-count="40"/);
  d.profile[0].hidden = "experience, projects, certifications, skills";
  assert.equal(strip(d), "");
});
test("the search campaign stays in the CV and off the homepage", () => {
  const data = published(baseline);
  const home = render(data, "index.html", "test");
  assert.doesNotMatch(home, /Keywords researched|researched 40 keywords|Built a search campaign plan/i);
  assert.match(home, /What makes someone stop scrolling/);
  assert.match(render(data, "cv.html", "test"), /researched 40 keywords/);
});
