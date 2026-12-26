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
  function demo(header) {
    const social = [header],
      daily = ["Date,Clicks,Impressions,CTR,Position"];
    const channels = ["Instagram", "LinkedIn", "YouTube"];
    const posts = [
      "Launching BazUp",
      "Market research",
      "A week in economics",
      "SQL in practice",
      "My internship notes",
      "AI for founders",
      "Behind the dashboard",
      "Project walkthrough",
    ];
    for (let i = 0; i < 56; i++) {
      const date = shift("2026-05-01", i);
      const wave = Math.sin(i * 1.27) + Math.sin(i * 0.52);
      const clicks = Math.round(24 + i * 0.6 + wave * 10);
      daily.push(
        [
          date,
          clicks,
          clicks * 18 + i * 3 + 130,
          "",
          Math.round(15 - i * 0.14),
        ].join(","),
      );
      for (let j = 0; j < 3; j++) {
        const views = Math.round(
          (1150 + i * 24 + wave * 330 + ((i * 13 + j * 11) % 17) * 46) *
            (1 - j * 0.22),
        );
        social.push(
          [
            date,
            channels[j],
            j === 1 ? "Personal" : "BazUp Media",
            posts[(i + j) % 8] + " " + (i + 1),
            views,
            Math.round(views * (0.034 + (i % 6) * 0.003)),
            Math.round(views * 0.008),
            Math.round(views * 0.012),
          ].join(","),
        );
      }
    }
    return [
      social.join("\n"),
      daily.join("\n"),
      "Top pages,Clicks,Impressions,CTR,Position\n/portfolio/,670,13420,,4\n/portfolio/projects,230,8600,,8\n/portfolio/cv,164,2400,,7\n/portfolio/blog,236,7200,,9",
      "Device,Clicks,Impressions\nMobile,730,18600\nDesktop,515,11320\nTablet,55,1700",
      "Country,Clicks,Impressions\nPakistan,615,15200\nUnited States,305,8500\nUnited Kingdom,235,5400\nCanada,145,2520",
    ];
  }
  return { select, metrics, groups, account, format, count, names, demo };
})();
if (typeof module !== "undefined") module.exports = insightCharts;
