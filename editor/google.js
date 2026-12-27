// OAuth returns to this tab. Keep the verifier here, never a Google access token.
const googleView = (() => {
  const query = new URLSearchParams(location.search);
  let callback =
    query.has("state") && (query.has("code") || query.has("error"));
  if (callback) history.replaceState(null, "", location.pathname);
  const key = "portfolio.google.pending";
  const base64 = (bytes) =>
    btoa(String.fromCharCode(...bytes))
      .replaceAll("+", "-")
      .replaceAll("/", "_")
      .replaceAll("=", "");
  const random = () => base64(crypto.getRandomValues(new Uint8Array(32)));
  const btn = (label, fn) => {
    const b = element("button", label);
    b.type = "button";
    b.onclick = fn;
    return b;
  };
  async function start(owner, item) {
    try {
      const verifier = random(),
        challenge = base64(
          new Uint8Array(
            await crypto.subtle.digest(
              "SHA-256",
              new TextEncoder().encode(verifier),
            ),
          ),
        );
      const context = {
        group: owner.id,
        id: item.id,
        challenge,
        state: random(),
      };
      const { url } = await request("google", { action: "start", ...context });
      sessionStorage.setItem(
        key,
        JSON.stringify({ ...context, verifier, time: Date.now() }),
      );
      location.assign(url);
    } catch (e) {
      $("ac-guide").open = true;
      $("ac-status").textContent = e.message;
      statusText(e.message, true);
    }
  }
  function resume() {
    if (!callback) return false;
    callback = false;
    async function finish() {
      try {
        const data = JSON.parse(sessionStorage.getItem(key));
        sessionStorage.removeItem(key);
        if (
          !data ||
          query.get("state") !== data.state ||
          !Number.isFinite(data.time) ||
          data.time > Date.now() ||
          Date.now() - data.time > 600000 ||
          !query.get("code")
        )
          throw Error("Google sign-in cancelled or expired. Please reconnect.");
        await request("google", {
          ...data,
          action: "finish",
          code: query.get("code"),
        });
        navigate("analytics", data.group, data.id);
      } catch (e) {
        navigate("accounts");
        statusText(e.message, true);
      }
    }
    finish();
    return true;
  }
  async function remove(owner, item) {
    if (
      !confirm(
        "Delete this dashboard connection? You can also revoke access in your Google Account.",
      )
    )
      return;
    try {
      await request("google", {
        action: "disconnect",
        group: owner.id,
        id: item.id,
      });
      navigate("accounts", owner.id);
    } catch (e) {
      statusText(e.message, true);
    }
  }
  function show(owner, id) {
    const box = $("googleResults");
    box.replaceChildren();
    box.hidden = !owner;
    if (!owner) return;
    const accounts = owner.items.filter((i) => i.connected);
    box.append(element("h2", "Connected reports · " + owner.name));
    if (!accounts.length) {
      box.append(
        element(
          "p",
          "Connect YouTube, Google Analytics or Search Console to see your own results here.",
        ),
        btn("Open accounts", () => navigate("accounts", owner.id)),
      );
      return;
    }
    const picker = element("select"),
      out = element("div");
    picker.setAttribute("aria-label", "Google account");
    picker.add(new Option("Overview · All connected reports", "overview"));
    for (const i of accounts)
      picker.add(new Option((i.label ? i.label + " · " : "") + i.ref, i.id));
    if (accounts.some((i) => i.id === id)) picker.value = id;
    else if (accounts.length === 1) picker.value = accounts[0].id;
    const period = element("select"),
      start = element("input"),
      end = element("input"),
      controls = element("div");
    controls.className = "yt-controls";
    period.setAttribute("aria-label", "Report period");
    for (const n of [7, 28, 90, 365])
      period.add(new Option("Last " + n + " days", n));
    period.add(new Option("Channel history", "all"));
    period.add(new Option("Custom dates", "custom"));
    period.value = "365";
    start.type = end.type = "date";
    start.setAttribute("aria-label", "Start date");
    end.setAttribute("aria-label", "End date");
    start.max = end.max = new Date(Date.now() - 259200000)
      .toISOString()
      .slice(0, 10);
    end.value = end.max;
    start.value = new Date(Date.now() - 30 * 86400000)
      .toISOString()
      .slice(0, 10);
    const apply = btn("Apply dates", read);
    controls.append(period, start, end, apply);
    const cutoff = end.max;
    function sync() {
      const provider =
        accounts.find((i) => i.id === picker.value)?.provider || "overview";
      if (controls.dataset.provider !== provider) {
        period.replaceChildren();
        const ga = provider === "analytics";
        if (ga)
          (period.add(new Option("Today", "today")),
            period.add(new Option("Yesterday", "yesterday")));
        for (const n of [7, 28, 90, 365])
          period.add(new Option("Last " + n + " days", n));
        if (provider === "youtube")
          period.add(new Option("Channel history", "all"));
        period.add(new Option("Custom dates", "custom"));
        period.value = provider === "youtube" ? "365" : "28";
        controls.dataset.provider = provider;
        start.max = end.max = ga
          ? new Date().toISOString().slice(0, 10)
          : cutoff;
        end.value = end.max;
      }
      start.hidden = end.hidden = apply.hidden = period.value !== "custom";
    }
    period.onchange = () => {
      sync();
      if (period.value !== "custom") read();
    };
    let turn = 0;
    async function read() {
      sync();
      const range = {
        days: Number(period.value) || period.value,
        start: start.value,
        end: end.value,
      };
      const seq = ++turn;
      out.className = "";
      out.textContent = "Loading Google results…";
      try {
        if (picker.value === "overview") {
          const span = reportOverview.span(range);
          const results = await reportOverview.collect(
            accounts,
            async (item) =>
              request("google", {
                action: "read",
                group: owner.id,
                id: item.id,
                range: span,
              }),
            () => seq === turn && out.isConnected,
          );
          if (seq === turn && out.isConnected)
            reportOverview.draw(out, owner.name, span, results, (id) => {
              picker.value = id;
              read();
            });
          return;
        }
        const data = await request("google", {
          action: "read",
          group: owner.id,
          id: picker.value,
          range,
        });
        if (seq !== turn || !out.isConnected) return;
        if (data.ga4) return renderGA4(out, data);
        if (data.breakdowns)
          return youtubeDashboard.render(out, data, owner.name, btn);
        searchDashboard.render(out, data, owner.name, btn, async (term) => {
          return request("google", {
            action: "read",
            group: owner.id,
            id: picker.value,
            range: { ...range, term },
          });
        });
      } catch (e) {
        if (seq === turn) {
          out.textContent = e.message;
          if (/reconnect/i.test(e.message))
            out.append(
              btn("Connected accounts", () => navigate("accounts", owner.id)),
            );
        }
      }
    }
    picker.onchange = read;
    box.append(picker, btn("Refresh results", read), controls, out);
    read();
  }
  return { show, start, resume, remove };
})();

function renderGA4(out, d) {
  const el = (tag, text = "", cls = "") => {
    const n = element(tag, text);
    n.className = cls;
    return n;
  };
  const fmt = (n) => (n == null ? "—" : n.toLocaleString());
  const rate = (n, b) =>
    n == null || !b ? "—" : ((100 * n) / b).toFixed(1) + "%";
  const date = (s) => s.replace(/^(....)(..)(..)$/, "$1-$2-$3");
  const period =
    d.days === "custom"
      ? d.startDate + " – " + d.endDate
      : typeof d.days === "number"
        ? "Last " + d.days + " days"
        : d.days === "today"
          ? "Today"
          : "Yesterday";
  out.className = "ga-board";
  const head = el("section", "", "ga-head"),
    title = el("div"),
    live = el("div", "", "ga-live");
  title.append(
    el("small", "GOOGLE ANALYTICS  ·  " + d.property),
    el("h3", "Website traffic"),
    el("span", period + " · Recent data is provisional"),
  );
  live.append(
    el("strong", fmt(d.live)),
    el(
      "span",
      d.live == null ? "Realtime unavailable" : "Active users · last 30 min",
    ),
    el(
      "small",
      "Checked " +
        new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
    ),
  );
  head.append(title, live);
  out.replaceChildren(head);
  if (d.limited)
    out.append(
      el("small", "Google may hide some low-volume results for privacy."),
    );
  if (!d.summary) {
    out.append(
      el(
        "p",
        "No processed visits for this period yet. Realtime updates separately. Try a wider period or refresh later.",
      ),
    );
    return;
  }
  const [users, sessions, views, engaged] = d.summary;
  const metrics = el("div", "", "ga-metrics"),
    plot = el("section", "", "ga-box");
  out.append(metrics, plot);
  const labels = ["Users", "Sessions", "Page views", "Engaged sessions"];
  const series = d.daily;
  function graph(i) {
    for (const [j, m] of Array.from(metrics.children).entries())
      m.setAttribute("aria-pressed", String(i === j));
    plot.replaceChildren(el("h4", labels[i] + " by reported day"));
    if (!series.length) {
      plot.append(el("small", "Daily figures unavailable"));
      return;
    }
    const vals = series.map((r) => r[i + 1]),
      peak = Math.max(...vals),
      max = Math.max(1, Math.ceil(peak / 4) * 4);
    const bar = el("div", "", "ga-read"),
      info = el("output"),
      jump = el("button", "Peak day");
    jump.type = "button";
    bar.append(info, jump);
    const canvas = el("div", "", "ga-canvas"),
      axis = el("div", "", "ga-axis"),
      line = el("div", "", "ga-line");
    for (let n = 4; n >= 0; n--) axis.append(el("small", fmt((n * max) / 4)));
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 800 200");
    svg.setAttribute("preserveAspectRatio", "none");
    const x = (j) =>
      series.length === 1 ? 400 : (800 * j) / (series.length - 1);
    const points = vals
      .map((v, j) => x(j) + "," + (200 - (200 * v) / max))
      .join(" ");
    svg.innerHTML =
      '<defs><linearGradient id="gaFade" x2="0%" y2="100%"><stop stop-color="#19b99c" stop-opacity=".38"/><stop offset="100%" stop-color="#19b99c" stop-opacity=".02"/></linearGradient></defs><polygon fill="url(#gaFade)" points="0,200 ' +
      points +
      ' 800,200"/><polyline fill="none" stroke="var(--teal)" stroke-width="3" vector-effect="non-scaling-stroke" points="' +
      points +
      '"/>';
    const marker = el("span", "", "ga-point");
    line.append(svg, marker);
    canvas.append(axis, line);
    const slider = el("input");
    slider.type = "range";
    slider.min = 0;
    slider.max = series.length - 1;
    slider.setAttribute("aria-label", "Explore " + labels[i]);
    function select(j) {
      slider.value = j;
      marker.style.left = x(j) / 8 + "%";
      marker.style.bottom = (vals[j] / max) * 100 + "%";
      info.textContent =
        date(series[j][0]) +
        " · " +
        fmt(vals[j]) +
        " " +
        labels[i].toLowerCase();
      slider.setAttribute("aria-valuetext", info.textContent);
    }
    line.onpointermove = line.onpointerdown = (e) => {
      const r = line.getBoundingClientRect();
      select(
        Math.round(
          Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) *
            (series.length - 1),
        ),
      );
    };
    slider.oninput = () => select(+slider.value);
    jump.onclick = () => select(vals.indexOf(peak));
    const foot = el("div", "", "ga-read");
    foot.append(
      el("small", date(series[0][0])),
      el("small", date(series.at(-1)[0])),
    );
    plot.append(bar, canvas, foot);
    if (series.length > 1)
      plot.append(
        slider,
        el(
          "small",
          "Hover, tap or use the slider. Only reported dates are plotted, evenly spaced.",
        ),
      );
    select(series.length - 1);
  }
  labels.forEach((label, i) => {
    const b = el("button");
    b.type = "button";
    b.append(el("span", label), el("strong", fmt(d.summary[i])));
    b.onclick = () => graph(i);
    metrics.append(b);
  });
  graph(0);
  const goals = el("section", "", "ga-box"),
    tiles = el("div", "", "ga-goals");
  goals.append(
    el("h4", "Visitor actions"),
    el("strong", rate(d.contacts, users) + " contact conversion"),
    el(
      "p",
      fmt(d.contacts) +
        " of " +
        fmt(users) +
        " users clicked WhatsApp or email, or sent an inquiry. Each user counts once.",
    ),
    tiles,
  );
  const names = {
    contact_click: "Contact links",
    whatsapp_click: "WhatsApp clicks",
    email_click: "Email clicks",
    inquiry_sent: "Inquiries saved",
    cv_download: "CV download clicks",
    cv_print: "Print / PDF clicks",
  };
  const count = (k) => d.actions?.find((r) => r[0] === k)?.[1] ?? 0;
  if (d.actions)
    for (const [k, name] of Object.entries(names)) {
      const tile = el("div");
      tile.append(el("strong", fmt(count(k))), el("span", name));
      const unique = d.actions.find((r) => r[0] === k)?.[2] ?? 0;
      tile.append(el("small", rate(unique, users) + " of users"));
      tiles.append(tile);
    }
  goals.append(
    el(
      "small",
      d.actions
        ? "Recorded events since tracking began. Clicks cannot confirm file saves or external messages."
        : "Action reports unavailable. Try refreshing later.",
    ),
  );
  out.append(goals);
  const [countries, cities, browsers, sources, projects] = d.extra || [];
  const advice = el("section", "", "ga-box ga-tips");
  advice.append(el("h4", "What to try next"));
  const tip = (t) => advice.append(el("p", t));
  if (users < 20)
    tip(
      "Only " +
        fmt(users) +
        " users reported. Collect more visits before judging conversion changes.",
    );
  else if (d.contacts === 0)
    tip(
      "No contact actions reported. Check tracking, then test a clearer contact link on the busiest page. Compare contact conversion over equal periods.",
    );
  else if (d.contacts)
    tip(
      "Contact conversion is " +
        rate(d.contacts, users) +
        ". Test a shorter inquiry form and compare saved inquiries per user next period.",
    );
  if (sessions)
    tip(
      rate(engaged, sessions) +
        " of sessions were engaged. " +
        (engaged / sessions < 0.5
          ? "Try moving a relevant project example closer to the top of your landing page."
          : "Test a link from your most visited content to a related case study."),
    );
  if (projects?.length)
    tip(
      "“" +
        projects[0][0] +
        "” led projects with " +
        fmt(projects[0][1]) +
        " views. Share a short walkthrough and compare project views next period.",
    );
  if (sources?.length)
    tip(
      sources[0][0] +
        " led with " +
        fmt(sources[0][1]) +
        " sessions. Compare social referrals before and after sharing a project on one channel.",
    );
  out.append(advice);
  const grid = el("div", "", "ga-grid");
  out.append(grid);
  for (const [name, rows, unit] of [
    ["Top projects", projects, "views"],
    ["Top pages", d.pages, "views"],
    ["Traffic channels", d.channels],
    ["Sources and mediums", sources],
    ["Social referrals", d.social],
    ["Countries", countries],
    ["Cities", cities],
    ["Devices", d.devices],
    ["Browsers", browsers],
  ]) {
    const box = el("section", "", "ga-box");
    box.append(
      el("h4", name),
      el("small", "Top 10 by " + (unit || "sessions")),
    );
    if (!rows?.length)
      box.append(el("p", rows ? "No reported results" : "Report unavailable"));
    for (const [key, value] of rows || []) {
      const row = el("div", "", "ga-read"),
        meter = el("progress");
      meter.max = Math.max(1, rows[0][1]);
      meter.value = value;
      meter.setAttribute("aria-label", key);
      row.append(el("span", key), el("strong", fmt(value)));
      box.append(row, meter);
    }
    grid.append(box);
  }
}
