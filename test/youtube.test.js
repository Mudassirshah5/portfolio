const test = require("node:test"),
  assert = require("node:assert/strict");
const { period, youtube } = require("../lib/youtube");
const { analyse, totals } = require("../editor/youtube");
test("custom reports use equal inclusive windows across leap day", () => {
  const r = period({ days: "custom", start: "2024-02-28", end: "2024-03-01" });
  assert.equal(r.length, 3);
  assert.equal(r.previousStart, "2024-02-25");
  assert.throws(() =>
    period({ days: "custom", start: "2024-02-30", end: "2024-03-01" }),
  );
  assert.equal(
    period({ days: "all" }, "2019-04-05T04:00:00Z").previousStart,
    null,
  );
  assert.equal(period({ days: 365 }).length, 365);
});
test("zero activity is distinct from missing dates, rates weighted by views", () => {
  assert.equal(totals([]), null);
  assert.equal(totals([["day", 0, 0, 0, 0, 0, 0]])[6], null);
  assert.equal(
    totals([
      ["x", 10, 2, 0, 1, 0, 0],
      ["y", 90, 1, 1, 0, 0, 1],
    ])[6],
    5,
  );
});
test("missing optional breakdowns preserve historical and prior analytics", async () => {
  const data = await youtube(
    { id: "test", snippet: { publishedAt: "2015-01-01", title: "Channel" } },
    { days: "custom", start: "2024-01-02", end: "2024-01-02" },
    async (url) => {
      if (new URL(url).searchParams.get("dimensions") !== "day") throw Error();
      return {
        rows: [
          ["2024-01-01", 50, 0, 1, 2, 15, 1],
          ["2024-01-02", 0, 0, 0, 0, 0, 0],
        ],
      };
    },
    {},
  );
  assert.equal(data.previous[0][1], 50);
  assert.equal(data.videos, null);
  const a = analyse(data);
  assert.match(a.tips[0], /Channel history/);
  assert.equal(a.now[0], 0);
});
test("engagement benchmark excludes tiny samples and ranks by rate", () => {
  const videos = [1, 2, 4, 8].map((likes, i) => ({
    views: i === 3 ? 8 : 100,
    likes,
    comments: 0,
    shares: 0,
    title: "clip" + likes,
  }));
  const result = analyse({
    videos,
    rows: [["today", 308, 15, 0, 0, 2, 0]],
    previous: [],
    breakdowns: {},
  });
  assert(
    result.tips.some((t) => t.includes("clip4") && t.includes("2% median")),
  );
});
test("advice responds to changes in reach, subscribers and traffic", () => {
  const insights = (views, gained, source) =>
    analyse({
      rows: [["today", 349, 6, 0, 0, 30, gained]],
      previous: [],
      videos: [{ title: "Short", views, likes: 6, comments: 0, shares: 0 }],
      breakdowns: { "Traffic sources": [[source, 300]] },
    });
  const first = insights(328, 0, "SHORTS"),
    next = insights(165, 3, "YT_SEARCH");
  assert.match(first.tips.join(" "), /93.98%/);
  assert.match(next.tips.join(" "), /which videos gained subscribers/);
  assert.doesNotMatch(next.tips.join(" "), /One video accounts/);
  assert.equal(first.topics.length, first.tips.length);
});
test("active dates retain true zeros and grouped engagement is weighted", () => {
  const { buckets } = require("../editor/youtube");
  const d = {
    startDate: "2026-01-30",
    length: 4,
    rows: [
      ["2026-01-30", 1, 1, 0, 0, 0, 0],
      ["2026-01-31", 99, 0, 0, 0, 0, 0],
      ["2026-02-01", 0, 0, 0, 0, 0, 0],
    ],
    previous: [],
  };
  assert.deepEqual(
    buckets(d, "Active days").map((b) => b.values[6]),
    [100, 0],
  );
  assert.equal(buckets(d, "Monthly")[0].values[6], 1);
  assert.equal(buckets(d, "Weekly")[0].values[6], 1);
  assert.equal(buckets(d, "Daily")[3].values, null);
});
