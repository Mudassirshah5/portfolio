// Admin navigation and summaries. All profile data stays in the editor.
function createDashboard() {
  const paths = {
    messages: "M2 5h20v14H2z M2 5l10 8L22 5",
    dashboard: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
    profile: "M3 4h18v16H3z M3 9h18 M7 13h4v3H7z M15 13h2 M15 16h2",
    projects: "M2 6V4h7l3 3h10v13H2V6z M2 10h20",
    blogs: "M5 3h14v18H5z M9 8h6 M9 12h6 M9 16h4",
    skills: "M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z",
    certifications:
      "M19 9a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M8 15l-1 7 5-3 5 3-1-7 M9 9l2 2 4-4",
    library: "M3 4h18v16H3z M3 17l6-6 5 5 3-3 4 4 M15 8h.1",
    analytics: "M4 3v17h17 M9 15v-4 M14 15V5 M19 15V8",
    accounts:
      "M10 14a5 5 0 0 1 0-7l3-3a5 5 0 1 1 7 7l-2 2 M14 10a5 5 0 0 1 0 7l-3 3a5 5 0 1 1-7-7l2-2",
    personal: "M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M4 21v-2a8 6 0 0 1 16 0v2",
    bazup: "M3 21V4h12v17 M15 9h6v12 M1 21h22 M7 8h4 M7 12h4 M7 16h4",
    clients:
      "M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M2 20a7 5 0 0 1 14 0 M17 5a4 4 0 0 1 0 7 M18 15q4 1 4 5",
    scheduler: "M3 5h18v16H3z M3 10h18 M7 3v4 M17 3v4",
    settings: "M12 2l8 3v6q0 7-8 11-8-4-8-11V5z M8 12l3 3 5-6",
    preferences: "M3 7h5m4 0h9M3 17h10m4 0h4M8 4h4v6H8z M13 14h4v6h-4z",
    drafts: "M4 16L17 3l4 4L8 20l-5 1z M14 6l4 4 M13 21h8",
    cv: "M5 3h14v18H5z M9 8h6 M9 12h6 M9 16h4",
  };
  function icon(key) {
    const ns = "http://www.w3.org/2000/svg",
      svg = document.createElementNS(ns, "svg"),
      path = document.createElementNS(ns, "path");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.classList.add("dash-icon");
    path.setAttribute("d", paths[key] || paths.cv);
    svg.append(path);
    return svg;
  }
  function action(label, fn, cls = "dash-row") {
    const b = element("button", label);
    b.type = "button";
    b.className = cls;
    b.onclick = fn;
    return b;
  }
  const owners = {
    personal: "Personal",
    bazup: "BazUp Media",
  };
  function go(key) {
    if (owners[key]) navigate("analytics", key);
    else navigate(key);
  }
  function section(title, keys) {
    const group = element("details", ""),
      summary = element("summary", title),
      options = element("optgroup", "");
    group.open = true;
    options.label = title;
    group.append(summary);
    let target = group;
    for (const key of keys) {
      if (key === "skills") {
        target = element("details", "");
        const more = element("summary", "Skills, CV & more");
        more.prepend(icon("cv"));
        target.append(more);
        group.append(target);
      }
      const text = labels[key] || owners[key],
        b = action(text, () => go(key), "nav-item");
      if (owners[key]) b.dataset.owner = key;
      else b.dataset.view = key;
      b.prepend(icon(key));
      if (key === "messages") {
        const count = element("span", "");
        count.className = "unread-count";
        b.append(count);
      }
      target.append(b);
      options.append(new Option(text, key));
    }
    $("sections").append(group);
    $("jump").append(options);
  }
  section("Overview", ["dashboard", "messages"]);
  section("Website", [
    "profile",
    "projects",
    "blogs",
    "library",
    "skills",
    "certifications",
    "achievements",
    "experience",
    "education",
    "internships",
    "cv",
  ]);
  section("Social media", [
    "personal",
    "bazup",
    "clients",
    "analytics",
    "accounts",
    "scheduler",
  ]);
  section("Settings", ["settings", "preferences"]);
  $("jump").onchange = () => go($("jump").value);
  function reveal(name) {
    for (const button of $("sections").querySelectorAll("[data-owner]"))
      button.removeAttribute("aria-pressed");
    const item = $("sections").querySelector('[data-view="' + name + '"]');
    for (
      let parent = item?.closest("details");
      parent;
      parent = parent.parentElement.closest("details")
    )
      parent.open = true;
    if (item && item.offsetWidth) {
      const nav = $("sections"),
        box = item.getBoundingClientRect(),
        bounds = nav.getBoundingClientRect();
      if (box.top < bounds.top || box.bottom > bounds.bottom)
        nav.scrollTop += box.top - bounds.top - 48;
    }
  }
  function theme(value) {
    document.documentElement.classList.toggle("dark", value === "dark");
    $("switch").textContent = value === "dark" ? "Light mode" : "Dark mode";
    $("theme-choice").value = value;
  }
  function rememberTheme(value) {
    theme(value);
    try {
      localStorage.setItem("portfolio.editor.theme", value);
    } catch {
      statusText("Theme changed for this session only.");
    }
  }
  let initial = "light";
  try {
    if (localStorage.getItem("portfolio.editor.theme") === "dark")
      initial = "dark";
  } catch {}
  theme(initial);
  $("theme-choice").onchange = (e) => rememberTheme(e.target.value);
  $("switch").onclick = () =>
    rememberTheme($("theme-choice").value === "dark" ? "light" : "dark");
  $("client-add").onclick = () => navigate("accounts", "new");
  $("manage-links").onclick = () => navigate("accounts");
  $("edit-profile").onclick = () => navigate("profile");
  function populate(data) {
    const rows = Object.entries(data)
      .flatMap(([key, items]) => items.map((item) => ({ key, item })))
      .sort((a, b) =>
        (b.item.updatedAt || "").localeCompare(a.item.updatedAt || ""),
      );
    const drafts = rows.filter(({ item }) => item.pending || item.draft);
    function recent(only) {
      const target = $("recent");
      $("draft-filter").setAttribute("aria-pressed", String(only));
      $("draft-filter").textContent = only ? "All edits" : "Drafts";
      target.replaceChildren();
      const entries = only
        ? drafts
        : rows.filter(({ item }) => item.updatedAt).slice(0, 4);
      if (!entries.length)
        target.textContent = only
          ? "No drafts to review."
          : "Your saved changes will appear here.";
      for (const { key, item } of entries) {
        const edit = item.pending || item;
        const b = action("", () => {
          navigate(key);
          const index = [...data[key]]
            .sort((a, b) => a.order - b.order)
            .indexOf(item);
          $("list").children[index]?.click();
        });
        const title = element("span", edit.name || edit.title || labels[key]);
        const info = element(
          "small",
          labels[key] +
            (item.updatedAt
              ? " · " +
                new Date(item.updatedAt).toLocaleDateString("en-GB", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })
              : ""),
        );
        const tag = element(
          "span",
          item.pending || item.draft ? "Draft" : "Approved",
        );
        tag.className = "dash-tag";
        const copy = element("span", "");
        copy.append(title, info);
        b.append(icon(key), copy, tag);
        target.append(b);
      }
    }
    $("draft-filter").onclick = () =>
      recent($("draft-filter").getAttribute("aria-pressed") !== "true");
    recent(false);
    $("overview").replaceChildren();
    for (const key of ["projects", "blogs", "certifications", "drafts"]) {
      const draft = key === "drafts";
      const b = action(
        "",
        () => {
          if (!draft) return navigate(key);
          recent(true);
          $("draft-filter").focus();
        },
        "count-" + key,
      );
      const total = draft
        ? drafts.length
        : data[key].filter((r) => !r.draft).length;
      b.append(
        icon(key),
        element("b", String(total)),
        element("span", draft ? "Pending drafts" : labels[key]),
      );
      $("overview").append(b);
    }
  }
  let generation = 0;
  async function social() {
    const n = ++generation,
      root = $("social-list");
    root.textContent = "Loading accounts…";
    try {
      const { groups } = await request("accounts");
      await window.profileReports.restore(groups);
      if (n !== generation || current !== "dashboard") return;
      root.replaceChildren();
      const total = groups.reduce((s, g) => s + g.items.length, 0);
      root.append(
        element("p", total + " saved · Open Accounts to manage access"),
      );
      for (const g of groups) {
        const b = action("", () => navigate("analytics", g.id));
        const desc = element("span", ""),
          summary = window.profileReports.summary(g.id);
        desc.append(
          element("strong", g.name),
          element(
            "small",
            g.items.length +
              " saved " +
              (g.items.length === 1 ? "account" : "accounts"),
          ),
        );
        if (summary) {
          desc.append(
            element(
              "small",
              "Imported · " +
                summary.views +
                " views · " +
                summary.rate +
                " engagement",
            ),
            element("small", "Top by engagement count · " + summary.post),
          );
        }
        b.append(
          icon(owners[g.id] ? g.id : "clients"),
          desc,
          element("span", "→"),
        );
        root.append(b);
      }
      const clients = groups.length - 2;
      const b = action("", () => go("clients"));
      b.append(
        icon("clients"),
        element("strong", "Clients (" + clients + ")"),
        element("span", clients ? "→" : "+"),
      );
      root.insertBefore(b, root.children[3] || null);
    } catch (err) {
      if (n === generation)
        root.textContent = "Account summary unavailable. " + err.message;
    }
  }
  return { populate, reveal, social };
}
