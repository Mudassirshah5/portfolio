const test = require("node:test"),
  assert = require("node:assert/strict");
const { dates, search } = require("../lib/search");
const { compare, totals, advice, csv } = require("../editor/search");
test("SEO periods avoid unavailable history and invalid dates", () => {
  const now = Date.parse("2026-04-04");
  assert.equal(dates({ days: 365 }, now).previousStart, null);
  assert.equal(dates({ days: 7 }, now).previousStart, "2026-03-19");
  assert.throws(() =>
    dates({ days: "custom", start: "2026-02-30", end: "2026-03-20" }, now),
  );
});
test("Search CTR and position use impressions, missing rows remain unknown", () => {
  assert.deepEqual(
    totals([
      ["a", 1, 1, 1],
      ["b", 4, 99, 11],
    ]),
    [5, 100, 5, 10.9],
  );
  const list = compare([
    [
      ["a", 5, 50, 4],
      ["b", 0, 4, 10],
    ],
    [["a", 1, 30, 9]],
  ]);
  assert.equal(list[0].rank, 5);
  assert.equal(list[0].change, 4);
  assert.equal(list[1].change, null);
  assert.match(csv([["=NOW()"]]), /^"'/);
});
test("advice changes for new opportunities and empty reports", () => {
  const d = { rows: [], groups: {} };
  assert.match(advice(d)[0].title, /Wait/);
  d.rows = [["date", 4, 100, 11]];
  d.groups.query = [[["search term", 4, 100, 11]], []];
  assert.match(advice(d)[0].text, /search term/);
});
test("keyword drill-down uses exact filters and tolerates unavailable breakdowns", async () => {
  const report = await search(
    "https://example.org/",
    { days: 28, term: "my query" },
    {},
    async (url, opts) => {
      const params = JSON.parse(opts.body);
      assert.equal(
        params.dimensionFilterGroups[0].filters[0].expression,
        "my query",
      );
      if (params.dimensions[0] === "page") throw Error();
      return {
        rows: [
          { keys: [params.startDate], clicks: 1, impressions: 20, position: 6 },
        ],
      };
    },
  );
  assert.equal(report.rows.length, 1);
  assert.equal(report.groups.page[0], null);
});
