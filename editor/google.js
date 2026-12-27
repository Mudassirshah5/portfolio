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
    box.append(element("h2", "Google analytics · " + owner.name));
    if (!accounts.length) {
      box.append(
        element(
          "p",
          "Connect YouTube or Search Console to see your own results here.",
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
    let turn = 0;
    async function read() {
      const seq = ++turn;
      out.textContent = "Loading Google results…";
      try {
        const data = await request("google", {
          action: "read",
          group: owner.id,
          id: picker.value,
        });
        if (seq !== turn || !out.isConnected) return;
        const { title, startDate, endDate, labels, rows } = data;
        out.replaceChildren(
          element("h3", title),
          element(
            "p",
            startDate +
              " – " +
              endDate +
              " · Google may delay the latest data.",
          ),
        );
        if (!rows.length) {
          out.append(element("p", "Google returned no data for these dates."));
          return;
        }
        const totals = labels.map((_, i) =>
          rows.reduce((n, r) => n + r[i + 1], 0),
        );
        const metric = element("select"),
          graph = element("div");
        metric.setAttribute("aria-label", "Daily metric");
        labels.forEach((l, i) =>
          metric.add(new Option(l + " · " + totals[i].toLocaleString(), i)),
        );
        function plot() {
          const i = +metric.value + 1;
          const max = Math.max(1, ...rows.map((r) => r[i]));
          graph.replaceChildren();
          for (const r of rows) {
            const bar = element("progress");
            bar.max = max;
            bar.value = r[i];
            bar.setAttribute("aria-label", r[0] + " " + labels[i - 1]);
            graph.append(
              element("small", r[0]),
              bar,
              element("small", r[i].toLocaleString()),
            );
          }
        }
        graph.className = "daily-google";
        metric.onchange = plot;
        plot();
        out.append(
          metric,
          graph,
          btn("Download Google report", () => {
            const a = element("a");
            a.href = URL.createObjectURL(
              new Blob(
                [
                  JSON.stringify(
                    {
                      profile: owner.name,
                      ...data,
                      totals,
                      columns: ["Date", ...labels],
                    },
                    null,
                    2,
                  ),
                ],
                { type: "application/json" },
              ),
            );
            a.download = "analytics-" + endDate + ".json";
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 2000);
          }),
        );
      } catch (e) {
        if (seq === turn) out.textContent = e.message;
      }
    }
    picker.onchange = read;
    box.append(picker, btn("Refresh results", read), out);
    read();
  }
  return { show, start, resume, remove };
})();
