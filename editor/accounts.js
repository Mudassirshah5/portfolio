// Admin-only directory. Saving a public profile grants no API permissions.
const accountDirectory = (() => {
  const find = (id) => $("ac-" + id);
  let directory,
    selected = "personal",
    editing,
    busy = false;
  const active = () => directory.groups.find((g) => g.id === selected);
  const isClient = () => !["personal", "bazup"].includes(selected);
  function button(text, action, primary = false) {
    const b = element("button", text);
    b.type = "button";
    if (!primary) b.className = "secondary";
    b.onclick = action;
    return b;
  }
  const handleOf = (item) => item.ref.split("/").pop();
  function searchAccounts() {
    const term = find("search").value.trim().toLowerCase(),
      scope = find("scope").value;
    let count = 0;
    for (const card of find("platforms").children) {
      const rows = card.querySelectorAll(".ac-entry");
      const titleMatch = card
        .querySelector("h3")
        .textContent.toLowerCase()
        .includes(term);
      let matched = titleMatch;
      for (const line of rows) {
        line.hidden = !titleMatch && !line.dataset.search.includes(term);
        if (!line.hidden) matched = true;
      }
      card.hidden =
        !matched ||
        (scope === "saved" && !rows.length) ||
        (scope === "empty" && rows.length > 0);
      if (!card.hidden) count++;
    }
    find("empty").hidden = count > 0;
  }
  function resetSearch() {
    find("search").value = find("scope").value = "";
  }
  find("search").oninput = searchAccounts;
  find("scope").onchange = searchAccounts;
  find("browse").onclick = () => navigate("clients");
  function renderClients() {
    if (!directory || current !== "clients" || find("export").disabled) return;
    const clients = directory.groups.slice(2),
      term = find("query").value.trim().toLowerCase();
    const list = clients
      .filter(
        (g) =>
          (!find("filter").value ||
            find("filter").value === (g.stage || "Active")) &&
          [
            g.name,
            ...g.items.flatMap((item) => [
              item.label,
              item.ref,
              directory.providers[item.provider][0],
            ]),
          ]
            .join(" ")
            .toLowerCase()
            .includes(term),
      )
      .sort((a, b) => a.name.localeCompare(b.name));
    find("count").textContent =
      list.length +
      " of " +
      clients.length +
      " clients · " +
      list.reduce((total, g) => total + g.items.length, 0) +
      " saved accounts";
    const grid = find("grid");
    grid.replaceChildren();
    if (!list.length) {
      const empty = element("div", "");
      empty.className = "client-card";
      empty.append(
        element(
          "h3",
          clients.length ? "No clients match" : "Add your first client",
        ),
        element(
          "p",
          clients.length
            ? "Try a different name or status."
            : "Give each client their own account list, private notes and analytics.",
        ),
      );
      empty.append(
        button(
          clients.length ? "Clear filters" : "+ Add client",
          () => {
            if (!clients.length) return form("client");
            find("query").value = find("filter").value = "";
            renderClients();
          },
          true,
        ),
      );
      grid.append(empty);
    }
    for (const g of list) {
      const card = element("section", "");
      card.className = "client-card";
      const head = element("div", "");
      head.className = "client-head";
      const avatar = element(
        "span",
        g.name
          .split(" ")
          .slice(0, 2)
          .map((x) => Array.from(x)[0])
          .join("")
          .toUpperCase(),
      );
      avatar.className = "client-avatar";
      avatar.setAttribute("aria-hidden", "true");
      const stage = element("span", g.stage || "Active");
      stage.className = "client-stage";
      head.append(avatar, element("h3", g.name), stage);
      const platforms = [
        ...new Set(g.items.map((x) => directory.providers[x.provider][0])),
      ];
      card.append(
        head,
        element(
          "p",
          g.items.length +
            " saved · " +
            (platforms.join(", ") || "No accounts yet"),
        ),
      );
      const notes = element("details", "");
      notes.append(
        element("summary", g.notes ? "Private notes" : "Private notes · Empty"),
        element("p", g.notes || "Use Edit client to add notes."),
      );
      const actions = element("div", "");
      actions.className = "ac-tools";
      actions.append(
        button("Accounts", () => navigate("accounts", g.id), true),
        button("Analytics", () => navigate("analytics", g.id)),
        button("Edit client", () => {
          selected = g.id;
          form("rename");
        }),
      );
      card.append(notes, actions);
      grid.append(card);
    }
  }
  find("query").oninput = renderClients;
  find("filter").onchange = renderClients;
  find("export").onclick = () => {
    if (
      !directory ||
      !confirm(
        "Download all profiles, account links and private client notes as a JSON file? Keep it private.",
      )
    )
      return;
    const a = element("a", "");
    a.href = URL.createObjectURL(
      new Blob(
        [JSON.stringify({ version: 1, groups: directory.groups }, null, 2)],
        { type: "application/json" },
      ),
    );
    a.download = "private-account-directory.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  function select(id) {
    resetSearch();
    selected = id;
    find("guide").open = false;
    render();
    if (screen === "analytics") window.profileReports.overview();
  }
  let screen,
    generation = 0;
  function render(accountId) {
    if (screen === "clients") {
      find("profiles").replaceChildren(
        button("Personal", () => navigate("accounts", "personal")),
        button("BazUp Media", () => navigate("accounts", "bazup")),
        button("Clients", () => renderClients(), true),
      );
      find("strip").hidden = true;
      renderClients();
      return;
    }
    const clients = directory.groups.slice(2);
    const owner = active();
    const analytics = screen === "analytics";
    googleView.show(analytics ? owner : null, accountId);
    if (current === screen)
      for (const button of $("sections").querySelectorAll("[data-owner]")) {
        button.setAttribute(
          "aria-pressed",
          String(button.dataset.owner === (isClient() ? "clients" : selected)),
        );
      }
    find("label-owner").textContent =
      owner.name + " · " + owner.items.length + " saved";
    find("toggle").textContent = analytics
      ? "Manage accounts →"
      : "View analytics →";
    find("toggle").onclick = () =>
      navigate(analytics ? "accounts" : "analytics");
    find("links").hidden = !analytics || !owner.items.length;
    find("links").replaceChildren(
      ...owner.items.map((item) => {
        const name = directory.providers[item.provider][0];
        const handle = handleOf(item);
        const label = name + " · " + (item.label || handle);
        if (item.connected)
          return button(label, () => googleView.show(owner, item.id));
        if (item.provider === "search")
          return button(label, () => window.profileReports.search());
        if (item.provider === "analytics") return element("span", label);
        return button(label, () =>
          window.profileReports.focusAccount(name, handle),
        );
      }),
    );
    window.profileReports.activate(owner, directory.groups);
    $("analytics").hidden = current !== "analytics";
    const tabs = directory.groups.slice(0, 2).map((g) => {
      const b = button(g.name, () => select(g.id));
      b.setAttribute("aria-pressed", g.id === selected);
      return b;
    });
    if (clients.length) {
      const b = button("Clients (" + clients.length + ")", () =>
        navigate("clients"),
      );
      b.setAttribute("aria-pressed", isClient());
      tabs.push(b);
    }
    find("profiles").replaceChildren(...tabs);
    find("clients").hidden = !isClient();
    find("select").replaceChildren(
      ...clients.map((g) => new Option(g.name, g.id)),
    );
    find("select").value = selected;
    find("owner").textContent = owner.name;
    find("status").textContent =
      owner.items.length +
      " saved · " +
      owner.items.filter((i) => i.connected).length +
      " linked to Google";
    find("delete").disabled = owner.items.length > 0;
    find("delete").title = owner.items.length
      ? "Remove saved accounts first"
      : "Remove this empty client";
    find("platforms").replaceChildren();
    for (const [key, [title, host]] of Object.entries(directory.providers)) {
      const youtube = key === "youtube";
      const card = element("section");
      card.className = "ac-card";
      const head = element("div");
      head.className = "ac-heading";
      const badge = element(
        "span",
        youtube
          ? "▶"
          : {
              facebook: "f",
              instagram: "IG",
              tiktok: "TT",
              linkedin: "in",
              github: "GH",
              search: "G",
              analytics: "GA",
              x: "X",
            }[key],
      );
      badge.className = "ac-icon ac-" + key;
      badge.setAttribute("aria-hidden", "true");
      head.append(badge, element("h3", title));
      const rows = owner.items.filter((i) => i.provider === key);
      card.append(head);
      if (rows.length) card.classList.add("has-accounts");
      if (!rows.length)
        card.append(
          element(
            "p",
            youtube
              ? "Save a channel first. Google authorization comes next."
              : "No account saved",
          ),
        );
      for (const item of rows) {
        const line = element("div");
        line.className = "ac-entry";
        const ref = element(
          host ? "a" : "span",
          item.ref.replace(/^https:\/\/[^/]+\//, ""),
        );
        if (host) {
          ref.href = item.ref;
          ref.target = "_blank";
          ref.rel = "noopener noreferrer";
        }
        const edit = button("Edit", () => form("save", key, item));
        const remove = button("Remove", () => {
          if (
            confirm(
              "Remove this reference from " +
                owner.name +
                "? The original account stays unchanged.",
            )
          )
            save({ action: "remove", item: item.id });
        });
        for (const b of [edit, remove])
          b.setAttribute(
            "aria-label",
            b.textContent + " " + title + " " + ref.textContent,
          );
        line.dataset.search = [item.label, item.ref].join(" ").toLowerCase();
        const identity = element("div", "");
        identity.className = "ac-identity";
        if (item.label) identity.append(element("strong", item.label));
        identity.append(ref);
        const handle = handleOf(item);
        const matched =
          host && window.profileReports.hasResults(owner.id, title, handle);
        identity.append(
          element(
            "small",
            item.connected
              ? "Google linked · Read only"
              : matched
                ? "Imported results"
                : "Saved link only",
          ),
        );
        line.append(identity);
        if (youtube || key === "search" || key === "analytics") {
          line.append(
            button(
              item.connected ? "Reconnect" : "Connect Google",
              () => googleView.start(owner, item),
              !item.connected,
            ),
          );
          if (item.connected)
            line.append(
              button("Disconnect", () => googleView.remove(owner, item)),
            );
        }
        if (host || key === "search" || (key === "analytics" && item.connected))
          line.append(
            button(host || key === "analytics" ? "Analytics" : "Profile search", () =>
              navigate("analytics", owner.id, item.id),
            ),
          );
        line.append(edit, remove);
        card.append(line);
      }
      const tools = element("div");
      tools.className = "ac-tools";
      const add = button(
        youtube ? "+ Add channel" : "+ Add account",
        () => form("save", key),
        youtube,
      );
      add.setAttribute(
        "aria-label",
        youtube ? "Add channel to " + owner.name : "Add account for " + title,
      );
      tools.append(add);
      if (youtube)
        tools.append(
          button("Setup guide", () => {
            find("guide").open = true;
            find("guide").querySelector("summary").focus();
            find("guide").scrollIntoView({ block: "start" });
          }),
        );
      card.append(tools);
      find("platforms").append(card);
    }
    searchAccounts();
  }
  function form(action, provider, item) {
    const owner = active();
    const field = find("value");
    editing = { action, provider, item: item?.id };
    const profile = action !== "save";
    const info = directory.providers[provider];
    find("extra").hidden = !profile;
    find("alias-wrap").hidden = profile;
    find("alias").value = item?.label || "";
    find("stage").value =
      action === "rename" ? owner.stage || "Active" : "Active";
    find("notes").value = action === "rename" ? owner.notes || "" : "";
    find("title").textContent = profile
      ? action === "rename"
        ? "Edit client"
        : "Add client"
      : (item ? "Edit " : "Add ") + info[0];
    find("context").textContent = profile
      ? "Use a business name or alias. Only you can manage these profiles. This does not invite anyone."
      : "Saving under " +
        owner.name +
        ". Only add accounts you own or have permission to manage.";
    find("label").textContent = profile ? "Client name" : info[2];
    field.maxLength = profile ? 50 : 500;
    field.value = profile
      ? action === "rename"
        ? owner.name
        : ""
      : item?.ref || "";
    field.placeholder = profile
      ? "Example Studio"
      : provider === "youtube"
        ? "@ChannelName"
        : "";
    const suggestion =
      state.data.profile[0]?.[provider === "x" ? "twitter" : provider];
    find("suggest").hidden =
      profile || selected !== "personal" || !suggestion || !!item;
    find("suggest").onclick = () => {
      field.value = suggestion;
      field.focus();
    };
    find("error").textContent = "";
    find("dialog").showModal();
    field.focus();
  }
  async function save(data) {
    if (busy) return;
    busy = true;
    find("form").querySelector("button:not([type])").disabled = true;
    try {
      const group = selected;
      const next = await request("accounts", {
        ...data,
        group: selected,
        revision: directory.revision,
      });
      directory = next;
      if (data.action === "client") selected = next.groups.at(-1).id;
      if (data.action === "removeClient") {
        await window.profileReports.remove(group);
        selected = "personal";
      }
      find("dialog").close();
      if (data.action === "client" || data.action === "rename") {
        find("filter").value = find("query").value = "";
      }
      if (data.action === "save") resetSearch();
      if (current === screen) render();
      statusText(
        data.action === "save"
          ? "Reference saved. No analytics access granted."
          : "Directory updated.",
      );
    } catch (err) {
      if (main.hidden) find("dialog").close();
      if (find("dialog").open) find("error").textContent = err.message;
      else statusText(err.message, true);
    } finally {
      busy = false;
      find("form").querySelector("button:not([type])").disabled = false;
    }
  }
  find("new").onclick = () => form("client");
  find("rename").onclick = () => form("rename");
  find("select").onchange = (e) => select(e.target.value);
  find("delete").onclick = () => {
    if (
      confirm(
        "Delete " +
          active().name +
          " and their private notes and saved analytics in this browser?",
      )
    )
      save({ action: "removeClient" });
  };
  find("dialog").oncancel = (e) => {
    if (busy) e.preventDefault();
  };
  find("cancel").onclick = () => {
    if (!busy) find("dialog").close();
  };
  find("form").onsubmit = (e) => {
    e.preventDefault();
    const field = editing.action === "save" ? "ref" : "name";
    const details =
      editing.action === "save"
        ? { label: find("alias").value }
        : { stage: find("stage").value, notes: find("notes").value };
    save({ ...editing, [field]: find("value").value, ...details });
  };
  async function open(name, owner, accountId) {
    resetSearch();
    find("empty").hidden = true;
    find("grid").replaceChildren();
    find("count").textContent = "";
    find("query").value = find("filter").value = "";
    find("export").disabled = true;
    screen = name;
    const token = ++generation;
    $("analytics").hidden = true;
    find("strip").hidden = find("links").hidden = true;
    find("load").textContent = "Loading profiles…";
    find("new").disabled = true;
    find("clients").hidden = true;
    find("profiles").replaceChildren();
    find("platforms").replaceChildren();
    find("owner").textContent = "";
    find("status").textContent = "Loading accounts…";
    try {
      const result = await request("accounts");
      await window.profileReports.restore(result.groups);
      if (token !== generation || current !== name) return;
      directory = result;
      find("load").textContent = "";
      find("export").disabled = false;
      find("strip").hidden = false;
      if (owner) selected = owner;
      if (owner && owner !== "new" && !active()) {
        find("strip").hidden = true;
        find("load").textContent =
          "That profile is unavailable. Open Clients to refresh the list.";
        return;
      }
      if (!active()) selected = "personal";
      render(accountId);
      find("new").disabled = false;
      if (accountId) {
        const item = active().items.find((x) => x.id === accountId);
        if (item?.connected) return;
        else if (item?.provider === "search") window.profileReports.search();
        else if (item)
          window.profileReports.focusAccount(
            directory.providers[item.provider][0],
            handleOf(item),
          );
        else statusText("Account was removed. Showing profile results.", true);
      }
      if (name === "analytics" && owner && !accountId)
        window.profileReports.overview();
      if (owner === "new") form("client");
    } catch (err) {
      find("load").textContent = err.message;
    }
  }
  return { open };
})();
