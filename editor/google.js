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
    for (const i of accounts)
      picker.add(new Option((i.label ? i.label + " · " : "") + i.ref, i.id));
    if (accounts.some((i) => i.id === id)) picker.value = id;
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
    function sync() {
      const limitedRange =
        accounts.find((i) => i.id === picker.value).provider !== "youtube";
      period.options[4].hidden = limitedRange;
      if (controls.dataset.provider !== String(limitedRange)) {
        period.value = limitedRange ? "28" : "365";
        controls.dataset.provider = String(limitedRange);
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
        if (seq === turn) out.textContent = e.message;
      }
    }
    picker.onchange = read;
    box.append(picker, btn("Refresh results", read), controls, out);
    read();
  }
  return { show, start, resume, remove };
})();

function renderGA4(out, data) {
  out.className = "yt-report";
  out.replaceChildren(
    element("h3", "Website traffic · GA4 " + data.property),
    element(
      "p",
      data.startDate + " – " + data.endDate + " · Latest three days excluded",
    ),
  );
  if (!data.summary) {
    out.append(
      element(
        "p",
        "No data for these dates. For a new installation check Realtime in Google Analytics after accepting analytics cookies.",
      ),
    );
    return;
  }
  const cards = element("div"),
    chart = element("section"),
    panels = element("div");
  cards.className = "yt-cards";
  chart.className = "yt-plot";
  panels.className = "yt-panels";
  out.append(cards, chart, panels);
  ["Users", "Sessions", "Page views", "Engaged sessions"].forEach(
    (label, i) => {
      const button = element("button", "");
      button.type = "button";
      button.append(
        element("small", label),
        element("strong", data.summary[i].toLocaleString()),
      );
      cards.append(button);
      button.onclick = () => {
        for (const b of cards.children)
          b.setAttribute("aria-pressed", String(b === button));
        const max = Math.max(1, ...data.daily.map((r) => r[i + 1]));
        const trend = element("div");
        trend.className = "ga-trend";
        const info = element(
          "output",
          "Select a bar to see its date and total.",
        );
        chart.replaceChildren(
          element("strong", label + " by reported day"),
          trend,
          info,
        );
        for (const row of data.daily) {
          const bar = element("button", "");
          bar.type = "button";
          const text =
            row[0].replace(/^(....)(..)(..)$/, "$1-$2-$3") +
            " · " +
            row[i + 1].toLocaleString() +
            " " +
            label.toLowerCase();
          bar.title = text;
          bar.setAttribute("aria-label", text);
          bar.style.height = Math.max(2, (100 * row[i + 1]) / max) + "%";
          bar.onfocus =
            bar.onmouseenter =
            bar.onclick =
              () => (info.textContent = text);
          trend.append(bar);
        }
        if (trend.lastChild) trend.lastChild.click();
      };
    },
  );
  cards.firstChild.click();
  for (const [title, rows, index] of [
    ["Pages by views", data.pages, 3],
    ["Channels by sessions", data.channels, 2],
    ["Devices by sessions", data.devices, 2],
  ]) {
    const section = element("section");
    section.append(element("strong", title));
    for (const row of rows)
      section.append(
        element("small", row[0] + " · " + row[index].toLocaleString()),
      );
    panels.append(section);
  }
}
