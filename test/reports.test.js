const test = require("node:test"),
  assert = require("node:assert/strict");
const reports = require("../editor/reports"),
  charts = require("../editor/charts"),
  model = require("../editor/analytics");
const files = require("./fixtures.cjs")
  .demo(model.socialHeader)
  .map(model.parse);
test("BazUp search breakdowns reconcile to daily totals and stay separate from Personal", () => {
  const [daily, ...dimensions] = require("./fixtures.cjs").businessSearch(
    files[1],
    charts,
  );
  assert.notEqual(daily.rows[0].clicks, files[1].rows[0].clicks);
  assert.deepEqual(
    dimensions.map((f) => f.kind),
    ["Pages", "Countries", "Devices", "Queries"],
  );
  for (const file of dimensions)
    for (const k of ["clicks", "impressions"])
      assert.equal(charts.metrics(file.rows)[k], charts.metrics(daily.rows)[k]);
});
test("printable report escapes labels and respects filters and previous periods", () => {
  const view = charts.select(files[0], charts.account(files[0].rows[1]), "7");
  view.rows[0].post = "<script>secret</script>";
  view.rows[0].actions = 9999;
  const { html } = reports.report(
    {
      name: "<img>",
      kind: "Social",
      scope: "LinkedIn",
      sample: true,
      keys: ["actions", "views"],
      view,
    },
    charts,
  );
  assert.match(html, /FICTIONAL SAMPLE/);
  assert.match(html, /Previous 7 days/);
  assert.match(html, /&lt;script&gt;/);
  assert.doesNotMatch(html, /<img|<script|BazUp Media/);
});
test("no invented comparison or rate with missing exposure", () => {
  const view = charts.select(
    model.parse("Top queries,Clicks,Impressions\nprivate,0,0"),
    "",
    "",
  );
  const { html } = reports.report(
    { name: "Client", kind: "Queries", view, keys: ["ctr"] },
    charts,
  );
  assert.doesNotMatch(html, /private|Previous|NaN|Infinity/);
  assert.match(html, /Query 1/);
});
