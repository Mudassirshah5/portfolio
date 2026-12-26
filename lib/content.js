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
      for (const [k, v] of Object.entries(row)) {
        if (["draft", "order"].includes(k)) continue;
        if (
          ![...names, "id", "updatedAt"].includes(k) ||
          typeof v !== "string" ||
          v.length > (k === "content" ? 80000 : 6000)
        )
          invalid();
        if (
          v &&
          "image photo url link demo proof_url verificationLink linkedin github facebook instagram youtube twitter evidence"
            .split(" ")
            .includes(k)
        ) {
          if (v === "assets/images/profile.jpeg" && k === "photo") continue;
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
      v.filter((x) => !x.draft).sort((a, b) => a.order - b.order),
    ]),
  );
}
module.exports = { validate, published };
