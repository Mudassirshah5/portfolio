const $ = (id) => document.getElementById(id);
const statusText = (text) => ($("message").textContent = text);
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
  if (response.status === 401) {
    $("login").hidden = false;
    main.hidden = true;
  }
  if (!response.ok)
    throw Error(
      {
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
  main.inert = true;
  try {
    await fn();
  } catch (err) {
    statusText(err.message);
  } finally {
    main.inert = false;
  }
}
for (const key of Object.keys(fields)) $("type").add(new Option(key, key));
function show(next) {
  state = next;
  dirty = false;
  pending = null;
  $("login").hidden = true;
  main.hidden = false;
  const data = state.data;
  $("workspace").hidden = !data;
  if (!data) {
    statusText(
      "No records yet. Load a reviewed migration under Backup and recovery.",
    );
    $("import").closest("details").open = true;
    return;
  }
  $("overview").textContent =
    "Connected · Last save " +
    (state.updatedAt || "—") +
    " · " +
    ["projects", "blogs", "skills", "certifications", "cv"]
      .map((k) => data[k].filter((x) => !x.draft).length + " " + k)
      .join(" · ");
  $("recent").textContent =
    "Recently updated · " +
    Object.values(data)
      .flat()
      .filter((x) => x.updatedAt)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, 3)
      .map((x) => x.title || x.name)
      .join(" / ");
  list();
}
function list() {
  $("editor").hidden = true;
  dirty = false;
  $("list").replaceChildren();
  const rows = state.data[kind];
  $("add").hidden = ["profile", "cv"].includes(kind) && rows.length > 0;
  for (const x of [...rows].sort((a, b) => a.order - b.order)) {
    const btn = element(
      "button",
      (x.draft ? "Draft · " : "") + (x.title || x.name),
    );
    btn.onclick = () => {
      if (guard()) {
        edit(x);
        document.querySelector(".active")?.classList.remove("active");
        btn.className = "active";
      }
    };
    $("list").append(btn);
  }
  if (rows.length) edit(rows.slice().sort((a, b) => a.order - b.order)[0]);
}
$("type").onchange = () => {
  if (!guard()) return ($("type").value = kind);
  kind = $("type").value;
  list();
};
$("add").onclick = () => {
  if (guard())
    edit({
      id: crypto.randomUUID(),
      order: state.data[kind].length + 1,
      draft: true,
    });
};
function edit(x) {
  row = x;
  dirty = false;
  $("editor").hidden = false;
  $("heading").textContent = kind;
  $("inputs").replaceChildren();
  $("draft").hidden = kind === "profile";
  $("draft").textContent = x.draft ? "Save draft" : "Unpublish and save draft";
  $("remove").hidden = kind === "profile" || !state.data[kind].includes(x);
  for (const name of [...fields[kind].split(" "), "order"]) {
    const label = element(
      "label",
      {
        hidden: "Hide home sections (comma-separated keys)",
        featured: "Featured (yes or blank)",
        evidence: "Evidence (project filename or HTTPS URL)",
        order: "Order (lowest first)",
      }[name] || name,
    );
    const input = document.createElement(
      [
        "content",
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
    input.name = name;
    input.value = x[name] ?? "";
    input.required =
      name === fields[kind].split(" ")[0] ||
      name === "order" ||
      ["email", "whatsapp", "url", "content"].includes(name);
    label.append(input);
    $("inputs").append(label);
    if (["photo", "image", "proof_url", "url"].includes(name))
      media(input, name === "photo" || name === "image");
  }
}
function media(input, isImage) {
  const picker = element("select", "");
  picker.add(new Option("Reuse a saved asset", ""));
  const values = Object.values(state.data)
    .flat()
    .flatMap((r) => (isImage ? [r.image, r.photo] : [r.url, r.proof_url]));
  for (const url of new Set(values.filter(Boolean)))
    picker.add(new Option(url.split("/").pop(), url));
  const file = document.createElement("input");
  file.type = "file";
  file.accept = isImage ? "image/jpeg,image/png,image/webp" : "application/pdf";
  const preview = element("div", "");
  function update() {
    preview.replaceChildren();
    if (
      !input.value.startsWith("https://") &&
      !input.value.startsWith("assets/images/")
    )
      return;
    const el = element(isImage ? "img" : "a", "Open document");
    if (isImage) {
      el.src = input.value.startsWith("assets/")
        ? "/" + input.value
        : input.value;
      el.alt = "Selected image";
    } else {
      el.href = input.value;
      el.target = "_blank";
    }
    preview.append(el);
  }
  picker.onchange = () => {
    if (picker.value) {
      input.value = picker.value;
      dirty = true;
      update();
    }
  };
  input.onchange = update;
  file.onchange = () =>
    run(async () => {
      if (!file.files.length) return;
      const f = file.files[0],
        form = new FormData();
      if (f.size > 5000000) throw Error("Maximum 5 MB");
      form.append("file", f);
      statusText("Uploading " + f.size + " bytes…");
      const result = await request(
        "upload/" + (isImage ? "image" : "document"),
        form,
      );
      input.value = result.url;
      dirty = true;
      update();
      statusText("Uploaded " + result.size + " bytes. Save to attach.");
    });
  for (const [text, control] of [
    ["Reuse media", picker],
    ["Upload", file],
  ]) {
    const l = element("label", text);
    l.append(control);
    $("inputs").append(l);
  }
  $("inputs").append(preview);
  update();
}
$("editor").oninput = () => (dirty = true);
function collect(draft, remove = false) {
  const data = structuredClone(state.data);
  const x = { ...row, ...Object.fromEntries(new FormData($("editor"))), draft };
  x.order = Number(x.order);
  data[kind] = data[kind].filter((r) => r.id !== row.id);
  if (!remove) data[kind].push(x);
  return data;
}
async function save(data) {
  statusText("Saving…");
  const next = await request("save", { revision: state.revision, data });
  show(next);
  statusText("Saved to Firestore. Static pages update separately.");
}
$("editor").onsubmit = (e) => {
  e.preventDefault();
  const draft = e.submitter === $("draft");
  if (draft && !row.draft && !confirm("Remove from the next public release?"))
    return;
  run(() => save(collect(draft)));
};
$("remove").onclick = () => {
  if (confirm("Delete this record?")) run(() => save(collect(false, true)));
};
$("preview").onclick = () =>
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
    document.querySelector("iframe").srcdoc = html.replace(
      "<head>",
      '<head><base href="/">',
    );
    document.querySelector("dialog").showModal();
  });
$("close").onclick = () => document.querySelector("dialog").close();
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
  if (pending && confirm("Replace all records with this backup?"))
    run(() => save(pending));
};
$("login").onsubmit = (e) => {
  e.preventDefault();
  run(async () => {
    await request("login", Object.fromEntries(new FormData(e.target)));
    e.target.reset();
    statusText("Signed in");
    if (dirty) {
      main.hidden = false;
      $("login").hidden = true;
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
run(async () => show(await request("data")));
$("activity").onclick = () =>
  run(async () => {
    const counts = new Map();
    for (const [date, events] of await request("activity")) {
      if (date < $("from").value || date > ($("until").value || "9999"))
        continue;
      for (const [event, total] of events)
        counts.set(event, (counts.get(event) || 0) + total);
    }
    $("counts").textContent =
      [...counts]
        .sort((a, b) => b[1] - a[1])
        .map(([event, total]) => event + " · " + total)
        .join("\n") || "No activity recorded for this period.";
  });
