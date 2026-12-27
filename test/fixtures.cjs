const shift = (date, n) =>
  new Date(Date.parse(date) + 86400000 * n).toISOString().slice(0, 10);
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
function businessSearch(daily, charts) {
  const rows = daily.rows.map(({ date }, i) => {
    const clicks = Math.round(10 + i * 0.5 + 6 * Math.sin(i * 0.86));
    return {
      name: date,
      date,
      clicks,
      impressions: clicks * 17 + 130 + i * 5,
      position: 12 - Math.floor(i / 8),
    };
  });
  const totals = charts.metrics(rows);
  function split(kind, labels) {
    const part = (value, i) =>
      Math.floor((value * (i + 1)) / labels.length) -
      Math.floor((value * i) / labels.length);
    const weights = {
      Pages: [0.46, 0.29, 0.17],
      Countries: [0.53, 0.22, 0.14],
      Devices: [0.6, 0.34],
      Queries: [0.37, 0.26, 0.21],
    }[kind];
    let remaining = totals.clicks;
    return {
      kind,
      dated: false,
      rows: labels.map((name, i) => {
        const clicks =
          i === labels.length - 1
            ? remaining
            : Math.floor(weights[i] * totals.clicks);
        remaining -= clicks;
        return {
          name,
          clicks,
          impressions: part(totals.impressions, i),
          date: null,
          position: null,
        };
      }),
    };
  }
  return [
    { kind: "Dates", dated: true, rows },
    split("Pages", ["/services", "/", "/work", "/contact"]),
    split("Countries", [
      "Pakistan",
      "United Kingdom",
      "United States",
      "Canada",
    ]),
    split("Devices", ["Mobile", "Desktop", "Tablet"]),
    split("Queries", ["Query 1", "Query 2", "Query 3", "Query 4"]),
  ];
}

module.exports = { demo, businessSearch };
