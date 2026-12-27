const reportOverview = (() => {
  const number = (n) =>
    n == null ? "—" : n.toLocaleString("en-US", { maximumFractionDigits: 1 });
  const pct = (a, b) => (b && a != null ? number((a * 100) / b) + "%" : "—");
  const sum = (rows, i) =>
    rows?.length ? rows.reduce((t, r) => t + r[i], 0) : null;
  const names = {
    youtube: "YouTube",
    search: "Google Search",
    analytics: "Website · GA4",
  };
  function span(range) {
    const date = (n) =>
      new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
    const r =
      range.days === "custom"
        ? range
        : { days: "custom", start: date(range.days + 2), end: date(3) };
    if (
      !r.start ||
      !r.end ||
      r.start > r.end ||
      r.end > date(3) ||
      r.start < date(480)
    )
      throw Error(
        "Choose dates from " + date(480) + " through " + date(3) + ".",
      );
    return r;
  }
  function suggestions(d) {
    const tips = [];
    if (d.search) {
      const queries = d.groups?.query?.[0] || [],
        pages = d.groups?.page?.[0] || [];
      const before = new Map(
        (d.groups?.query?.[1] || []).map((r) => [r[0], r]),
      );
      const opportunity = queries
        .filter(([, c, n, p]) => n >= 30 && p > 3 && p <= 15 && c / n < 0.03)
        .sort((a, b) => b[2] - a[2])[0];
      if (opportunity) {
        const [term, c, n, p] = opportunity;
        tips.push(
          "“" +
            term +
            "” received " +
            c +
            " clicks from " +
            n +
            " impressions at position " +
            number(p) +
            ". Open the keyword report, check the landing page and test a clearer title. Compare CTR at a similar position.",
        );
      }
      const falling = queries
        .filter(([q, , n, p]) => {
          const old = before.get(q);
          return n >= 20 && old?.[2] >= 20 && old[3] > 0 && p - old[3] >= 2;
        })
        .sort((a, b) => b[2] - a[2])[0];
      if (falling)
        tips.push(
          "“" +
            falling[0] +
            "” moved from position " +
            number(before.get(falling[0])[3]) +
            " to " +
            number(falling[3]) +
            ". Check which page ranks and update its answer before adding new content.",
        );
      const near = pages
        .filter(([, c, n, p]) => n >= 30 && p >= 11 && p <= 20)
        .sort((a, b) => b[2] - a[2])[0];
      if (near)
        tips.push(
          near[0] +
            " averaged position " +
            number(near[3]) +
            " across " +
            near[2] +
            " impressions. Add a relevant link from a related article and check rankings next period.",
        );
      if (d.sitemaps?.some((s) => s.errors || s.warnings || s.pending))
        tips.unshift(
          "Check the Sitemaps report in Search Console. Processing or an issue is still reported.",
        );
      if (!tips.length)
        tips.push(
          d.rows.length
            ? "Review the highest-impression query and its landing page before changing titles. No high-confidence title opportunity met the current thresholds."
            : "No search rows returned. Check the property and try a longer date range.",
        );
    } else if (d.ga4) {
      const top = d.extra?.[4]?.[0],
        users = d.summary?.[0];
      if (top)
        tips.push(
          "“" +
            top[0] +
            "” led with " +
            top[1] +
            " project views. Test a link from that case study to a relevant service.",
        );
      if (users >= 20 && d.contacts === 0)
        tips.push(
          "No contact actions reported for " +
            users +
            " users. Check tracking and test a clearer contact button.",
        );
      if (!tips.length)
        tips.push(
          "Compare the busiest landing pages and saved inquiries over two equal periods before changing your contact form.",
        );
    } else {
      const top = d.videos
        ?.filter((v) => v.views >= 30)
        .sort((a, b) => b.views - a.views)[0];
      if (top)
        tips.push(
          "“" +
            top.title +
            "” earned " +
            top.views +
            " views. Test a follow-up with a different opening and compare watch time at the same age.",
        );
      else
        tips.push(
          "Try a longer period or collect more video views before ranking topics.",
        );
    }
    return tips;
  }
  function summarize(item, d) {
    const s = {
      id: item.id,
      source: names[item.provider],
      label: item.label || item.ref,
      tips: suggestions(d),
    };
    if (d.ga4) {
      const [u, sessions, v, e] = d.summary || [];
      return {
        ...s,
        metrics: [
          ["Users", number(u)],
          ["Views", number(v)],
          ["Engagement", pct(e, sessions)],
          ["Contact rate", pct(d.contacts, u)],
        ],
        series: d.daily,
      };
    }
    const r = d.rows,
      a = sum(r, 1),
      b = sum(r, 2),
      old = sum(d.previous, 1);
    return {
      ...s,
      series: r,
      metrics: d.search
        ? [
            ["Clicks", number(a)],
            ["Impressions", number(b)],
            ["CTR", pct(a, b)],
            ["Prior clicks", number(old)],
          ]
        : [
            ["Views", number(a)],
            ["Minutes watched", number(sum(r, 5))],
            ["Subscribers gained", number(sum(r, 6))],
            ["Prior views", number(old)],
          ],
    };
  }
  async function collect(accounts, load, current) {
    const results = [];
    for (const item of accounts) {
      if (!current()) break;
      try {
        results.push(summarize(item, await load(item)));
      } catch (e) {
        results.push({
          id: item.id,
          source: names[item.provider],
          label: item.label || item.ref,
          error: e.message || "Report unavailable",
        });
      }
    }
    return results;
  }
  const node = (tag, text = "", cls = "") => {
    const n = document.createElement(tag);
    n.textContent = text;
    n.className = cls;
    return n;
  };
  function exportReport(name, period, results, print) {
    const doc = document.implementation.createHTMLDocument(
      name + " · Performance report",
    );
    const meta = node("meta");
    meta.name = "viewport";
    meta.content = "width=device-width, initial-scale=1";
    const style = node(
      "style",
      `
 body{margin:auto;padding:5%;max-width:980px;color:#113635;font:16px/1.55 system-ui}
 header{border-top:6px solid #00756b;padding:20px 0}
 h1{font: bold 38px Georgia;margin:8px 0}small{color:#066c62;font-weight:bold;letter-spacing:.08em}
 section{border-top:1px solid #aecfc7;padding:16px 0;break-inside:avoid;overflow-wrap:anywhere}
 h2{margin:0 0 12px}dl{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px}
 dl div{border:1px solid #bddbd3;background:#f0f8f5;padding:12px;border-radius:12px}
 dd{font-size:24px;font-weight:bold;margin:0}footer{font-size:13px;color:#4a6562} @page{margin:16mm}
 `,
    );
    doc.head.append(meta, style);
    const header = node("header");
    header.append(
      node("small", "DIGITAL PERFORMANCE REPORT"),
      node("h1", name),
      node("strong", period.start + " to " + period.end),
    );
    doc.body.append(header);
    for (const r of results) {
      const section = node("section");
      section.append(node("small", r.source), node("h2", r.label));
      if (r.error)
        section.append(node("p", "Report unavailable for this period."));
      else {
        const list = node("dl");
        for (const [label, value] of r.metrics) {
          const tile = node("div");
          tile.append(node("dt", label), node("dd", value));
          list.append(tile);
        }
        section.append(list, node("strong", "Recommended experiments"));
        for (const text of r.tips) section.append(node("p", text));
      }
      doc.body.append(section);
    }
    doc.body.append(
      node(
        "footer",
        "Prepared " +
          new Date().toISOString().slice(0, 10) +
          " · Prior figures cover the preceding equal period. A dash marks unavailable data. Contact rate measures users who clicked email or WhatsApp or saved an inquiry. Platform audiences may overlap.",
      ),
    );
    if (print) {
      const popup = window.open("", "_blank");
      if (!popup) {
        alert(
          "Allow pop-ups to print, or download the report and print from your browser.",
        );
        return;
      }
      popup.opener = null;
      popup.document.documentElement.replaceChildren(
        doc.head.cloneNode(true),
        doc.body.cloneNode(true),
      );
      popup.print();
      return;
    }
    const file = new Blob(
      ["<!doctype html><meta charset=utf-8>", doc.documentElement.outerHTML],
      { type: "text/html;charset=utf-8" },
    );
    const link = node("a");
    link.href = URL.createObjectURL(file);
    link.download = "client-report-" + period.end + ".html";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 5000);
  }
  function draw(out, name, period, results, open) {
    out.replaceChildren();
    out.className = "ga-board";
    const head = node("section", "", "ga-head"),
      title = node("div");
    title.append(
      node("small", "PERFORMANCE OVERVIEW"),
      node("h3", name),
      node(
        "span",
        period.start + " – " + period.end + " · Latest three days excluded",
      ),
    );
    head.append(title);
    out.append(head);
    const tools = node("div", "", "ov-tools");
    for (const [text, print] of [
      ["Download client report", false],
      ["Print / PDF", true],
    ]) {
      const b = node("button", text);
      b.type = "button";
      b.onclick = () => exportReport(name, period, results, print);
      tools.append(b);
    }
    out.append(tools);
    const grid = node("div", "", "ov-grid");
    out.append(grid);
    for (const r of results) {
      const box = node("section", "", "ga-box ov-card"),
        b = node("button", "Open report →");
      b.type = "button";
      b.onclick = () => open(r.id);
      box.append(node("small", r.source), node("h4", r.label));
      grid.append(box);
      if (r.error) box.append(node("p", r.error));
      else {
        const [[label, value], ...more] = r.metrics;
        box.append(
          node("strong", value + " " + label.toLowerCase(), "ov-total"),
        );
        if (r.series.length) {
          const chart = node("div", "", "ov-bars"),
            info = node(
              "small",
              "Daily " + label.toLowerCase() + " · reported days",
            );
          const max = Math.max(1, ...r.series.map((x) => x[1]));
          for (const [date, val] of r.series) {
            const bar = node("span");
            bar.style.height = Math.max(2, (100 * val) / max) + "%";
            bar.title = date + " · " + number(val);
            bar.onpointerenter = () => (info.textContent = bar.title);
            chart.append(bar);
          }
          box.append(chart, info);
        } else box.append(node("p", "No reported days"));
        for (const [k, v] of more) {
          const row = node("div", "", "ga-read");
          row.append(node("span", k), node("strong", v));
          box.append(row);
        }
      }
      box.append(b);
    }
    const advice = node("section", "", "ga-box ga-tips");
    advice.append(node("h4", "Priorities for this period"));
    for (const r of results)
      for (const t of r.tips || [])
        advice.append(node("p", r.label + " · " + t));
    if (advice.childElementCount > 1) out.append(advice);
  }
  return { draw, span, collect, suggestions, summarize };
})();
if (typeof module !== "undefined") module.exports = reportOverview;
