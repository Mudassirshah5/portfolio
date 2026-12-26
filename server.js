require("dotenv").config({ quiet: true });
const express = require("express"),
  helmet = require("helmet"),
  cors = require("cors");
const { auth, limit } = require("./lib/auth");
const { validate, published } = require("./lib/content");
const { render, routes } = require("./lib/render");
const { randomUUID } = require("node:crypto");
function createApp(db, env) {
  const app = express(),
    store = db.collection("portfolioV2"),
    site = store.doc("site");
  app.set("trust proxy", 1);
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          imgSrc: ["'self'", "https:"],
          connectSrc: ["'self'", "https://portfolio-7qpk.onrender.com"],
          formAction: ["'self'", "mailto:"],
        },
      },
    }),
    require("cookie-parser")(),
    express.json({ limit: "700kb" }),
  );
  app.get("/health", (_, res) => res.json({ ok: true }));
  app.use(
    "/admin",
    (_, res, next) => {
      res.set("X-Robots-Tag", "noindex");
      next();
    },
    express.static("admin"),
  );
  app.get("/schema.js", (_, res) =>
    res.sendFile("public/schema.js", { root: __dirname }),
  );
  app.use(
    "/assets/images",
    express.static("public/assets/images", { maxAge: "1d" }),
  );
  app.get(["/style.css", "/site.js"], (req, res) =>
    res.sendFile("public" + req.path, { root: __dirname }),
  );
  auth(app, store.doc("account"), env);
  require("./lib/media")(app, env);
  require("./lib/metrics")(app);
  let cached,
    expires = 0;
  async function read() {
    const snap = await site.get();
    if (!snap.exists) throw Object.assign(Error(), { status: 503 });
    return snap.data();
  }
  async function live() {
    if (Date.now() >= expires) {
      const start = Date.now();
      const state = await read();
      cached = { revision: state.revision, data: published(state.data) };
      expires = start + 60000;
    }
    return cached;
  }
  app.use(
    "/api",
    cors({ origin: "https://mudassirshah5.github.io", methods: ["GET"] }),
    limit(180, 60000),
    (_, res, next) => {
      res.set("Cache-Control", "public,max-age=60");
      next();
    },
  );
  app.get("/api/content", async (_, res) => res.json((await live()).data));
  app.get("/api/snapshot", async (_, res) => res.json(await live()));
  app.get("/api/page/:page", async (req, res) => {
    const { data, revision } = await live();
    if (!routes(data).includes(req.params.page)) return res.sendStatus(404);
    res.json({
      revision,
      html:
        req.query.v === revision ? "" : render(data, req.params.page, revision),
    });
  });
  app.get("/manage/data", async (_, res) =>
    res.json((await site.get()).data() || { revision: "", data: null }),
  );
  app.get("/manage/previous", async (_, res) =>
    res.json((await store.doc("previous").get()).data() || {}),
  );
  app.post("/manage/preview", (req, res) => {
    const data = published(req.body?.data);
    if (!routes(data).includes(req.body.page)) return res.sendStatus(400);
    res.type("html").send(render(data, req.body.page, "preview"));
  });
  app.post("/manage/save", async (req, res) => {
    const data = validate(req.body?.data);
    const state = await db.runTransaction(async (tx) => {
      const snap = await tx.get(site),
        prior = snap.data();
      if ((prior?.revision || "") !== req.body.revision)
        throw Object.assign(Error(), { status: 409 });
      const updatedAt = new Date().toISOString();
      for (const [k, rows] of Object.entries(data))
        for (const row of rows) {
          const old = prior?.data[k].find((x) => x.id === row.id);
          if (prior && !require("node:util").isDeepStrictEqual(row, old))
            row.updatedAt = updatedAt;
        }
      const value = { revision: randomUUID(), updatedAt, data };
      if (prior) tx.set(store.doc("previous"), prior);
      tx.set(site, value);
      return value;
    });
    expires = 0;
    res.json(state);
  });
  app.get(["/", "/:page"], async (req, res) => {
    const page = req.params.page || "index.html";
    if (!page.endsWith(".html")) return res.sendStatus(404);
    const { data, revision } = await live();
    if (!routes(data).includes(page)) return res.sendStatus(404);
    res.type("html").send(render(data, page, revision));
  });
  app.use((err, req, res, next) => {
    res
      .set("Cache-Control", "no-store")
      .status(
        err.code === "LIMIT_FILE_SIZE"
          ? 413
          : err.name === "MulterError"
            ? 400
            : [400, 409, 413, 503].includes(err.status)
              ? err.status
              : 500,
      )
      .json({ error: "Request failed" });
  });
  return app;
}
if (require.main === module) {
  const { initializeApp, cert } = require("firebase-admin/app");
  const key = JSON.parse(
    require("fs").readFileSync(
      process.env.FIREBASE_KEY_PATH || "firebase-key.json",
    ),
  );
  const db = require("firebase-admin/firestore").getFirestore(
    initializeApp({ credential: cert(key) }),
  );
  createApp(db, process.env).listen(process.env.PORT || 3000);
}
module.exports = createApp;
