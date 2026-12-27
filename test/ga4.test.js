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
test("GA4 reports support relative dates, distinct conversions and realtime independently", async () => {
  for (const days of ["today", "yesterday", 7, 28, 90, 365]) {
    const result = await ga("123", { days }, {}, async (url, { body }) => {
      const { requests } = JSON.parse(body);
      if (url.endsWith("runRealtimeReport"))
        return { rows: [{ metricValues: [{ value: "4" }] }] };
      assert(requests.length <= 5);
      assert.equal(
        requests[0].dateRanges[0].startDate,
        typeof days === "string" ? days : days - 1 + "daysAgo",
      );
      if (requests[0].dimensions?.[0].name === "country") throw Error("quota");
      return {
        reports: requests.map((r) =>
          !r.dimensions ? { rows: [{ metricValues: [{ value: "2" }] }] } : {},
        ),
      };
    });
    assert.equal(result.live, 4);
    assert.equal(result.contacts, 2);
    assert.equal(result.extra, null);
  }
});
test("GA4 preserves custom dates and keeps missing action data separate from zero", async () => {
  const result = await ga(
    "123",
    {
      days: "custom",
      start: new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10),
      end: new Date(Date.now() - 5 * 86400000).toISOString().slice(0, 10),
    },
    {},
    async (url, { body }) => {
      const { requests } = JSON.parse(body);
      if (!requests || requests[0].dimensions) throw Error("quota");
      return { reports: requests.map(() => ({})) };
    },
  );
  assert.equal(
    result.startDate,
    new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10),
  );
  assert.equal(result.live, null);
  assert.equal(result.actions, null);
});
