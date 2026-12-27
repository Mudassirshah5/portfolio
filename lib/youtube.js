const day = 86400000;
const iso = (t) => new Date(t).toISOString().slice(0, 10);
function period(range = {}, created) {
  const end = iso(Date.now() - 3 * day);
  const valid = (s) =>
    typeof s === "string" &&
    /^20\d\d-\d\d-\d\d$/.test(s) &&
    Number.isFinite(Date.parse(s)) &&
    iso(Date.parse(s)) === s;
  const first = created?.slice(0, 10);
  const lifetime = range?.days === "all";
  const endDate = range?.days === "custom" ? range.end : end;
  const startDate = lifetime
    ? first
    : range?.days === "custom"
      ? range.start
      : [7, 28, 90, 365].includes(range?.days ?? 365)
        ? iso(Date.parse(end) - ((range?.days ?? 365) - 1) * day)
        : null;
  if (
    !valid(startDate) ||
    !valid(endDate) ||
    startDate > endDate ||
    endDate > end ||
    startDate < "2005-01-01"
  )
    throw Object.assign(
      Error("Choose valid dates ending by " + end + " (three days ago)."),
      { safe: true },
    );
  const length = 1 + (Date.parse(endDate) - Date.parse(startDate)) / day;
  const prior = iso(Date.parse(startDate) - length * day);
  return {
    startDate,
    endDate,
    length,
    previousStart: !lifetime && prior >= (first || "2005-01-01") ? prior : null,
  };
}
async function youtube(channel, range, call, headers) {
  const dates = period(range, channel.snippet.publishedAt);
  const { startDate, endDate, previousStart } = dates;
  const metrics =
    "views,likes,comments,shares,estimatedMinutesWatched,subscribersGained";
  const query = async (dimensions, options = {}) => {
    const params = new URLSearchParams({
      ids: "channel==" + channel.id,
      startDate,
      endDate,
      dimensions,
      metrics: "views",
      ...options,
    });
    const response = await call(
      "https://youtubeanalytics.googleapis.com/v2/reports?" + params,
      { headers },
    );
    return response.rows || [];
  };
  const daily = query("day", {
    startDate: previousStart || startDate,
    metrics,
    sort: "day",
  });
  async function videos() {
    const rows = await query("video", {
      metrics: metrics + ",averageViewDuration,averageViewPercentage",
      sort: "-views",
      maxResults: 25,
    });
    if (!rows.length) return [];
    const meta = await call(
      "https://www.googleapis.com/youtube/v3/videos?" +
        new URLSearchParams({
          part: "snippet,contentDetails",
          id: rows.map((r) => r[0]).join(","),
        }),
      { headers },
    ).catch(() => null);
    return rows.map(
      ([
        id,
        views,
        likes,
        comments,
        shares,
        minutes,
        gained,
        seconds,
        percent,
      ]) => {
        const info = meta?.items?.find(
          (i) => i.id === id && i.snippet.channelId === channel.id,
        )?.snippet;
        return {
          id,
          title: info?.title || id,
          published: info?.publishedAt?.slice(0, 10),
          views,
          likes,
          comments,
          shares,
          minutes,
          gained,
          seconds,
          percent,
        };
      },
    );
  }
  const optional = (p) => p.catch(() => null);
  const [series, top, traffic, devices, countries, formats] = await Promise.all(
    [
      daily,
      optional(videos()),
      ...[
        "insightTrafficSourceType",
        "deviceType",
        "country",
        "creatorContentType",
      ].map((d) => optional(query(d))),
    ],
  );
  return {
    ...dates,
    property: channel.id,
    title: channel.snippet.title,
    statistics: channel.statistics,
    labels: [
      "Views",
      "Likes",
      "Comments",
      "Shares",
      "Minutes watched",
      "Subscribers gained",
    ],
    rows: series.filter((r) => r[0] >= startDate),
    previous: series.filter((r) => r[0] < startDate),
    videos: top,
    breakdowns: {
      "Traffic sources": traffic,
      Devices: devices,
      Countries: countries,
      "Content formats": formats,
    },
  };
}
module.exports = { period, youtube };
