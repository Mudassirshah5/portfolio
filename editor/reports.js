const reportTools = (() => {
  // Resolve writes only once the browser has committed the transaction.
  function storage(action, key, data) {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open("portfolio.analytics.v1", 1);
      request.onupgradeneeded = () =>
        request.result.createObjectStore("profiles");
      request.onerror = request.onblocked = () =>
        reject(Error("Storage unavailable"));
      request.onsuccess = () => {
        const db = request.result;
        const tx = db.transaction(
          "profiles",
          action === "get" ? "readonly" : "readwrite",
        );
        const store = tx.objectStore("profiles");
        const op = action === "put" ? store.put(data, key) : store[action](key);
        tx.oncomplete = () => resolve(op.result);
        tx.onabort = () => reject(tx.error);
        db.close();
      };
    });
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

  function report({ name, scope, kind, view, sample, keys }, charts) {
    const { format, count, names, metrics } = charts;
    const social = kind === "Social",
      key = social ? "actions" : "clicks";
    const totals = metrics(view.rows);
    const ranked = [...view.rows].sort((a, b) => b[key] - a[key]);
    const label = (r) =>
      social ? [r.post, r.platform, r.account, r.date].join(" · ") : r.name;
    const top = ranked[0];
    const lead = top[key]
      ? label(top) +
        " led with " +
        count(top[key]) +
        " " +
        names[key].toLowerCase() +
        " (" +
        count((100 * top[key]) / totals[key]) +
        "% of the total)."
      : "No " + names[key].toLowerCase() + " recorded in this selection.";
    const opportunity =
      !social &&
      ranked
        .filter(
          (r) => r.impressions && (100 * r.clicks) / r.impressions < totals.ctr,
        )
        .sort((a, b) => b.impressions - a.impressions)[0];
    const tip = social
      ? top.actions
        ? "Test the leading post’s format again with a new opening. Compare engagement rates after the same number of days."
        : "Try a specific question in your next post and track replies."
      : opportunity
        ? opportunity.name +
          " had " +
          count(opportunity.impressions) +
          " impressions at " +
          format((100 * opportunity.clicks) / opportunity.impressions, "ctr") +
          " CTR, below the overall rate. Review the pages and queries behind those impressions."
        : "Compare high-impression pages with their search terms before changing page titles.";
    const period = view.start
      ? view.start + " – " + view.end
      : "Full export · dates unavailable";
    const heading = [
      name,
      social ? scope : "Google Search · " + kind,
      period,
    ].join("   /   ");
    const escape = (value) =>
      String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;");
    const table = (columns, rows) =>
      "<table><thead><tr>" +
      columns.map((c) => "<th>" + escape(c) + "</th>").join("") +
      "</tr></thead><tbody>" +
      rows
        .map(
          (row) =>
            "<tr>" +
            row.map((c) => "<td>" + escape(c) + "</td>").join("") +
            "</tr>",
        )
        .join("") +
      "</tbody></table>";
    const html =
      '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'"><title>' +
      escape(name) +
      " · Performance</title><style>body{max-width:880px;margin:auto;padding:4%;color:#123637;font:16px/1.5 system-ui;overflow-wrap:anywhere}h1,h2{font-family:Georgia}b{color:#05695e}table{width:100%;border-collapse:collapse;font-size:90%}th,td{text-align:right;padding:.5em;border-bottom:1px solid #bdd6ce}th:first-child,td:first-child{text-align:left;width:40%}th{background:#e6f5ef}tr{break-inside:avoid}@media(max-width:550px){table{font-size:12px;table-layout:fixed}td,th{padding:3px}}</style><body><b>" +
      (sample ? "FICTIONAL SAMPLE" : "IMPORTED DATA") +
      " · " +
      new Date().toISOString().slice(0, 10) +
      "</b><h1>Performance report</h1><p>" +
      escape(heading) +
      "</p>" +
      table(
        [
          "Metric",
          "Selected",
          ...(view.previous ? ["Previous " + view.length + " days"] : []),
        ],
        keys.map((k) => [
          names[k],
          format(totals[k], k),
          ...(view.previous ? [format(view.previous[k], k)] : []),
        ]),
      ) +
      "<h2>What stands out</h2><p>" +
      escape(lead) +
      "</p><p>" +
      escape(tip) +
      "</p><h2>Top " +
      Math.min(10, ranked.length) +
      " by " +
      names[key].toLowerCase() +
      "</h2>" +
      table(
        social
          ? ["Post", "Views", "Engagements", "Rate"]
          : [kind, "Clicks", "Impressions", "CTR"],
        ranked.slice(0, 10).map((r) => {
          const m = metrics([r]);
          return [
            label(r),
            ...(social
              ? ["views", "actions", "rate"]
              : ["clicks", "impressions", "ctr"]
            ).map((k) => format(m[k], k)),
          ];
        }),
      ) +
      "<p>" +
      (social
        ? "Rate = (likes + comments + shares) ÷ views. Dates refer to publication."
        : "CTR = clicks ÷ impressions. Query labels are anonymized.") +
      "</p></body></html>";
    return { lead, tip, html };
  }
  return { storage, businessSearch, report };
})();
if (typeof module !== "undefined") module.exports = reportTools;
