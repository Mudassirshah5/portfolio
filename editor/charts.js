// Metrics shared by the dashboard and its tests. All dates are calendar days in UTC.
const insightCharts = (() => {
  const day = 86400000;
  const iso = (ms) => new Date(ms).toISOString().slice(0, 10);
  const shift = (date, n) => iso(Date.parse(date) + n * day);
  const account = (r) => JSON.stringify([r.platform, r.account]);
  const names = {
    views: "Views",
    actions: "Engagements",
    rate: "Engagement rate",
    posts: "Posts",
    likes: "Likes",
    comments: "Comments",
    shares: "Shares",
    clicks: "Clicks",
    impressions: "Impressions",
    ctr: "Click-through rate",
    position: "Avg. position",
  };
  const count = (n) => n.toLocaleString("en-US", { maximumFractionDigits: 2 });
  const format = (n, key) =>
    n == null ? "—" : count(n) + (["rate", "ctr"].includes(key) ? "%" : "");
  const ratio = (a, b) => (b ? (100 * a) / b : null);
  function metrics(rows) {
    const sum = (k) => rows.reduce((s, r) => s + (r[k] ?? 0), 0);
    const result = { posts: rows.length };
    for (const key of [
      "views",
      "actions",
      "likes",
      "comments",
      "shares",
      "clicks",
      "impressions",
    ])
      result[key] = sum(key);
    result.rate = ratio(result.actions, result.views);
    result.ctr = ratio(result.clicks, result.impressions);
    result.position =
      result.impressions && rows.every((r) => r.position != null)
        ? rows.reduce((s, r) => s + r.impressions * r.position, 0) /
          result.impressions
        : null;
    return result;
  }
  function groups(rows, by) {
    const map = new Map();
    for (const r of rows) {
      const k = by(r);
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(r);
    }
    return [...map].map(([name, list]) => ({ name, ...metrics(list) }));
  }
  function select(file, id, period, from, to) {
    const all = file.rows.filter((r) => !id || account(r) === id);
    if (!file.dated)
      return {
        rows: all,
        previous: null,
        series: all.map((r) => ({ name: r.name, ...metrics([r]) })),
      };
    const sorted = all.sort((a, b) => a.date.localeCompare(b.date));
    const first = sorted[0].date,
      last = sorted.at(-1).date;
    const end = period === "custom" && to ? to : last;
    const start = Number(period)
      ? shift(end, 1 - Number(period))
      : period === "custom" && from
        ? from
        : first;
    if (start > end) throw Error("Choose a start date before the end date.");
    const rows = sorted.filter((r) => r.date >= start && r.date <= end);
    const length = (Date.parse(end) - Date.parse(start)) / day + 1;
    const prior = shift(start, -length);
    const before = sorted.filter((r) => r.date >= prior && r.date < start);
    const series = groups(rows, (r) => r.date);
    const full =
      series.length === length &&
      new Set(before.map((r) => r.date)).size === length;
    return {
      rows,
      series,
      previous: full ? metrics(before) : null,
      start,
      end,
      length,
    };
  }
  return { select, metrics, groups, account, format, count, names };
})();
if (typeof module !== "undefined") module.exports = insightCharts;
