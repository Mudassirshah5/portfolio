const test = require("node:test");
const assert = require("node:assert/strict");
const { parse, generate, socialHeader } = require("../editor/analytics");
test("breakdowns use independent totals, private URL parts and phrases omitted", () => {
  const pages = parse(
    'Top pages,Clicks,Impressions,CTR,Position\n"https://example.org/project-demo?key=private#hidden",10,100,10%,5\nhttps://example.org/blog,1,100,1%,7',
  );
  const queries = parse(
    'Top queries,Clicks,Impressions\n"private, name",11,200',
  );
  const report = generate([pages, queries]);
  assert.match(report, /5.50%/);
  assert.match(report, /Review titles/);
  assert.match(report, /Query 1/);
  assert.doesNotMatch(report, /example.org|private|hidden|22 Google/);
  assert.throws(() => generate([pages, pages]), /only one/);
});
test("weekly trends require consecutive dates and handle zero baselines", () => {
  const rows = Array.from(
    { length: 14 },
    (_, i) =>
      "2026-02-" +
      String(i + 1).padStart(2, "0") +
      "," +
      (i < 7 ? "0,10" : "1,20"),
  );
  const daily = parse("Date,Clicks,Impressions\n" + rows.reverse().join("\n"));
  assert.match(generate([daily]), /unavailable from zero/);
  assert.match(generate([daily]), /change 100.00%/);
  assert.throws(() => generate([daily], "2027-01-01"), /No Dates/);
  daily.rows.splice(5, 1);
  assert.match(generate([daily]), /Missing dates/);
  assert.throws(() => parse("Date,Clicks,Impressions\n2026-02-30,10,5"));
});
test("isolate accounts and reject missing counts, duplicates and unsafe labels", () => {
  const row = "2026-02-01,Example,Personal,Post 1,100,5,1,2";
  const report = generate([
    parse(
      [
        socialHeader,
        row,
        row.replace("Personal", "Agency").replace(",100,", ",0,"),
      ].join("\n"),
    ),
  ]);
  assert.match(report, /8.00%/);
  assert.match(report, /actions per view unavailable/);
  assert.match(report, /Agency/);
  for (const bad of [
    row + "\n" + row,
    row.slice(0, -1),
    row.replace("Personal", "email@example.com"),
  ])
    assert.throws(() => parse(socialHeader + "\n" + bad));
  assert.equal(
    require("node:fs")
      .readFileSync("editor/social-template.csv", "utf8")
      .trim(),
    socialHeader,
  );
});
