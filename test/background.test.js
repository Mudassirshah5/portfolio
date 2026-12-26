const test = require("node:test");
const assert = require("node:assert/strict");
const { published } = require("../lib/content");
const { render } = require("../lib/render");
const source = require("../data/portfolio-data.json");
const home = (data) => render(published(data), "index.html", "test");

test("homepage supports old profiles, private crops, approved photos and illustration", () => {
  const data = structuredClone(source),
    p = data.profile[0];
  assert.match(home(data), /valley-dawn\.webp/);
  p.pending = {
    ...p,
    background: "https://example.org/mountain.webp",
    focus: "top-right",
    zoom: "125",
  };
  assert.doesNotMatch(home(data), /mountain\.webp/);
  data.profile[0] = p.pending;
  assert.match(home(data), /scenery focus-top-right zoom-125/);
  assert.match(home(data), /https:\/\/example.org\/mountain.webp/);
  data.profile[0].background = "";
  assert.match(home(data), /class="valley"/);
  assert.doesNotMatch(home(data), /valley-dawn\.webp/);
});
test("reject unsafe background URLs and invalid crop options", () => {
  for (const [key, value] of [
    ["background", "javascript:alert(1)"],
    ["background", "../private.png"],
    ["background", "http://example.com/image.png"],
    ["background", "https://user:password@example.org/image.jpg"],
    ["focus", "left injected"],
    ["zoom", "200"],
  ]) {
    const data = structuredClone(source);
    data.profile[0][key] = value;
    assert.throws(() => published(data));
  }
});

test("headline keeps roles readable without scripts and escapes custom titles", () => {
  const data = structuredClone(source);
  data.profile[0].title = "Founder · Web & App Developer · <Illustrator>";
  const page = home(data);
  assert.match(page, /Founder · Web &amp; App Developer · &lt;Illustrator&gt;/);
  assert.match(page, /Pause rotating titles/);
  assert.doesNotMatch(page, /<Illustrator>/);
  data.profile[0].title = "Entrepreneur";
  assert.match(home(data), /<strong>Entrepreneur<\/strong>/);
  assert.doesNotMatch(home(data), /Pause rotating titles/);
  data.profile[0].title = "";
  assert.doesNotMatch(home(data), /Pause rotating titles/);
});
