const day = 86400000;
const iso = (t) => new Date(t).toISOString().slice(0, 10);
function dates(range = {}, today = Date.now()) {
  const latest = iso(today - 3 * day),
    earliest = iso(today - 480 * day);
  const custom = range?.days === "custom",
    size = range?.days ?? 28;
  const endDate = custom ? range.end : latest;
  const startDate = custom
    ? range.start
    : [7, 28, 90, 365].includes(size)
      ? iso(Date.parse(latest) - (size - 1) * day)
      : null;
  const valid = (s) =>
    typeof s === "string" &&
    /^20\d\d-\d\d-\d\d$/.test(s) &&
    Number.isFinite(Date.parse(s)) &&
    iso(Date.parse(s)) === s;
  if (
    !valid(startDate) ||
    !valid(endDate) ||
    startDate < earliest ||
    endDate > latest ||
    startDate > endDate
  )
    throw Object.assign(
      Error("Choose a range between " + earliest + " and " + latest + "."),
      { safe: true },
    );
  const length = 1 + (Date.parse(endDate) - Date.parse(startDate)) / day;
  const prior = iso(Date.parse(startDate) - length * day);
  return {
    startDate,
    endDate,
    length,
    previousStart: prior >= earliest ? prior : null,
    previousEnd: prior >= earliest ? iso(Date.parse(startDate) - day) : null,
  };
}
async function search(property, range, headers, call) {
  const base =
    "https://www.googleapis.com/webmasters/v3/sites/" +
    encodeURIComponent(property);
  const window = dates(range);
  const { startDate, endDate, previousStart, previousEnd } = window;
  const optional = (p) => p.catch(() => null);
  const term = range?.term;
  if (term != null && (typeof term !== "string" || !term || term.length > 1024))
    throw Object.assign(Error("Choose a shorter query."), { safe: true });
  async function query(dim, previous = false) {
    const data = await call(base + "/searchAnalytics/query", {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({
        startDate: previous ? previousStart : startDate,
        endDate: previous ? previousEnd : endDate,
        dimensions: [dim],
        type: "web",
        rowLimit: 1000,
        ...(term
          ? {
              dimensionFilterGroups: [
                {
                  filters: [
                    {
                      dimension: "query",
                      operator: "equals",
                      expression: term,
                    },
                  ],
                },
              ],
            }
          : {}),
      }),
    });
    return (data.rows || []).map((r) => [
      r.keys[0],
      r.clicks,
      r.impressions,
      r.position ?? null,
    ]);
  }
  const maps = term
    ? null
    : optional(
        call(base + "/sitemaps", { headers }).then((r) =>
          (r.sitemap || []).map((s) => ({
            path: s.path,
            last: s.lastDownloaded,
            pending: s.isPending,
            errors: Number(s.errors || 0),
            warnings: Number(s.warnings || 0),
          })),
        ),
      );
  const pair = async (dim) =>
    Promise.all([
      dim === "date" ? query(dim) : optional(query(dim)),
      previousStart ? optional(query(dim, true)) : null,
    ]);
  const [rows, previous] = await pair("date");
  const groups = {};
  await Promise.all(
    (term ? ["page"] : ["query", "page", "country", "device"]).map(
      async (dim) => {
        groups[dim] = null;
        groups[dim] =
          rows.length || previous?.length ? await pair(dim) : [[], []];
      },
    ),
  );
  const sort = (a) => a.sort((x, y) => x[0].localeCompare(y[0]));
  return {
    ...window,
    property,
    title: property,
    search: true,
    term,
    labels: ["Clicks", "Impressions", "Click-through rate", "Avg. position"],
    rows: sort(rows),
    previous: sort(previous || []),
    priorAvailable: previous != null,
    groups,
    sitemaps: await maps,
  };
}
module.exports = { dates, search };
