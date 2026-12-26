// Local-only development. No API keys or production connections.
const fs = require("node:fs"),
  https = require("node:https"),
  crypto = require("node:crypto");
const { initializeApp } = require("firebase-admin/app");
if (process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8971")
  throw Error("Start the local emulator first");
const db = require("firebase-admin/firestore").getFirestore(
  initializeApp({ projectId: "demo-local" }),
);
const ORIGIN = "https://127.0.0.1:3043";
const dir = process.argv[2];
const preview = new Map();
const uploader = {
  upload_stream({ public_id }, cb) {
    return {
      end(bytes) {
        const path = "/mock/" + public_id.split("/").pop();
        preview.set(path, bytes);
        cb(null, { secure_url: ORIGIN + path });
      },
    };
  },
};
async function start() {
  const site = db.collection("portfolioRevision").doc("site");
  if (!(await site.get()).exists)
    await site.create({
      data: require("../data/portfolio-data.json"),
      revision: crypto.randomUUID(),
    });
  const app = require("../server")(
    db,
    {
      ORIGIN,
      ADMIN_EMAIL: "editor@example.invalid",
      ADMIN_PASSWORD_HASH: require("bcryptjs").hashSync(
        fs.readFileSync(dir + "/password", "utf8").trim(),
        10,
      ),
      JWT_SECRET: crypto.randomUUID(),
      CLOUDINARY_CLOUD_NAME: "local",
      CLOUDINARY_API_KEY: "local",
      CLOUDINARY_API_SECRET: "local",
    },
    {
      uploader,
      notify: async (row) =>
        row.subject === "Retry demo" && row.attempts === 1 ? "failed" : "simulated",
      readRelease: async () => ({
        revision: crypto.randomUUID(),
        builtAt: new Date().toISOString(),
      }),
    },
  );
  app.get("/mock/:file", (req, res) =>
    preview.has(req.path)
      ? res
          .type(req.path.endsWith(".pdf") ? "pdf" : "webp")
          .send(preview.get(req.path))
      : res.sendStatus(404),
  );
  https
    .createServer(
      {
        key: fs.readFileSync(dir + "/key"),
        cert: fs.readFileSync(dir + "/cert"),
      },
      app,
    )
    .listen(3043, "127.0.0.1", () => console.log(ORIGIN + "/admin/"));
}
start();
