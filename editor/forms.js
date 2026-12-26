function recordName(key) {
  return {
    profile: "profile",
    projects: "project",
    skills: "skill",
    certifications: "certification",
    blogs: "article",
    experience: "experience",
    internships: "internship",
    education: "education entry",
    achievements: "achievement",
    cv: "CV",
  }[key];
}
function createSteps(key) {
  const schema = {
    profile: [
      "name title intro photo email whatsapp",
      ["About you", "about location availability languages interests"],
      ["Social links", "linkedin github facebook instagram youtube twitter"],
      ["Homepage settings", "description announcement footer hidden"],
    ],
    projects: [
      "title category description image link",
      ["Project overview", "subtitle date status role tools tags"],
      ["Case study", "problem objective process results challenges lessons"],
      ["More files and links", "gallery demo proof_url"],
    ],
    blogs: [
      "title category image content",
      ["Article details", "date excerpt"],
    ],
    cv: ["title url"],
    skills: [
      "name category description",
      ["Experience and evidence", "proficiency evidence"],
    ],
    certifications: [
      "title issuer date image",
      ["Credential details", "credential skills verificationLink description"],
    ],
    achievements: ["title date description", ["Related link", "link"]],
  };
  const [names, ...groups] = schema[key] || [
    "title organization date description",
  ];
  const basics = element("div", ""),
    details = element("div", ""),
    review = element("div", "");
  const pages = [basics, details, review],
    buttons = [...$("form-steps").children];
  for (const page of pages) page.className = "form-page";
  const slots = new Map();
  const hint = element("p", "Only fields marked * are required.");
  basics.append(hint);
  function fieldsIn(parent, list) {
    for (const field of list.split(" ")) {
      const slot = element("div", "");
      slot.dataset.field = field;
      slots.set(field, slot);
      parent.append(slot);
    }
  }
  fieldsIn(basics, names);
  details.append(
    element(
      "p",
      "Optional details. You can skip these and go straight to Review.",
    ),
  );
  for (const [title, list] of [
    ...groups,
    ["Display settings", "featured order"],
  ]) {
    const group = element("details", "");
    group.open = details.childElementCount === 1;
    group.append(element("summary", title));
    fieldsIn(group, list);
    details.append(group);
  }
  $("inputs").replaceChildren(...pages);
  let step = 0;
  function showStep(i, scroll = true) {
    step = i;
    for (const [j, page] of pages.entries()) {
      page.hidden = i !== j;
      buttons[j].setAttribute("aria-current", i === j ? "step" : "false");
    }
    $("next-step").hidden = i === 2;
    $("next-step").textContent = i ? "Review →" : "Details →";
    $("publish").hidden = i !== 2;
    $("record-options").hidden =
      i !== 2 || ![...$("record-options").children].some((b) => !b.hidden);
    if (i === 2) {
      review.replaceChildren(
        element("h3", "Review your " + recordName(key)),
        element(
          "p",
          "Preview your changes before approval. Saving a draft keeps your edits private.",
        ),
      );
      const dl = element("dl", "");
      for (const field of $("inputs").querySelectorAll("[name]")) {
        if (!field.value && field.name !== "background") continue;
        if (
          ["zoom", "focus"].includes(field.name) &&
          !$("inputs").querySelector("[name=background]").value
        )
          continue;
        let text =
          field.tagName === "SELECT"
            ? field.selectedOptions[0].text
            : field.value;
        if (field.name === "background")
          text = !text
            ? "Original illustration"
            : text.startsWith("assets/")
              ? "Mountain sunrise"
              : "Uploaded image";
        if (
          ["image", "url", "photo", "proof_url", "gallery"].includes(field.name)
        )
          text = field.value.trim().split(/\s+/).length + " attached";
        dl.append(
          element("dt", field.dataset.caption || field.name),
          element("dd", text.length > 170 ? text.slice(0, 167) + "…" : text),
        );
      }
      review.append(dl);
    }
    if (scroll) {
      $("editor").scrollIntoView({ block: "start" });
      buttons[i].focus({ preventScroll: true });
    }
  }
  buttons.forEach((b, i) => (b.onclick = () => showStep(i)));
  $("next-step").onclick = () => showStep(step + 1);
  const form = $("editor");

  // Expose the first invalid control even if it is inside a collapsed section.

  if (form.previousValidation)
    form.removeEventListener("invalid", form.previousValidation, true);
  form.addEventListener("invalid", showError, true);
  function showError(e) {
    if (!e.target.closest(".form-page")) return;
    const first = form.querySelector(
      "input:invalid,select:invalid,textarea:invalid",
    );
    if (first !== e.target) return;
    showStep(pages.indexOf(first.closest(".form-page")), false);
    for (
      let d = first.closest("details");
      d;
      d = d.parentElement.closest("details")
    )
      d.open = true;
  }

  form.previousValidation = showError;
  showStep(0, false);
  return {
    basics,
    add(name, control) {
      if (!slots.has(name)) fieldsIn(details, name);
      slots.get(name).append(control);
    },
  };
}
function visibilityField(input) {
  const group = element("fieldset", "");
  group.append(element("legend", "Hide these homepage sections"));
  input.type = "hidden";
  group.append(input);
  const hidden = new Set(
    input.value
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean),
  );
  for (const name of [
    "projects",
    "skills",
    "about",
    "experience",
    "certifications",
    "blogs",
  ]) {
    const label = element("label", labels[name] || "About");
    const check = element("input", "");
    check.type = "checkbox";
    check.checked = hidden.has(name);
    check.onchange = () => {
      if (check.checked) hidden.add(name);
      else hidden.delete(name);
      input.value = [...hidden].join(",");
    };
    label.prepend(check);
    group.append(label);
  }
  return group;
}
function dropZone(title, kind, attach, capacity) {
  const label = element("label", "");
  label.className = "file-zone";
  const file = element("input", "");
  const image = kind === "image";
  file.type = "file";
  file.accept = image ? "image/jpeg,image/png,image/webp" : "application/pdf";
  file.multiple = !!capacity;
  file.setAttribute("aria-label", title);
  label.append(
    element("strong", title),
    element(
      "span",
      "Drop " +
        (capacity ? "images" : "a file") +
        " here or choose from device",
    ),
    element("small", (image ? "JPG, PNG, WebP" : "PDF") + " · up to 5 MB each"),
    file,
  );
  function load(list) {
    if (!list.length || main.inert) return;
    run(async () => {
      if (list.length > (capacity ? capacity() : 1))
        throw Error(
          capacity
            ? "Use up to eight gallery images in total."
            : "Choose one file at a time.",
        );
      for (const f of list) {
        if (f.size > 5000000) throw Error("Choose a file up to 5 MB.");
        if (f.type && !file.accept.split(",").includes(f.type))
          throw Error(
            image ? "Choose a JPEG, PNG or WebP image." : "Choose a PDF.",
          );
      }
      for (const [i, f] of list.entries()) {
        const form = new FormData();
        form.append("file", f);
        statusText("Uploading " + (i + 1) + " of " + list.length + "…");
        const result = await request("upload/" + kind, form);
        attach(result.url);
        dirty = true;
        statusText(
          "Uploaded " +
            (i + 1) +
            " of " +
            list.length +
            ". Save a draft to keep your changes.",
        );
      }
    });
  }
  file.oninput = (e) => e.stopPropagation();
  file.onchange = () => {
    const list = Array.from(file.files);
    file.value = "";
    load(list);
  };
  label.ondragover = (e) => {
    e.preventDefault();
    label.classList.add("over");
  };
  label.ondragleave = () => label.classList.remove("over");
  label.ondrop = (e) => {
    e.preventDefault();
    label.classList.remove("over");
    load(Array.from(e.dataTransfer.files));
  };
  return label;
}
function assetField(input, label, title) {
  const gallery = input.name === "gallery",
    image = !["proof_url", "url"].includes(input.name);
  const group = element("div", ""),
    preview = element("div", ""),
    more = element("details", "");
  const picker = element("select", "");
  picker.add(new Option("Choose a saved file", ""));
  const values = Object.values(state.data)
    .flat()
    .flatMap((r) => [r, r.pending].filter(Boolean))
    .flatMap((r) =>
      image
        ? [r.image, r.photo, ...(r.gallery || "").split(/\s+/)]
        : [r.url, r.proof_url],
    );
  for (const url of new Set(values.filter(Boolean))) {
    if (url.startsWith("https://") || input.name === "photo")
      picker.add(new Option(url.split("/").pop(), url));
  }
  const urls = () => input.value.trim().split(/\s+/).filter(Boolean);
  const capacity = () => 8 - urls().length;
  function update() {
    preview.replaceChildren();
    const entries = gallery ? urls() : [input.value];
    if (gallery)
      input.setCustomValidity(
        entries.length > 8 ||
          entries.some((url) => !/^https:\/\//.test(url) || !URL.canParse(url))
          ? "Use up to eight HTTPS links."
          : "",
      );
    entries.forEach((url, i) => {
      if (!url.startsWith("https://") && url !== "assets/images/profile.jpeg")
        return;
      const item = element("div", "");
      const el = element(image ? "img" : "a", "Open PDF ↗");
      if (image) {
        el.alt = "Selected image " + (i + 1);
        el.referrerPolicy = "no-referrer";
        el.src = url.startsWith("assets/") ? "/" + url : url;
      } else {
        el.href = url;
        el.target = "_blank";
        el.rel = "noopener noreferrer";
      }
      const remove = element(
        "button",
        gallery ? "Remove " + (i + 1) : "Remove file",
      );
      remove.type = "button";
      remove.className = "secondary";
      remove.onclick = () => {
        input.value = entries.filter((_, j) => j !== i).join("\n");
        dirty = true;
        update();
      };
      item.append(el, remove);
      preview.append(item);
    });
  }
  function attach(url) {
    if (gallery && capacity() < 1)
      return statusText("The gallery already has eight images.", true);
    input.value = gallery ? [...urls(), url].join("\n") : url;
    dirty = true;
    update();
  }
  const zone = dropZone(
    gallery ? "Add screenshots (up to 8)" : title,
    image ? "image" : "document",
    attach,
    gallery ? capacity : null,
  );
  preview.className = "file-previews";
  const reuse = element("label", "Reuse media");
  reuse.append(picker);
  picker.onchange = () => {
    if (picker.value) attach(picker.value);
    picker.value = "";
  };
  input.onchange = update;
  if (gallery)
    input.oninput = () =>
      input.setCustomValidity(
        urls().length > 8 ? "Use up to eight images." : "",
      );
  more.append(
    element("summary", "Use a saved file or paste a link"),
    reuse,
    label,
  );
  group.append(zone, preview, more);
  update();
  return group;
}
