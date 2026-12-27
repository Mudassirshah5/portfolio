const { dates } = require("./search");
const actions = [
  "contact_click",
  "whatsapp_click",
  "email_click",
  "cv_download",
  "cv_print",
  "inquiry_sent",
];
function period(range = {}) {
  const days = range?.days ?? 28;
  if (days === "custom") {
    const { startDate, endDate } = dates(range, Date.now() + 3 * 86400000);
    return { startDate, endDate };
  }
  if (["today", "yesterday"].includes(days))
    return { startDate: days, endDate: days };
  if (![7, 28, 90, 365].includes(days))
    throw Object.assign(Error("Choose a report period."), { safe: true });
  return { startDate: days - 1 + "daysAgo", endDate: "today" };
}
const named = (name) => ({ name });
const values = (row) => row.metricValues.map((v) => Number(v.value));
const rows = (report) =>
  (report.rows || []).map((row) => [
    (row.dimensionValues || []).map((v) => v.value).join(" · "),
    ...values(row),
  ]);
module.exports = async function ga4(
  property,
  range,
  headers,
  call,
  connecting,
) {
  const span = period(connecting ? { days: 7 } : range);
  const post = (method, body) =>
    call(
      "https://analyticsdata.googleapis.com/v1beta/properties/" +
        property +
        ":" +
        method,
      {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify(body),
      },
    );
  const traffic = [
    "totalUsers",
    "sessions",
    "screenPageViews",
    "engagedSessions",
  ];
  const report = (dims = [], metrics = traffic, filter) => ({
    dateRanges: [span],
    metrics: metrics.map(named),
    ...(filter ? { dimensionFilter: { filter } } : {}),
    ...(dims.length
      ? {
          dimensions: dims.map(named),
          limit: dims[0] === "date" ? "500" : "10",
          orderBys: [
            dims[0] === "date"
              ? { dimension: { dimensionName: "date" } }
              : {
                  metric: {
                    metricName: metrics.includes("screenPageViews")
                      ? "screenPageViews"
                      : metrics[0],
                  },
                  desc: true,
                },
          ],
        }
      : {}),
  });
  async function batch(requests) {
    const result = await post("batchRunReports", { requests });
    if (result.reports?.length !== requests.length)
      throw Error("Missing report");
    return result.reports;
  }
  if (connecting) {
    await batch([report()]);
    return { property };
  }
  const sessions = (dim) => report([dim], ["sessions"]);
  const byAction = (list) => ({
    fieldName: "eventName",
    inListFilter: { values: list },
  });
  const optional = (p) => p.catch(() => null);
  const [core, extra, events, live] = await Promise.all([
    batch([
      report(),
      report(["date"]),
      report(["pagePath"], ["screenPageViews"]),
      sessions("sessionDefaultChannelGroup"),
      sessions("deviceCategory"),
    ]),
    optional(
      batch([
        sessions("country"),
        sessions("city"),
        sessions("browser"),
        sessions("sessionSourceMedium"),
        report(["pageTitle"], ["screenPageViews"], {
          fieldName: "pagePath",
          stringFilter: {
            matchType: "PARTIAL_REGEXP",
            value: "/project-[^/]+[.]html$",
          },
        }),
      ]),
    ),
    optional(
      batch([
        report(["eventName"], ["eventCount", "totalUsers"], byAction(actions)),
        report(
          [],
          ["totalUsers"],
          byAction(["inquiry_sent", "whatsapp_click", "email_click"]),
        ),
        report(["sessionSourceMedium"], ["sessions"], {
          fieldName: "sessionDefaultChannelGroup",
          inListFilter: { values: ["Organic Social", "Paid Social"] },
        }),
      ]),
    ),
    optional(post("runRealtimeReport", { metrics: [named("activeUsers")] })),
  ]);
  const [summary, daily, pages, channels, devices] = core;
  return {
    ga4: true,
    property,
    ...span,
    days: range?.days ?? 28,
    summary: summary.rows?.length ? values(summary.rows[0]) : null,
    daily: rows(daily),
    pages: rows(pages),
    channels: rows(channels),
    devices: rows(devices),
    extra: extra?.map(rows) ?? null,
    actions: events ? rows(events[0]) : null,
    social: events ? rows(events[2]) : null,
    contacts: events
      ? Number(events[1].rows?.[0]?.metricValues[0].value ?? 0)
      : null,
    live: live ? Number(live.rows?.[0]?.metricValues[0].value ?? 0) : null,
    limited: [...core, ...(extra || []), ...(events || [])].some(
      (r) => r.metadata?.subjectToThresholding,
    ),
  };
};
