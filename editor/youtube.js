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
  function buckets(d, mode, aggregate = totals) {
    const activity = aggregate === totals ? 1 : 2;
    const day = 86400000,
      start = Date.parse(d.startDate);
    const lookup = (rows) => new Map(rows.map((r) => [r[0], r]));
    const current = lookup(d.rows),
      prior = lookup(d.previous);
    const date = (base, i) =>
      new Date(base + i * day).toISOString().slice(0, 10);
    const result = [];
    for (let i = 0; i < d.length; i++) {
      const at = date(start, i),
        row = current.get(at);
      if (mode === "Active days" && !(row?.[activity] > 0)) continue;
      const key =
        mode === "Monthly"
          ? at.slice(0, 7)
          : mode === "Weekly"
            ? Math.floor(i / 7)
            : i;
      const before = d.previousStart
        ? date(Date.parse(d.previousStart), i)
        : null;
      if (result.at(-1)?.key !== key)
        result.push({ key, from: at, before, rows: [], previous: [], days: 0 });
      const b = result.at(-1);
      b.to = at;
      b.days++;
      if (row) b.rows.push(row);
      if (prior.has(before)) b.previous.push(prior.get(before));
    }
    return result.map((b) => ({
      ...b,
      values: aggregate(b.rows),
      comparison: b.previous.length === b.days ? aggregate(b.previous) : null,
    }));
  }
  function graph(root, d, index, label, aggregate = totals) {
    const search = aggregate !== totals,
      percent = search ? index === 2 : index >= 6,
      lower = search && index === 3;
    const noun = search ? "impressions" : "views";
    root.replaceChildren();
    const active = d.rows.filter((r) => r[search ? 2 : 1] > 0).length;
    const select = node("select"),
      head = node("div", null, "trend-header"),
      title = node("h3"),
      body = node("div", null, "trend-body");
    select.setAttribute("aria-label", "Chart grouping");
    const modes = ["Active days", "Daily", "Weekly", "Monthly"];
    modes.forEach((m) => select.add(new Option(m, m)));
    select.options[0].disabled = !active;
    select.value =
      root.dataset.mode ||
      (active && active <= 31 && active < d.length / 2
        ? "Active days"
        : d.length > 120
          ? "Monthly"
          : d.length > 31
            ? "Weekly"
            : "Daily");
    head.append(title, select);
    root.append(head, body);
    const short = (s, year = false) =>
      new Date(s).toLocaleDateString("en-GB", {
        timeZone: "UTC",
        month: "short",
        day: "numeric",
        ...(year ? { year: "numeric" } : {}),
      });
    const value = (v) => (v == null ? "—" : fmt(v) + (percent ? "%" : ""));
    const svgEl = (name, attrs) => {
      const e = document.createElementNS("http://www.w3.org/2000/svg", name);
      for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
      return e;
    };
    function draw() {
      const mode = select.value,
        focus = mode === "Active days",
        points = buckets(d, mode, aggregate);
      title.textContent = label + " · " + mode;
      const peak = points.reduce(
        (best, b, i) =>
          (
            lower
              ? (b.values?.[index] ?? Infinity) <
                (points[best]?.values?.[index] ?? Infinity)
              : (b.values?.[index] ?? -1) >
                (points[best]?.values?.[index] ?? -1)
          )
            ? i
            : best,
        0,
      );
      const hasPrior = points.some((b) => b.comparison?.[index] != null);
      const desc = node(
        "small",
        active +
          (active === 1
            ? " day with " + noun + " out of "
            : " days with " + noun + " out of ") +
          d.length +
          (focus
            ? " · Only dates with " + noun + " are shown, equally spaced."
            : mode === "Weekly"
              ? " · Seven-day groups from the start date."
              : "") +
          (search
            ? ""
            : index >= 6
              ? " Rates use total views in each group."
              : ""),
      );
      body.replaceChildren(desc);
      if (!points.some((b) => b.values?.[index] != null)) {
        body.append(
          node(
            "p",
            search
              ? "No data for this metric."
              : "No rate available without views. Try Channel history or choose another period.",
          ),
        );
        return;
      }
      let position = peak;
      const nav = node("div", null, "trend-nav"),
        output = node("div", null, "trend-reading"),
        chart = node("div", null, "trend-chart");
      const button = (text, tooltip, fn) => {
        const el = node("button", text);
        el.type = "button";
        el.setAttribute("aria-label", tooltip);
        el.onclick = fn;
        return el;
      };
      const back = button("‹", "Previous point", () => inspect(position - 1)),
        forward = button("›", "Next point", () => inspect(position + 1)),
        jump = button(
          lower ? "Best" : "Peak",
          lower ? "Best position" : "Jump to highest value",
          () => inspect(peak),
        );
      nav.append(output, back, forward, jump);
      body.append(nav, chart);
      const scale = Math.max(
        1,
        ...points.flatMap((b) => [
          b.values?.[index] || 0,
          b.comparison?.[index] || 0,
        ]),
      );
      const unit =
        10 **
        Math.max(
          percent || lower ? -2 : 0,
          Math.floor(Math.log10(scale / 4)) - 1,
        );
      const max = 4 * unit * Math.ceil(scale / (4 * unit));
      const legend = node("small", null, "trend-key");
      legend.append(node("span", "Selected period"));
      if (hasPrior)
        legend.append(node("span", "Previous period · aligned by day"));
      body.append(
        legend,
        node(
          "small",
          "Tap or hover to inspect · Use ← and → for precise dates. Gaps indicate unavailable values.",
        ),
      );
      const info = node("div", null, "trend-detail");
      body.append(info);
      const w = 800,
        left = 4,
        span = w - 8,
        step = span / points.length,
        x = (i) => left + step * (i + 0.5),
        y = (v) => 196 - (180 * v) / max;
      const svg = svgEl("svg", {
        viewBox: "0 0 800 208",
        preserveAspectRatio: "none",
        "aria-hidden": "true",
      });
      chart.append(svg);
      chart.tabIndex = 0;
      chart.setAttribute("role", "slider");
      chart.setAttribute("aria-label", label + " trend");
      chart.setAttribute("aria-valuemin", "1");
      chart.setAttribute("aria-valuemax", String(points.length));
      const axis = node("div", null, "trend-axis");
      chart.append(axis);
      for (let i = 4; i >= 0; i--) {
        const v = (max * i) / 4;
        svg.append(
          svgEl("line", {
            x1: 0,
            x2: w,
            y1: y(v),
            y2: y(v),
            stroke: "var(--rule)",
            "stroke-dasharray": i ? "4 5" : "none",
          }),
        );
        axis.append(
          node(
            "span",
            Intl.NumberFormat("en", {
              notation: "compact",
              maximumFractionDigits: 2,
            }).format(v) + (percent ? "%" : ""),
          ),
        );
      }
      const labels = node("div", null, "trend-labels");
      const ticks = Math.min(points.length, root.clientWidth < 500 ? 3 : 5);
      for (let i = 0; i < ticks; i++) {
        const b =
          points[
            Math.round((i * (points.length - 1)) / Math.max(1, ticks - 1))
          ];
        labels.append(node("span", mode === "Monthly" ? b.key : short(b.from)));
      }
      chart.append(labels);
      const cursor = svgEl("line", {
        y1: 4,
        y2: 196,
        stroke: "var(--muted)",
        "stroke-dasharray": "3 4",
      });
      svg.append(cursor);
      const bars = points.length <= 36 || focus;
      const width = Math.min(68, step * 0.66);
      for (const field of ["comparison", "values"]) {
        if (field === "comparison" && !hasPrior) continue;
        const prior = field === "comparison",
          color = prior ? "#be812a" : "var(--teal)";
        let path = "",
          last = -2;
        points.forEach((b, i) => {
          const v = b[field]?.[index];
          if (v == null) return;
          if (bars) {
            const bw = hasPrior ? width * 0.46 : width;
            svg.append(
              svgEl("rect", {
                x:
                  x(i) +
                  (hasPrior ? (prior ? width * 0.04 : -width / 2) : -bw / 2),
                width: bw,
                y: Math.min(194, y(v)),
                height: Math.max(2, 196 - y(v)),
                rx: Math.min(6, bw * 0.15),
                fill: color,
                opacity: prior ? 0.8 : 1,
              }),
            );
          } else {
            path += (last + 1 === i ? "L" : "M") + x(i) + " " + y(v) + " ";
            if (last + 1 !== i)
              svg.append(
                svgEl("circle", { cx: x(i), cy: y(v), r: 3, fill: color }),
              );
            last = i;
          }
        });
        if (path)
          svg.append(
            svgEl("path", {
              d: path,
              fill: "none",
              stroke: color,
              "stroke-width": 3,
              "stroke-dasharray": prior ? "5 4" : "none",
            }),
          );
      }
      const dot = svgEl("circle", {
        r: 6,
        fill: "var(--teal)",
        stroke: "var(--card)",
        "stroke-width": 3,
      });
      svg.append(dot);
      function inspect(i) {
        position = Math.min(points.length - 1, Math.max(0, i));
        const b = points[position],
          v = b.values?.[index];
        const period =
          short(b.from, true) +
          (b.to !== b.from ? " – " + short(b.to, true) : "");
        output.replaceChildren(node("strong", value(v)), node("span", period));
        info.textContent =
          (search && b.values
            ? fmt(b.values[0]) +
              " clicks · " +
              fmt(b.values[1]) +
              " impressions"
            : b.values
              ? fmt(b.values[0]) +
                " views · " +
                fmt(b.values[1] + b.values[2] + b.values[3]) +
                " interactions"
              : "No data") +
          (b.rows.length < b.days ? " · Partial coverage" : "") +
          (hasPrior
            ? " · Prior " +
              short(b.before, true) +
              " (" +
              b.days +
              "d) · " +
              value(b.comparison?.[index])
            : "");
        back.disabled = !position;
        forward.disabled = position === points.length - 1;
        chart.setAttribute("aria-valuenow", String(position + 1));
        chart.setAttribute("aria-valuetext", period + " " + value(v));
        cursor.setAttribute("x1", x(position));
        cursor.setAttribute("x2", x(position));
        dot.setAttribute(
          "cx",
          x(position) - (bars && hasPrior ? width * 0.27 : 0),
        );
        dot.setAttribute("cy", v == null ? -30 : y(v));
      }
      chart.onkeydown = (e) => {
        const next = {
          ArrowRight: position + 1,
          ArrowLeft: position - 1,
          ArrowUp: position + 1,
          ArrowDown: position - 1,
          Home: 0,
          End: points.length - 1,
        }[e.key];
        if (next != null) {
          e.preventDefault();
          inspect(next);
        }
      };
      svg.onpointermove = svg.onpointerdown = (e) => {
        const r = svg.getBoundingClientRect();
        inspect(
          Math.floor((((e.clientX - r.left) * w) / r.width - left) / step),
        );
      };
      inspect(peak);
    }
    select.onchange = () => {
      root.dataset.mode = select.value;
      draw();
    };
    draw();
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
  return { render, analyse, totals, buckets, graph };
})();
if (typeof module !== "undefined") module.exports = youtubeDashboard;
