// Owner-run read-only inventory. Never import private material automatically.
const fs = require("node:fs"),
  path = require("node:path");
const { validate } = require("../lib/content");
const fields = require("../public/schema");
const collections = [
  "achievements",
  "blogs",
  "certifications",
  "content",
  "projects",
  "skills",
];
function compare(records, base) {
  const data = structuredClone(base),
    review = {};
  for (const key of collections) {
    const rows = records[key];
    if (!Array.isArray(rows)) throw Error("Missing " + key);
    if (key === "content") {
      review.content = { manualReview: rows.map((r) => r.id) };
      continue;
    }
    const ids = new Set(rows.map((r) => r.id));
    const summary = (review[key] = {
      onlyInBaseline: data[key].filter((x) => !ids.has(x.id)).map((x) => x.id),
      different: [],
      addedAsDraft: [],
      manualReview: [],
    });
    for (const { id, fields: source } of rows) {
      const existing = data[key].find((x) => x.id === id);
      const entry = {
        id,
        draft: true,
        order: Number(source.order ?? data[key].length),
      };
      for (const k of fields[key].split(" ")) {
        let value = source[k];
        if (Array.isArray(value) && value.every((x) => typeof x === "string"))
          value = value.join(", ");
        if (typeof value === "string") entry[k] = value;
      }
      if (existing) {
        const changed = Object.keys(entry).filter(
          (k) => k !== "draft" && entry[k] !== existing[k],
        );
        if (changed.length) summary.different.push({ id, changed });
      } else {
        data[key].push(entry);
        try {
          validate(data);
          summary.addedAsDraft.push(id);
        } catch {
          data[key].pop();
          summary.manualReview.push(id);
        }
      }
    }
  }
  return { data: validate(data), review };
}
async function exportLegacy(db, directory) {
  const records = {};
  for (const k of collections) {
    const snapshot = await db.collection(k).limit(251).get();
    if (snapshot.size > 250)
      throw Error("Over 250 documents in " + k + ". Review manually.");
    records[k] = snapshot.docs.map((doc) => ({
      id: doc.id,
      fields: doc.data(),
    }));
  }
  const save = (name, obj) =>
    fs.writeFileSync(
      path.join(directory, name + ".backup.json"),
      JSON.stringify(obj, null, 2),
      { flag: "wx", mode: 0o600 },
    );
  save("legacy", records);
  const { data, review } = compare(
    records,
    require("../data/portfolio-data.json"),
  );
  save("review", review);
  save("candidate", data);
}
if (require.main === module) {
  const directory = fs.realpathSync(process.argv[2]);
  if (
    (directory + path.sep).startsWith(path.resolve(__dirname, "..") + path.sep)
  )
    throw Error("Choose a private directory outside this repository");
  const { initializeApp, cert } = require("firebase-admin/app");
  const app = initializeApp({
    credential: cert(process.env.FIREBASE_KEY_PATH),
  });
  exportLegacy(
    require("firebase-admin/firestore").getFirestore(app),
    directory,
  ).then(() =>
    console.log(
      "Private comparison ready for manual review. No database writes.",
    ),
  );
}
module.exports = { compare, exportLegacy };
