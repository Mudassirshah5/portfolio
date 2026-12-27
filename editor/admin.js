const $ = (id) => document.getElementById(id);
let toast;
function statusText(text, error = false) {
  $("message").classList.toggle("error", error);
  clearTimeout(toast);
  $("message").textContent = text;
  toast = setTimeout(() => ($("message").textContent = ""), 7500);
}
let state,
  row,
  dirty = false,
  pending,
  kind = "profile";
const main = document.querySelector("main");
const element = (tag, text) => {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
};
const guard = () => !dirty || confirm("Discard unsaved changes?");
window.onbeforeunload = (e) => {
  if (dirty) {
    e.preventDefault();
    e.returnValue = true;
  }
};
async function request(path, body) {
  const upload = body instanceof FormData;
  const response = await fetch("/manage/" + path, {
    method: body ? "POST" : "GET",
    headers: {
      "X-Portfolio": "editor",
      ...(upload ? {} : { "Content-Type": "application/json" }),
    },
    body: upload ? body : JSON.stringify(body),
  });
  if (response.status === 429)
    throw Error(
      "Please retry in " +
        (response.headers.get("retry-after") || "a few") +
        " seconds.",
    );
  if (response.status === 401) {
    $("sign-in").hidden = false;
    main.hidden = true;
  }
  if (["accounts", "google"].includes(path) && response.status === 400)
    throw Error((await response.json()).message);
  if (!response.ok)
    throw Error(
      {
        503:
          path === "release"
            ? "No verified publication found. Check Pages and try again."
            : "Service unavailable. Please try again later.",
        400: "Check required fields, email, WhatsApp digits and HTTPS URLs.",
        401: "Sign in to continue.",
        409: "Newer edits exist. Copy your unsaved text before reloading.",
        413: "File or collection too large.",
        415: "Unsupported file. Try JPEG, PNG, WebP or a simple PDF.",
        429: "Too many requests. Try later.",
      }[response.status] || "Request failed. Check the connection and retry.",
    );
  return path === "preview" ? response.text() : response.json();
}
async function run(fn) {
  document.body.setAttribute("aria-busy", "true");
  main.inert = true;
  $("login").inert = true;
  try {
    await fn();
  } catch (err) {
    statusText(err.message, true);
  } finally {
    document.body.removeAttribute("aria-busy");
    main.inert = false;
    $("login").inert = false;
  }
}
for (const key of Object.keys(fields)) $("type").add(new Option(key, key));
function show(next) {
  state = next;
  dirty = false;
  pending = null;
  $("sign-in").hidden = true;
  main.hidden = false;
  const data = state.data;
  $("workspace").hidden = !data;
  $("export").disabled = !data;
  if (!data) {
    statusText(
      "No records yet. Load a reviewed migration under Backup and recovery.",
    );
    navigate("settings");
    $("import").closest("details").open = true;
    return;
  }
  dashboardView.populate(data);
  const drafts = Object.values(data)
    .flat()
    .filter((x) => x.pending || x.draft).length;
  $("connection").textContent =
    "Connected · " +
    drafts +
    " drafts · " +
    (data.cv.some((x) => !x.draft) ? "CV ready" : "No public CV") +
    " · Last save " +
    (state.updatedAt ? new Date(state.updatedAt).toLocaleString() : "—");
  $("release").textContent =
    "Approved edits sync automatically when visitors open or return to the site.";
  if (!googleView.resume()) navigate(current);
}
const searchable = new WeakMap();
function list() {
  $("editor").hidden = true;
  dirty = false;
  $("list").replaceChildren();
  $("find").value = "";
  $("empty").textContent = "";
  $("add").textContent = "+ New " + recordName(kind);
  const rows = state.data[kind];
  $("add").hidden = ["profile", "cv"].includes(kind) && rows.length > 0;
  for (const x of [...rows].sort((a, b) => a.order - b.order)) {
    const btn = element(
      "button",
      (x.draft ? "Draft · " : x.pending ? "Edited · " : "") +
        (x.pending?.name || x.pending?.title || x.name || x.title),
    );
    searchable.set(
      btn,
      [btn.textContent, ...Object.values(x), ...Object.values(x.pending || {})]
        .filter((v) => typeof v === "string")
        .join(" ")
        .toLowerCase(),
    );
    btn.onclick = () => {
      if (guard()) {
        edit(x);
        if (innerWidth < 761) $("editor").scrollIntoView();
        document.querySelector("#list .active")?.classList.remove("active");
        btn.className = "active";
      }
    };
    $("list").append(btn);
  }
  if (rows.length) {
    $("list").firstChild.className = "active";
    edit([...rows].sort((a, b) => a.order - b.order)[0]);
  }
}
$("type").onchange = () => {
  if (!guard()) return ($("type").value = kind);
  kind = $("type").value;
  list();
};
$("add").onclick = () => {
  if (guard()) {
    $("list").querySelector(".active")?.classList.remove("active");
    edit({
      id: crypto.randomUUID(),
      order: state.data[kind].length + 1,
      draft: true,
    });
    $("editor").scrollIntoView({ block: "start" });
    $("inputs")
      .querySelector("[name=title],[name=name]")
      ?.focus({ preventScroll: true });
  }
};
function edit(x) {
  row = x;
  dirty = false;
  $("editor").hidden = false;
  $("heading").textContent = state.data[kind].includes(x)
    ? labels[kind]
    : "New " + recordName(kind);
  $("timestamp").textContent =
    (x.pending ? "Draft changes" : x.draft ? "Draft" : "Approved") +
    (x.updatedAt ? " · " + new Date(x.updatedAt).toLocaleString() : "");
  $("unpublish").hidden = x.draft || kind === "profile";
  $("discard").hidden = !x.pending;
  $("inputs").replaceChildren();
  $("remove").hidden = kind === "profile" || !state.data[kind].includes(x);
  const layout = createSteps(kind);
  if (kind === "profile") backgroundEditor(x.pending || x, layout.basics);
  for (const name of [...fields[kind].split(" "), "order"]) {
    if (["background", "focus", "zoom"].includes(name)) continue;
    const label = element(
      "label",
      {
        featured: "Feature on homepage",
        image: "Cover image",
        photo: "Profile photo",
        url: "CV document",
        link: kind === "projects" ? "Project link" : "Link",
        demo: "Live demo",
        evidence: "Evidence (project filename or HTTPS URL)",
        order: "Order (lowest first)",
        gallery: "Additional screenshots (one HTTPS URL per line)",
        hidden:
          "Hide home sections · projects, skills, about, experience, certifications, blogs",
        proof_url: "Proof document",
        verificationLink: "Verification link",
        whatsapp: "WhatsApp number with country code (digits only)",
        title:
          kind === "profile"
            ? "Hero headline (separate rotating titles with ·)"
            : "Title",
        description:
          kind === "profile" ? "Homepage SEO description" : "Description",
      }[name] || name[0].toUpperCase() + name.slice(1),
    );
    let input = document.createElement(
      [
        "content",
        "gallery",
        "problem",
        "objective",
        "role",
        "challenges",
        "lessons",
        "intro",
        "about",
        "description",
        "excerpt",
        "results",
        "process",
      ].includes(name)
        ? "textarea"
        : "input",
    );
    if (name === "order") input.type = "number";
    if (name === "photo") {
      input.pattern = "assets/images/profile[.]jpeg|https://.+";
      input.title = "Use an HTTPS image link.";
    }
    input.name = name;
    input.value = (x.pending || x)[name] ?? "";
    if (name === "content") input.rows = 18;
    if (name === "email") input.type = "email";
    input.required =
      name === fields[kind].split(" ")[0] ||
      name === "order" ||
      ["email", "whatsapp", "url", "content"].includes(name);
    if (input.required) label.append(" *");
    input.maxLength = name === "content" ? 80000 : 6000;
    if (input.required && input.type === "text") input.pattern = ".*\\S.*";
    if (
      [
        "link",
        "demo",
        "url",
        "proof_url",
        "verificationLink",
        "linkedin",
        "github",
        "facebook",
        "instagram",
        "youtube",
        "twitter",
        "image",
      ].includes(name)
    ) {
      input.type = "url";
      input.pattern = "https://.+";
      input.placeholder = "https://…";
      input.title = "Use a full HTTPS link.";
    }
    if (name === "whatsapp") input.pattern = "[0-9]{7,15}";
    if (name === "category") {
      const options = document.createElement("datalist");
      options.id = "categories";
      for (const value of new Set(
        state.data[kind].map((r) => r.category).filter(Boolean),
      ))
        options.append(new Option(value, value));
      input.setAttribute("list", options.id);
      label.append(options);
    }
    if (name === "status" || name === "featured") {
      const select = element("select", "");
      select.name = name;
      const options =
        name === "featured"
          ? [
              ["", "No"],
              ["yes", "Yes"],
            ]
          : [
              ["", "Choose status"],
              ["Completed"],
              ["Ongoing"],
              ["Experimental"],
            ];
      if (!options.some(([key]) => key === input.value))
        options.push([input.value]);
      for (const [key, text] of options)
        select.add(new Option(text || key, key));
      select.value = input.value;
      input = select;
    }
    if (name === "category") input.placeholder = "Choose or type a category";
    if (name === "date") input.placeholder = "e.g. June 2026";
    if (name === "tags") input.placeholder = "Separate tags with commas";
    const title = label.firstChild.textContent;
    input.dataset.caption = title.replace(" *", "");
    label.append(input);
    if (["photo", "image", "proof_url", "url", "gallery"].includes(name)) {
      layout.add(name, assetField(input, label, title));
    } else if (name === "hidden") layout.add(name, visibilityField(input));
    else layout.add(name, label);
  }
}
function backgroundEditor(profile, target) {
  const shortcut = element("button", "Homepage background ↓");
  shortcut.type = "button";
  shortcut.className = "background-jump";
  shortcut.onclick = () => {
    area.scrollIntoView({ block: "start" });
    style.focus({ preventScroll: true });
  };
  target.querySelector("p").append(shortcut);
  const area = element("section", "");
  area.id = "background-editor";
  const input = element("input", "");
  input.type = "hidden";
  input.name = "background";
  const dawn = "assets/images/valley-dawn.webp";
  input.value = profile.background ?? dawn;
  const photo = element("img", "");
  photo.alt = "Background crop";
  const box = element("div", "");
  box.append(photo);
  const controls = element("div", "");
  controls.className = "crop-tools";
  function choice(name, label, values) {
    const select = element("select", "");
    select.name = name;
    for (const value of values)
      select.add(
        new Option(
          name === "zoom"
            ? value + "%"
            : value[0].toUpperCase() + value.slice(1).replace("-", " "),
          value,
        ),
      );
    select.value = profile[name] || values[0];
    const wrap = element("label", label);
    wrap.append(select);
    controls.append(wrap);
    select.onchange = renderCrop;
    return select;
  }
  const focus = choice("focus", "Keep in view", [
    "center",
    "left",
    "right",
    "top",
    "bottom",
    "top-left",
    "top-right",
    "bottom-left",
    "bottom-right",
  ]);
  const zoom = choice("zoom", "Crop zoom", ["100", "125", "150"]);
  const style = element("select", "");
  const styleLabel = element("label", "Background");
  styleLabel.append(style);
  const custom = input.value && input.value !== dawn ? input.value : "";
  const saved = new Set(
    [
      custom,
      ...state.data.profile.flatMap((x) => [
        x.background,
        x.pending?.background,
      ]),
    ].filter((x) => x && x !== dawn),
  );
  const hint = element("small", "");
  function renderCrop() {
    box.className = "scenery focus-" + focus.value + " zoom-" + zoom.value;
    box.hidden = controls.hidden = !input.value;
  }
  function refresh() {
    if (input.value && input.value !== dawn) saved.add(input.value);
    style.replaceChildren(
      new Option("Mountain sunrise · AI image", dawn),
      new Option("Original illustration", ""),
      ...[...saved].map(
        (url, i) => new Option("Uploaded image " + (i + 1), url),
      ),
    );
    style.value = input.value;
    if (input.value)
      photo.src = input.value === dawn ? "/" + dawn : input.value;
    else photo.removeAttribute("src");
    renderCrop();
  }
  style.onchange = () => {
    input.value = style.value;
    dirty = true;
    refresh();
  };
  const label = dropZone("Upload a background", "image", (url) => {
    input.value = url;
    focus.value = "center";
    zoom.value = "100";
    refresh();
  });
  const preview = element("button", "Preview homepage");
  preview.type = "button";
  preview.onclick = () => $("preview").click();
  hint.textContent =
    "A wide image works best. Check both screen sizes before saving.";
  area.append(
    element("h3", "Homepage background"),
    input,
    styleLabel,
    box,
    controls,
    label,
    hint,
    preview,
  );
  target.append(area);
  refresh();
}
$("editor").oninput = () => (dirty = true);
function collect(draft, remove = false) {
  const data = structuredClone(state.data);
  const x = { ...row, ...Object.fromEntries(new FormData($("editor"))), draft };
  delete x.pending;
  x.order = Number(x.order);
  const i = data[kind].findIndex((r) => r.id === row.id);
  const value =
    draft && !row.draft ? { ...row, pending: { ...x, draft: false } } : x;
  if (i >= 0) data[kind].splice(i, 1, ...(remove ? [] : [value]));
  else if (!remove) data[kind].push(value);
  return data;
}
async function savePortfolio(data) {
  statusText("Saving…");
  const next = await request("save", { revision: state.revision, data });
  const selected = row?.id;
  show(next);
  if (current === kind && selected) {
    const i = [...data[kind]]
      .sort((a, b) => a.order - b.order)
      .findIndex((x) => x.id === selected);
    if (i >= 0) $("list").children[i].click();
  }
  statusText("Saved. Drafts stay private. Approved edits sync automatically.");
}
$("editor").onsubmit = (e) => {
  e.preventDefault();
  const draft = e.submitter !== $("publish");

  if (!draft && !confirm("Publish these changes on your website now?")) return;
  run(() => savePortfolio(collect(draft)));
};
$("remove").onclick = () => {
  if (confirm("Delete this record and its drafts?"))
    run(() => savePortfolio(collect(false, true)));
};
$("preview").onclick = () => {
  if (!$("editor").reportValidity()) return;
  run(async () => {
    const page =
      kind === "projects"
        ? "project-" + row.id + ".html"
        : kind === "blogs"
          ? "article-" + row.id + ".html"
          : ["skills", "certifications"].includes(kind)
            ? kind + ".html"
            : ["profile", "achievements"].includes(kind)
              ? "index.html"
              : "cv.html";
    const html = await request("preview", { data: collect(false), page });
    const frame = $("record-preview").querySelector("iframe");
    frame.srcdoc = html
      .replace('<script defer src="site.js"></script>', "")
      .replaceAll('href="assets/', 'href="/assets/')
      .replaceAll('src="assets/', 'src="/assets/')
      .replace('href="style.css"', 'href="/style.css"')
      .replace(
        "<html lang=",
        document.documentElement.classList.contains("dark")
          ? '<html class="dark" lang='
          : "<html lang=",
      )
      .replace("<head>", '<head><base href="/">');
    $("record-preview").showModal();
  });
};
$("close").onclick = () => $("record-preview").close();
$("record-preview").onclose = () => {
  const frame = $("record-preview").querySelector("iframe");
  frame.removeAttribute("srcdoc");
  frame.classList.remove("narrow");
  $("device").textContent = "Phone width";
  $("preview").focus({ preventScroll: true });
};
$("export").onclick = () => {
  const a = element("a", "");
  a.download = "portfolio.backup.json";
  a.href = URL.createObjectURL(new Blob([JSON.stringify(state.data)]));
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
function stage(data) {
  if (!data || !Object.keys(fields).every((k) => Array.isArray(data[k])))
    throw Error("Invalid backup");
  pending = data;
  statusText(
    "Loaded " +
      Object.values(data).flat().length +
      " records. Confirm restore to replace current data.",
  );
}
$("import").onchange = () =>
  run(async () => {
    pending = null;
    stage(JSON.parse(await $("import").files[0].text()));
  });
$("recover").onclick = () =>
  run(async () => {
    pending = null;
    stage((await request("previous")).data);
  });
$("restore").onclick = () => {
  if (!pending) return statusText("Load a backup or previous revision first.");
  if (pending && confirm("Replace all records with this backup?"))
    run(() => savePortfolio(pending));
};
$("login").onsubmit = (e) => {
  e.preventDefault();
  run(async () => {
    await request("login", Object.fromEntries(new FormData(e.target)));
    e.target.reset();
    statusText("");
    if (dirty) {
      main.hidden = false;
      $("sign-in").hidden = true;
    } else show(await request("data"));
  });
};
$("logout").onclick = () => {
  if (guard())
    run(async () => {
      await request("logout", {});
      dirty = false;
      location.reload();
    });
};
$("account").onsubmit = (e) => {
  e.preventDefault();
  if (guard())
    run(async () => {
      await request("password", Object.fromEntries(new FormData(e.target)));
      dirty = false;
      location.reload();
    });
};

let current = "dashboard";
const labels = {
  dashboard: "Dashboard",
  profile: "Profile & website",
  projects: "Projects",
  skills: "Skills",
  certifications: "Certifications",
  achievements: "Achievements",
  experience: "Experience",
  education: "Education",
  internships: "Internships",
  blogs: "Articles",
  cv: "CV",
  library: "Media library",
  messages: "Messages",
  analytics: "Analytics",
  accounts: "Connected accounts",
  clients: "Clients",
  scheduler: "Scheduling · Later",
  settings: "Backup & security",
  preferences: "Preferences",
};
const dashboardView = createDashboard(),
  mailbox = createMailbox();
function navigate(name, owner, accountId) {
  if (!guard()) return ($("jump").value = current);
  if (!state.data) name = "settings";
  dirty = false;
  current = name;
  $("jump").value = name;
  $("pageTitle").textContent = labels[name];
  dashboardView.reveal(name);
  for (const btn of $("sections").querySelectorAll("[data-view]"))
    btn.setAttribute(
      "aria-current",
      btn.dataset.view === name ? "page" : "false",
    );
  for (const id of [
    "settings",
    "preferences",
    "library",
    "analytics",
    "messages",
    "accounts",
    "clients",
    "scheduler",
    "dashboard",
    "workspace",
  ])
    $(id).hidden = id !== (Object.hasOwn(fields, name) ? "workspace" : name);
  if (Object.hasOwn(fields, name)) {
    kind = name;
    $("type").value = name;
    list();
  }
  if (name === "library") library();
  $("ac-switch").hidden = !["analytics", "accounts", "clients"].includes(name);
  if (!$("ac-switch").hidden) accountDirectory.open(name, owner, accountId);
  if (name === "messages") mailbox.load();
  if (name === "dashboard") {
    dashboardView.social();
    mailbox.badge();
  }
  window.scrollTo(0, 0);
}
for (const b of document.querySelectorAll("[data-quick]"))
  b.onclick = () => {
    navigate(b.dataset.quick);
    $("add").click();
  };
$("find").oninput = () => {
  const words = $("find").value.trim().toLowerCase().split(/\s+/);
  for (const b of $("list").children)
    b.hidden = !words.every((w) =>
      (searchable.get(b) || b.textContent.toLowerCase()).includes(w),
    );
  $("empty").textContent = $("list").querySelector("button:not([hidden])")
    ? ""
    : "No matching records.";
};

$("find").onkeydown = (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    $("list").querySelector("button:not([hidden])")?.click();
  }
};
$("discard").onclick = () => {
  if (confirm("Discard this draft and keep the approved version?")) {
    const data = structuredClone(state.data);
    delete data[kind].find((r) => r.id === row.id).pending;
    run(() => savePortfolio(data));
  }
};
$("unpublish").onclick = () => {
  if (
    confirm(
      "Remove this item from the live website? The previous static backup may remain visible offline.",
    )
  ) {
    const data = collect(false);
    data[kind].find((x) => x.id === row.id).draft = true;
    run(() => savePortfolio(data));
  }
};
$("check").onclick = () =>
  run(async () => {
    const response = await fetch(
      "/api/page/index.html?version=" +
        encodeURIComponent(state.publicRevision || state.revision),
      { cache: "no-store" },
    );
    if (!response.ok) throw Error("Unable to verify website sync.");
    if (response.status !== 204) {
      $("release").textContent = "Refresh the editor to get newer changes.";
      return;
    }
    $("release").textContent =
      "Current revision deployed · Checking static copy…";
    try {
      const info = await request("release");
      $("release").textContent =
        "Current revision deployed · " +
        (info.revision === (state.publicRevision || state.revision)
          ? "Static copy up to date"
          : "Static update pending");
    } catch {
      $("release").textContent =
        "Current revision deployed · Could not check static copy";
    }
  });
function library() {
  const assets = new Map();
  for (const [section, records] of Object.entries(state.data))
    for (const record of records)
      for (const x of [record, record.pending].filter(Boolean)) {
        for (const url of [
          x.image,
          x.photo,
          x.background,
          x.url,
          x.proof_url,
          ...(x.gallery || "").split(/\s+/),
        ].filter(Boolean)) {
          if (!assets.has(url)) assets.set(url, new Set());
          assets.get(url).add(labels[section] + " · " + (x.name || x.title));
        }
      }
  const grid = element("div", "");
  grid.className = "media-grid";
  $("library").replaceChildren(
    element(
      "p",
      assets.size +
        " referenced assets. Remove references in their records. Cloudinary originals are retained.",
    ),
    grid,
  );
  for (const [url, refs] of assets) {
    const card = element("div", "");
    card.className = "panel-card";
    const href = url.startsWith("assets/") ? "/" + url : url;
    if (/\.(jpe?g|png|webp)$/i.test(url) || url.includes("/image/upload/")) {
      const img = document.createElement("img");
      img.loading = "lazy";
      img.alt = "Media preview";
      img.src = href.replace(
        "/image/upload/",
        "/image/upload/f_auto,q_auto,w_320,c_limit/",
      );
      card.append(img);
    }
    const a = element("a", "Open file ↗");
    a.href = href;
    a.target = "_blank";
    const copy = element("button", "Copy link");
    copy.onclick = () =>
      run(async () => {
        await navigator.clipboard.writeText(url);
        statusText("Copied");
      });
    card.append(element("p", [...refs].join("\n")), a, copy);
    grid.append(card);
  }
}
run(async () => show(await request("data")));

$("device").onclick = () => {
  const narrow = $("record-preview")
    .querySelector("iframe")
    .classList.toggle("narrow");
  $("device").textContent = narrow ? "Full width" : "Phone width";
};
