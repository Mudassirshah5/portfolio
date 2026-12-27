const { test } = require("node:test");
const assert = require("node:assert/strict");
const { select, metrics, groups, account } = require("../editor/charts");
const { parse, socialHeader } = require("../editor/analytics");

test("social cards aggregate by account, post date and weighted engagement", () => {
  const f = parse(
    socialHeader +
      "\n2026-01-01,A,Brand,One,100,1,3,2\n2026-01-01,B,Brand,Two,300,1,1,0",
  );
  assert.equal(metrics(f.rows).rate, 2);
  assert.equal(select(f, "", "7").series[0].posts, 2);
  assert.equal(select(f, account(f.rows[0]), "7").series[0].rate, 6);
  assert.equal(groups(f.rows, account).length, 2);
  assert.equal(metrics([{ views: 0, actions: 0 }]).rate, null);
});
test("compare only complete consecutive periods and keep filters inclusive", () => {
  const [posts, daily] = require("./fixtures.cjs")
    .demo(socialHeader)
    .map(parse);
  const range = select(posts, "", "28");
  assert.equal(range.rows.length, 84);
  assert.equal(range.previous.posts, 84);
  assert.equal(range.series.length, 28);
  assert.equal(
    select(daily, "", "custom", range.start, range.end).rows.length,
    28,
  );
  daily.rows.splice(1, 1);
  assert.equal(select(daily, "", "28").previous, null);
  assert.throws(() => select(daily, "", "custom", range.end, range.start));
  assert.equal(
    select(posts, "", "custom", "2026-01-01", "2026-02-01").rows.length,
    0,
  );
});
test("search aggregates use weighted CTR and ranking when supplied", () => {
  const f = parse(
    "Device,Clicks,Impressions,Position\nMobile,15,300,2\nDesktop,5,100,6",
  );
  const m = metrics(select(f, "", "7").rows);
  assert.equal(m.position, 3);
  assert.equal(m.ctr, 5);
  assert.equal(metrics([{ impressions: 20, clicks: 4 }]).position, null);
});
