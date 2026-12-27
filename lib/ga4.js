const { dates } = require("./search");
module.exports = async function ga4(
  property,
  range,
  headers,
  call,
  connecting,
) {
  const { startDate, endDate } = dates(connecting ? { days: 7 } : range);
  const metrics = [
    "totalUsers",
    "sessions",
    "screenPageViews",
    "engagedSessions",
  ].map((name) => ({ name }));
  const requests = (
    connecting
      ? [null]
      : [
          null,
          "date",
          "pagePath",
          "sessionDefaultChannelGroup",
          "deviceCategory",
        ]
  ).map((name) => ({
    dateRanges: [{ startDate, endDate }],
    metrics,
    ...(name
      ? {
          dimensions: [{ name }],
          orderBys:
            name === "date"
              ? [{ dimension: { dimensionName: name } }]
              : [
                  {
                    metric: {
                      metricName:
                        name === "pagePath" ? "screenPageViews" : "sessions",
                    },
                    desc: true,
                  },
                ],
          limit: name === "date" ? "500" : "10",
        }
      : {}),
  }));
  const result = await call(
    "https://analyticsdata.googleapis.com/v1beta/properties/" +
      property +
      ":batchRunReports",
    {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ requests }),
    },
  );
  if (result.reports?.length !== requests.length) throw Error("Missing report");
  if (connecting) return { property };
  const [summary, daily, pages, channels, devices] = result.reports.map(
    (report) =>
      (report.rows || []).map((row) => [
        row.dimensionValues?.[0]?.value || "",
        ...row.metricValues.map((m) => Number(m.value)),
      ]),
  );
  return {
    ga4: true,
    property,
    startDate,
    endDate,
    summary: summary[0]?.slice(1) || null,
    daily,
    pages,
    channels,
    devices,
  };
};
