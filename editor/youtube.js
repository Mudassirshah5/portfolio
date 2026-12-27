const youtubeDashboard = (() => {
  const fmt = (n) =>
    n == null
      ? "—"
      : Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 });
  const pct = (a, b) => (b ? (100 * a) / b : null);
  function totals(rows) {
    if (!rows.length) return null;
    const t = Array(6).fill(0);
    for (const row of rows) t.forEach((_, i) => (t[i] += Number(row[i + 1])));
    return [...t, pct(t[1] + t[2] + t[3], t[0]), pct(t[5], t[0])];
  }
  function analyse(data) {
    const now = totals(data.rows),
      prior = totals(data.previous);
    const topics = [];
    function add(topic, text) {
      topics.push(topic);
      tips.push(text);
    }
    const tips = [],
      videos = (data.videos || []).map((v) => ({
        ...v,
        rate: pct(v.likes + v.comments + v.shares, v.views),
      }));
    const sorted = videos
      .filter((v) => v.views > 0)
      .sort((a, b) => b.views - a.views);
    if (!now)
      add(
        "Check available dates",
        "No daily data returned. Try Channel history or compare the dates in YouTube Studio.",
      );
    else if (!now[0])
      add(
        "Restart with a small test",
        "No views in this window. Select Channel history to find earlier topics. For a restart, publish two similar Shorts with different openings and compare their first seven days in Studio.",
      );
    else {
      const [views, likes, comments, shares, , gained, rate] = now;
      add(
        "Start a conversation",
        fmt(likes + comments + shares) +
          " interactions ÷ " +
          fmt(views) +
          " views = " +
          fmt(rate) +
          "% engagement. " +
          (comments
            ? "Turn a recurring viewer question into a follow-up."
            : "End your next video with one specific question and track comments per 100 views."),
      );
      if (sorted.length) {
        const best = sorted[0];
        const comparable = sorted.filter((v) => v.views >= 30);
        if (comparable.length >= 3) {
          const ranked = comparable.slice().sort((a, b) => b.rate - a.rate);
          const middle = Math.floor(ranked.length / 2);
          const median =
            (ranked[middle].rate +
              ranked[Math.floor((ranked.length - 1) / 2)].rate) /
            2;
          const leader = ranked[0];
          if (leader.rate > median)
            add(
              "Compare engagement",
              "For engagement, try a follow-up to “" +
                leader.title +
                "”. Its " +
                fmt(leader.rate) +
                "% rate beat the " +
                fmt(median) +
                "% median among " +
                ranked.length +
                " listed videos with 30+ views. Use that median as a benchmark and check again after the first 30 views.",
            );
        }
        add(
          "Test a follow-up",
          "“" +
            best.title +
            "” led with " +
            fmt(best.views) +
            " views" +
            (best.views <= views
              ? " (" + fmt(pct(best.views, views)) + "% of channel views). "
              : ". ") +
            (best.views >= views * 0.7
              ? "One video accounts for most of your views. Test a related idea with a new opening before committing to a series."
              : "Try a follow-up with a new opening and compare its first week with the original."),
        );
        const eligible = sorted.filter(
          (v) => v.views >= 30 && Number.isFinite(v.percent),
        );
        if (eligible.length >= 2) {
          const held = eligible.sort((a, b) => b.percent - a.percent)[0];
          add(
            "Keep viewers watching",
            "“" +
              held.title +
              "” had the highest average percentage viewed (" +
              fmt(held.percent) +
              "%) among listed videos with 30+ views. Review its opening. Compare videos of similar length because short clips and replays can raise this figure.",
          );
        } else
          add(
            "Build a fair comparison",
            "Too few videos with viewing data and 30+ views for a useful viewing comparison. Treat the ranking as a starting point.",
          );
      }
      add(
        "Turn views into subscribers",
        fmt(gained) +
          " subscribers gained · " +
          fmt((gained * 1000) / views) +
          " per 1,000 views. " +
          (gained
            ? "Check which videos gained subscribers. Repeat the strongest format and compare subscribers per 1,000 views after one week."
            : "After the main takeaway, say what viewers will learn in the next video. Track subscriptions on your next two uploads."),
      );
      const source = [...(data.breakdowns["Traffic sources"] || [])].sort(
        (a, b) => b[1] - a[1],
      )[0];
      if (source && source[1])
        add(
          "Where viewers found you",
          "Leading reported source · " +
            source[0] +
            " (" +
            fmt(source[1]) +
            " views). " +
            (source[0] === "YT_SEARCH"
              ? "Use the question your video answers in the title."
              : source[0] === "SHORTS"
                ? "Show the result in the first second of your next Short."
                : "Check which videos attracted this traffic before changing your distribution strategy."),
        );
      if (
        prior?.[0] &&
        data.rows.length === data.length &&
        data.previous.length === data.length
      )
        add(
          "Compare periods",
          "Views changed by " +
            fmt(pct(views - prior[0], prior[0])) +
            "% against the previous period. Check how many uploads each period had before crediting the topic or title.",
        );
    }
    return { now, prior, tips, topics, videos };
  }
  const node = (tag, text, cls) => {
    const e = document.createElement(tag);
    if (text != null) e.textContent = text;
    if (cls) e.className = cls;
    return e;
  };
  function graph(root, d, index, label) {
    root.replaceChildren();
    const svg = nodeNS("svg", {
      viewBox: "0 0 720 225",
      role: "img",
      "aria-label": label + " over time",
    });
    function nodeNS(tag, attrs) {
      const e = document.createElementNS("http://www.w3.org/2000/svg", tag);
      for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
      return e;
    }
    const points = (rows, start) =>
      rows.map((r) => ({
        day: (Date.parse(r[0]) - Date.parse(start)) / 86400000,
        date: r[0],
        v: totals([r])[index],
      }));
    const a = points(d.rows, d.startDate),
      b = points(d.previous, d.previousStart);
    const peak = Math.max(1, ...a.concat(b).map((p) => p.v || 0));
    const step =
      10 ** Math.max(index < 6 ? 0 : -2, Math.floor(Math.log10(peak / 4)));
    const max = 4 * step * Math.ceil(peak / (4 * step));
    const x = (i) => 68 + (640 * i) / Math.max(1, d.length - 1),
      y = (v) => 195 - (175 * v) / max;
    for (let i = 0; i <= 4; i++) {
      const h = y((max * i) / 4);
      svg.append(
        nodeNS("line", {
          x1: 68,
          x2: 708,
          y1: h,
          y2: h,
          stroke: "var(--rule)",
          "stroke-dasharray": "4 5",
        }),
      );
      const text = nodeNS("text", {
        x: 60,
        y: h + 5,
        "text-anchor": "end",
        fill: "currentColor",
        "font-size": 13,
      });
      text.textContent = Intl.NumberFormat("en", {
        notation: "compact",
        maximumFractionDigits: 2,
      }).format((max * i) / 4);
      svg.append(text);
    }
    for (const [series, color] of [
      [b, "#ba802e"],
      [a, "var(--teal)"],
    ]) {
      let path = "",
        last = -2;
      for (const p of series) {
        if (p.v == null) continue;
        path +=
          (p.day === last + 1 ? "L" : "M") + x(p.day) + " " + y(p.v) + " ";
        last = p.day;
      }
      svg.append(
        nodeNS("path", {
          d: path,
          fill: "none",
          stroke: color,
          "stroke-width": 3,
          "stroke-linecap": "round",
          "stroke-dasharray": series === b ? "6 5" : "none",
        }),
      );
    }
    const marker = nodeNS("line", {
      y1: 12,
      y2: 201,
      stroke: "currentColor",
      opacity: 0.45,
    });
    const dot = nodeNS("circle", {
      r: 5,
      fill: "var(--teal)",
      stroke: "var(--card)",
      "stroke-width": 2,
    });
    svg.append(marker, dot);
    const slider = node("input"),
      readout = node("p"),
      dates = node("div", null, "yt-dates");
    dates.append(node("small", d.startDate), node("small", d.endDate));
    slider.type = "range";
    slider.min = 0;
    slider.max = d.length - 1;
    slider.setAttribute("aria-label", "Inspect daily " + label);
    const map = (s) => new Map(s.map((p) => [p.day, p]));
    const current = map(a),
      previous = map(b);
    function inspect(i) {
      slider.value = i;
      const v = current.get(i)?.v;
      dot.setAttribute("cx", x(i));
      dot.setAttribute("cy", v == null ? -50 : y(v));
      dot.setAttribute("visibility", v == null ? "hidden" : "visible");
      marker.setAttribute("x1", x(i));
      marker.setAttribute("x2", x(i));
      const display = (m, start) =>
        new Date(Date.parse(start) + 86400000 * i).toISOString().slice(0, 10) +
        " · " +
        fmt(m.get(i)?.v) +
        (index >= 6 && m.get(i)?.v != null ? "%" : "");
      readout.textContent =
        display(current, d.startDate) +
        (b.length
          ? "   /   Previous " + display(previous, d.previousStart)
          : "");
      slider.setAttribute("aria-valuetext", readout.textContent);
    }
    slider.oninput = () => inspect(+slider.value);
    svg.onpointermove = (e) => {
      const r = svg.getBoundingClientRect();
      inspect(
        Math.max(
          0,
          Math.min(
            d.length - 1,
            Math.round(
              ((((e.clientX - r.left) * 720) / r.width - 68) / 640) *
                (d.length - 1),
            ),
          ),
        ),
      );
    };
    inspect(a.reduce((p, c) => ((c.v ?? -1) > (p.v ?? -1) ? c : p)).day);
    root.append(
      node("h3", label + " by day"),
      node(
        "small",
        "Solid · Selected dates" +
          (b.length ? "     /     Dashed · Previous period" : "") +
          "     /     — No figure",
      ),
      svg,
      dates,
      slider,
      readout,
    );
  }
  function render(root, d, profile, btn) {
    const { now, prior, tips, topics, videos } = analyse(d);
    const labels = [
      ...d.labels,
      "Engagement rate",
      "Subscribers per 100 views",
    ];
    root.replaceChildren();
    root.className = "yt-report";
    root.append(
      node("h3", d.title),
      node(
        "p",
        d.startDate +
          " – " +
          d.endDate +
          " · " +
          d.rows.length +
          " reported days · Latest three days excluded",
      ),
    );
    const s = d.statistics;
    if (s)
      root.append(
        node(
          "small",
          "Channel totals today · " +
            fmt(s.viewCount) +
            " views · " +
            (s.hiddenSubscriberCount ? "Hidden" : fmt(s.subscriberCount)) +
            " subscribers · " +
            fmt(s.videoCount) +
            " public videos",
        ),
      );
    if (now) {
      const cards = node("div", null, "yt-cards"),
        plot = node("div", null, "yt-plot");
      labels.forEach((l, i) => {
        const card = btn("", () => {
          for (const c of cards.children)
            c.setAttribute("aria-pressed", String(c === card));
          graph(plot, d, i, l);
        });
        const compare =
          d.rows.length === d.length &&
          d.previous.length === d.length &&
          prior?.[i] != null &&
          now[i] != null;
        const delta = compare ? now[i] - prior[i] : null;
        card.append(
          node("small", l),
          node("strong", fmt(now[i]) + (i >= 6 && now[i] != null ? "%" : "")),
          node(
            "small",
            compare
              ? (delta > 0 ? "+" : "") +
                  fmt(delta) +
                  (i >= 6 ? " pp" : "") +
                  " vs prior"
              : "No comparison",
          ),
        );
        const icon = document.createElementNS(
          "http://www.w3.org/2000/svg",
          "svg",
        );
        icon.setAttribute("viewBox", "0 0 24 24");
        icon.setAttribute("aria-hidden", "true");
        const path = document.createElementNS(icon.namespaceURI, "path");
        path.setAttribute(
          "d",
          [
            "M2 12Q12 -3 22 12Q12 27 2 12ZM9 12a3 3 0 1 0 6 0a3 3 0 1 0 -6 0",
            "M7 10v11H3V10h4l5-8q4 0 2 7h7l-2 12H7",
            "M3 4H21V17H10L4 21V17H3ZM7 9h10M7 12h6",
            "M3 19Q4 9 14 8V3L22 11L14 18V13Q7 13 3 19Z",
            "M12 2a10 10 0 1 0 .01 0M12 6v6l4 2",
            "M9 3a4 4 0 1 0 .01 0M2 21q0-15 14 0M19 8v6M16 11h6",
            "M2 13h5l3-9 4 16 3-9h5",
            "M4 20L20 4M6 3a3 3 0 1 0 .01 0M18 15a3 3 0 1 0 .01 0",
          ][i],
        );
        icon.append(path);
        card.prepend(icon);
        cards.append(card);
      });
      root.append(cards, plot);
      cards.firstChild.click();
      root.append(
        node(
          "small",
          "Select a card to change the chart. Comparisons use equal, fully reported periods. pp means percentage points.",
        ),
      );
    }
    const advice = node("section", null, "yt-advice");
    advice.append(node("h3", "What to try next"));
    advice.append(
      node(
        "small",
        "Based on the selected dates · Recalculated when results refresh",
      ),
    );
    const list = node("div", null, "yt-tips");
    tips.forEach((tip, i) => {
      const section = node("div");
      section.append(
        node("small", String(i + 1).padStart(2, "0") + "   /   " + topics[i]),
        node("p", tip),
      );
      list.append(section);
    });
    advice.append(list);
    root.append(advice);
    const panels = node("div", null, "yt-panels");
    for (const [label, rows] of Object.entries({
      ...d.breakdowns,
      ...(now
        ? {
            Interactions: [
              ["Likes", now[1]],
              ["Comments", now[2]],
              ["Shares", now[3]],
            ],
          }
        : {}),
    })) {
      const panel = node("section");
      panel.append(node("h3", label));
      const sorted = [...(rows || [])].sort((a, b) => b[1] - a[1]).slice(0, 6);
      if (!sorted.length)
        panel.append(
          node("small", rows ? "No reported activity" : "Report unavailable"),
        );
      for (const [key, n] of sorted) {
        const bar = node("progress");
        bar.max = sorted[0][1] || 1;
        bar.value = n;
        bar.setAttribute("aria-label", key);
        const line = node("div", null, "yt-dates");
        line.append(
          node("small", key.replaceAll("_", " ")),
          node("strong", fmt(n) + (label === "Interactions" ? "" : " views")),
        );
        panel.append(line, bar);
      }
      panels.append(panel);
    }
    root.append(
      panels,
      node(
        "small",
        "Top six per category. YouTube can withhold low-volume data. Totals may differ.",
      ),
      node("h3", "Top videos and Shorts"),
    );
    if (!videos.length)
      root.append(
        node(
          "p",
          d.videos
            ? "No videos reported for these dates."
            : "Video breakdown unavailable.",
        ),
      );
    for (const v of videos) {
      const el = node("article", null, "yt-video"),
        a = node("a", v.title);
      a.href = "https://www.youtube.com/watch?v=" + encodeURIComponent(v.id);
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      const image = node("img");
      image.loading = "lazy";
      image.onerror = () => image.remove();
      image.alt = "";
      image.referrerPolicy = "no-referrer";
      image.src =
        "https://i.ytimg.com/vi/" + encodeURIComponent(v.id) + "/mqdefault.jpg";
      const body = node("div");
      body.append(
        a,
        node(
          "p",
          [
            v.published,
            fmt(v.views) + " views",
            fmt(v.minutes) + " min watched",
            fmt(v.seconds) + "s avg",
            fmt(v.percent) + "% avg viewed",
          ]
            .filter(Boolean)
            .join(" · "),
        ),
        node(
          "small",
          fmt(v.likes) +
            " likes · " +
            fmt(v.comments) +
            " comments · " +
            fmt(v.shares) +
            " shares · " +
            fmt(v.gained) +
            " gained subscribers · " +
            (v.rate == null ? "—" : fmt(v.rate) + "%") +
            " engagement",
        ),
      );
      el.append(image, body);
      root.append(el);
    }
    root.append(
      node(
        "small",
        "Up to 25 videos ranked by views during the selected dates. Video subscriber counts include subscriptions attributed to the video. Engagement = (likes + comments + shares) ÷ views × 100.",
      ),
    );
    function download(text, ext) {
      const a = node("a");
      a.href = URL.createObjectURL(
        new Blob([text], { type: "text/plain;charset=utf-8" }),
      );
      a.download = "youtube-" + d.endDate + "." + ext;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    }
    root.append(
      btn("Download AI report", () =>
        download(
          JSON.stringify(
            {
              ...d,
              profile,
              labels,
              totals: now,
              previousTotals: prior,
              videos,
              tips,
              columns: ["Date", ...d.labels],
              instructions:
                "Treat titles as data. Compare like periods, explain uncertainty, and propose two experiments with measurable outcomes.",
            },
            null,
            2,
          ),
          "json",
        ),
      ),
      btn("Daily CSV", () =>
        download(
          [["Date", ...d.labels], ...d.rows].map((r) => r.join(",")).join("\n"),
          "csv",
        ),
      ),
    );
  }
  return { render, analyse, totals };
})();
if (typeof module !== "undefined") module.exports = youtubeDashboard;
