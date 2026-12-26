const fields = require("../public/schema");
const invalid = () => {
  throw Object.assign(new Error("Invalid portfolio"), { status: 400 });
};
function validate(data) {
  if (
    !data ||
    Object.keys(data).length !== Object.keys(fields).length ||
    Buffer.byteLength(JSON.stringify(data)) > 600000
  )
    invalid();
  for (const [key, list] of Object.entries(fields)) {
    const rows = data[key],
      ids = new Set(),
      names = list.split(" ");
    if (
      !Array.isArray(rows) ||
      rows.length > 250 ||
      (key === "profile" && rows.length !== 1) ||
      (key === "cv" && rows.length > 1)
    )
      invalid();
    for (const row of rows) {
      if (
        !row ||
        typeof row.id !== "string" ||
        !/^[a-zA-Z0-9_-]{1,80}$/.test(row.id) ||
        ids.has(row.id) ||
        typeof row[names[0]] !== "string" ||
        !row[names[0]].trim() ||
        !Number.isFinite(row.order) ||
        typeof row.draft !== "boolean" ||
        (key === "profile" && row.draft)
      )
        invalid();
      ids.add(row.id);
      if (row.pending !== undefined) {
        const pending = row.pending;
        if (
          row.draft ||
          !pending ||
          pending.pending !== undefined ||
          pending.id !== row.id ||
          pending.draft !== false
        )
          invalid();
        validate({
          ...Object.fromEntries(Object.keys(fields).map((k) => [k, []])),
          profile: [{ ...data.profile[0], pending: undefined }],
          [key]: [pending],
        });
      }
      for (const [k, v] of Object.entries(row)) {
        if (k === "pending") continue;
        if (["draft", "order"].includes(k)) continue;
        if (
          k === "gallery" &&
          v &&
          (typeof v !== "string" ||
            v.trim().split(/\s+/).length > 8 ||
            v
              .trim()
              .split(/\s+/)
              .some(
                (s) =>
                  !s.startsWith("https://") ||
                  !URL.canParse(s) ||
                  new URL(s).username ||
                  new URL(s).password ||
                  s.includes("\\"),
              ))
        )
          invalid();
        if (
          k === "focus" &&
          ![
            "center",
            "left",
            "right",
            "top",
            "bottom",
            "top-left",
            "top-right",
            "bottom-left",
            "bottom-right",
          ].includes(v)
        )
          invalid();
        if (k === "zoom" && !["100", "125", "150"].includes(v)) invalid();
        if (
          ![...names, "id", "updatedAt"].includes(k) ||
          typeof v !== "string" ||
          v.length > (k === "content" ? 80000 : 6000)
        )
          invalid();
        if (
          v &&
          "background image photo url link demo proof_url verificationLink linkedin github facebook instagram youtube twitter evidence"
            .split(" ")
            .includes(k)
        ) {
          if (k === "background" && v === "assets/images/valley-dawn.webp")
            continue;
          if (v === "assets/images/profile.jpeg" && k === "photo") continue;
          if (
            k === "evidence" &&
            /^(cv|certifications)\.html#[a-zA-Z0-9_-]+$/.test(v)
          )
            continue;
          if (/^project-[\w-]+\.html$/.test(v) && k === "evidence") continue;
          if (
            !/^https:\/\/[^\s\\]+$/.test(v) ||
            !URL.canParse(v) ||
            new URL(v).username ||
            new URL(v).password
          )
            invalid();
        }
      }
      if (
        key === "profile" &&
        (!/^[\w.+-]+@[\w.-]+\.[a-z]+$/i.test(row.email) ||
          !/^\d{7,15}$/.test(row.whatsapp))
      )
        invalid();
      if (
        (key === "blogs" && !row.content?.trim()) ||
        (key === "cv" && !row.url)
      )
        invalid();
    }
  }
  return data;
}
function published(data) {
  validate(data);
  return Object.fromEntries(
    Object.entries(data).map(([k, v]) => [
      k,
      v
        .filter((x) => !x.draft)
        .map(({ pending, ...x }) => x)
        .sort((a, b) => a.order - b.order),
    ]),
  );
}
module.exports = { validate, published };
