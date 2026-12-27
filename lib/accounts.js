// The account directory is private editor metadata, separate from publishable records.
// Accept public identifiers only. OAuth tokens never belong in this document.
const { randomUUID } = require("node:crypto");
const { limit } = require("./auth");
const providers = {
  youtube: ["YouTube", "youtube.com", "@channel or channel URL"],
  instagram: ["Instagram", "instagram.com", "@username"],
  facebook: ["Facebook Pages", "facebook.com", "Page URL"],
  linkedin: ["LinkedIn", "linkedin.com", "Profile or company URL"],
  tiktok: ["TikTok", "tiktok.com", "@username"],
  github: ["GitHub", "github.com", "Username"],
  x: ["X", "x.com", "@username"],
  analytics: ["Google Analytics", null, "Numeric property ID"],
  search: ["Search Console", null, "Website domain"],
};
function requireValue(ok, message) {
  if (!ok) throw Object.assign(new Error(message), { accountError: true });
}
function cleanName(value) {
  requireValue(
    typeof value === "string" &&
      value.trim().length > 0 &&
      value.length <= 50 &&
      !/[\x00-\x1f@<>:/]/.test(value),
    "Use a short client name or alias, without contact details.",
  );
  return value.trim().replace(/\s+/g, " ");
}
function reference(provider, raw) {
  requireValue(
    typeof provider === "string" &&
      Object.hasOwn(providers, provider) &&
      typeof raw === "string" &&
      raw.trim() &&
      raw.length <= 500,
    "Choose a platform and enter its public identifier.",
  );
  let value = raw.trim().normalize("NFC");
  if (provider === "analytics") {
    requireValue(/^\d{1,18}$/.test(value), "Use only the numeric property ID.");
    return value;
  }
  if (provider === "search") {
    if (/^https:\/\/[a-z0-9.-]+\.[a-z]{2,63}\/[a-z0-9_/-]+$/i.test(value)) {
      const url = new URL(value);
      return url.href.replace(/\/*$/, "/");
    }
    value = value
      .replace(/^https?:\/\//i, "")
      .replace(/\/$/, "")
      .toLowerCase();
    requireValue(
      /^(?:[a-z0-9][a-z0-9-]{0,62}\.)+[a-z]{2,63}$/.test(value),
      "Use a domain such as example.com.",
    );
    return value;
  }
  const host = providers[provider][1];
  if (value.includes("/") || value.toLowerCase().startsWith(host)) {
    let url;
    try {
      url = new URL(/^https?:\/\//i.test(value) ? value : "https://" + value);
    } catch {}
    requireValue(
      url &&
        ["http:", "https:"].includes(url.protocol) &&
        !url.username &&
        !url.password &&
        !url.port &&
        [host, "www." + host, "m." + host].includes(url.hostname),
      "Use a public profile link on " + host + ".",
    );
    try {
      value = decodeURIComponent(url.pathname).replace(/^\/|\/$/g, "");
    } catch {
      value = "";
    }
    if (provider === "youtube")
      requireValue(
        value.startsWith("@") || value.includes("/"),
        "Use a YouTube @handle or channel link instead of a video.",
      );
    if (
      provider === "facebook" &&
      value === "profile.php" &&
      /^\d+$/.test(url.searchParams.get("id"))
    )
      value = url.searchParams.get("id");
  }
  if (provider === "youtube" && /^UC[\w-]{22}$/.test(value))
    value = "channel/" + value;
  if (
    ["youtube", "tiktok"].includes(provider) &&
    !value.includes("/") &&
    !value.startsWith("@")
  )
    value = "@" + value;
  if (!["youtube", "tiktok"].includes(provider))
    value = value.replace(/^@/, "");
  requireValue(
    value.length <= 160 &&
      !value
        .split("/")
        .some((part) => !part || part === "." || part === "..") &&
      /^@?[\p{L}\p{N}\p{M}_.-]+(?:\/[\p{L}\p{N}\p{M}_.-]+)?$/u.test(value),
    "Use a public profile or channel, without extra paths.",
  );
  if (provider === "youtube")
    requireValue(
      /^@[^/]+$|^channel\/UC[\w-]{22}$|^(user|c)\/[^/]+$/.test(value),
      "Use a YouTube @handle or channel link instead of a video.",
    );
  if (provider === "linkedin")
    requireValue(
      /^(in|company|school)\/[^/]+$/.test(value),
      "Paste a LinkedIn profile or company URL.",
    );
  if (!["youtube", "linkedin", "facebook"].includes(provider))
    requireValue(!value.includes("/"), "Use a profile, not a post.");
  return "https://" + host + "/" + value;
}
function initial() {
  return {
    revision: "",
    groups: [
      { id: "personal", name: "Personal", items: [] },
      { id: "bazup", name: "BazUp Media", items: [] },
    ],
  };
}
function change(current, body) {
  const next = structuredClone(current);
  const group = next.groups.find((g) => g.id === body.group);
  const isClient = group && !["personal", "bazup"].includes(group.id);
  if (body.action === "client" || body.action === "rename") {
    const name = cleanName(body.name);
    const old = body.action === "rename" ? group : null;
    const stage = body.stage ?? old?.stage ?? "Active";
    const notes = body.notes ?? old?.notes ?? "";
    requireValue(
      ["Active", "Prospect", "Paused"].includes(stage),
      "Choose a client status.",
    );
    requireValue(
      typeof notes === "string" && notes.length <= 750,
      "Use up to 750 characters for notes.",
    );
    const details = { name, stage, notes: notes.trim() };
    requireValue(
      !next.groups.some(
        (g) =>
          g.name.toLowerCase() === name.toLowerCase() &&
          !(body.action === "rename" && g === group),
      ),
      "That name already exists.",
    );
    if (body.action === "client") {
      requireValue(
        next.groups.length < 52,
        "This directory supports up to 50 client profiles.",
      );
      next.groups.push({ id: randomUUID(), ...details, items: [] });
    } else {
      requireValue(isClient, "Select a client to rename.");
      Object.assign(group, details);
    }
  } else if (body.action === "removeClient") {
    requireValue(
      isClient && !group.items.length,
      "Remove saved accounts before removing a client.",
    );
    next.groups.splice(next.groups.indexOf(group), 1);
  } else if (body.action === "save") {
    requireValue(group, "Select a profile.");
    const ref = reference(body.provider, body.ref);
    const item = group.items.find((x) => x.id === body.item);
    requireValue(!body.item || item, "Choose an existing account.");
    requireValue(
      !group.items.some(
        (x) =>
          x !== item &&
          x.provider === body.provider &&
          x.ref.toLowerCase() === ref.toLowerCase(),
      ),
      "This account is already saved in this profile.",
    );
    requireValue(
      item || next.groups.reduce((n, g) => n + g.items.length, 0) < 300,
      "This directory supports up to 300 accounts.",
    );
    const label = body.label ?? item?.label ?? "";
    requireValue(
      typeof label === "string" &&
        label.length <= 48 &&
        !/[<>\r\n]/.test(label),
      "Use a short account label (up to 48 characters).",
    );
    const record = {
      label: label.trim(),
      id: item?.id || randomUUID(),
      provider: body.provider,
      ref,
    };
    if (item) Object.assign(item, record);
    else group.items.push(record);
  } else if (body.action === "remove") {
    const item = group?.items.find((x) => x.id === body.item);
    requireValue(item, "Choose an existing account.");
    group.items.splice(group.items.indexOf(item), 1);
  } else requireValue(false, "Unknown account action.");
  next.revision = randomUUID();
  return next;
}
function mount(app, db, store) {
  const ref = store.doc("accountDirectory");
  app.get("/manage/accounts", async (_, res) =>
    res.json({ providers, ...((await ref.get()).data() || initial()) }),
  );
  app.post("/manage/accounts", limit(60), async (req, res) => {
    try {
      const next = await db.runTransaction(async (tx) => {
        const prior = (await tx.get(ref)).data() || initial();
        if (prior.revision !== req.body?.revision)
          throw Object.assign(Error(), { status: 409 });
        const value = change(prior, req.body);
        for (const group of prior.groups)
          for (const old of group.items) {
            if (!old.connected) continue;
            const item = value.groups
              .find((g) => g.id === group.id)
              ?.items.find((i) => i.id === old.id);
            if (
              !item ||
              item.ref !== old.ref ||
              item.provider !== old.provider
            ) {
              tx.delete(ref.collection("google").doc(old.id));
              if (item) delete item.connected;
            }
          }
        tx.set(ref, value);
        return value;
      });
      res.json({ providers, ...next });
    } catch (e) {
      if (e.accountError) return res.status(400).json({ message: e.message });
      throw e;
    }
  });
}
module.exports = { mount, initial, change, reference };
