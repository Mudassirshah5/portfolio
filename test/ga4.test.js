const test = require("node:test");
const assert = require("node:assert/strict");
const ga = require("../lib/ga4");
test("GA4 uses distinct report totals and limits breakdowns", async () => {
  const row = {
    metricValues: [3, 7, 14, 5].map((value) => ({ value: String(value) })),
  };
  const result = await ga("123", { days: 7 }, {}, async (url, opts) => {
    assert.equal(
      url,
      "https://analyticsdata.googleapis.com/v1beta/properties/123:batchRunReports",
    );
    const { requests } = JSON.parse(opts.body);
    assert.equal(requests.length, 5);
    assert.equal(requests[2].limit, "10");
    return { reports: [{ rows: [row] }, { rows: [row, row] }, {}, {}, {}] };
  });
  assert.deepEqual(result.summary, [3, 7, 14, 5]);
  assert.deepEqual(result.pages, []);
});
test("GA4 allows a verified empty property and distinguishes missing results", async () => {
  const call = async (_, opts) => ({
    reports: JSON.parse(opts.body).requests.map(() => ({})),
  });
  assert.deepEqual(await ga("123", undefined, {}, call, true), {
    property: "123",
  });
  assert.equal((await ga("123", {}, {}, call)).summary, null);
  await assert.rejects(ga("123", { days: 123 }, {}, call));
});
