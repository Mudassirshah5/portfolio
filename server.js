require("dotenv").config({ quiet: true });
const express = require("express"),
  helmet = require("helmet"),
  cors = require("cors");
const { auth, limit } = require("./lib/auth");
const { validate, published } = require("./lib/content");
const { render, routes } = require("./lib/render");
const { randomUUID } = require("node:crypto");
async function deployed() {
  const res = await fetch(require("./lib/render").base + "release.json", {
    redirect: "error",
    headers: { "Cache-Control": "no-cache" },
    signal: AbortSignal.timeout(9000),
  });
  if (!res.ok) throw Error();
  return res.json();
}
function createApp(db, env, { readRelease = deployed, uploader, notify } = {}) {
  const app = express(),
    store = db.collection("portfolioRevision"),
    site = store.doc("site");
  app.set("trust proxy", 1);
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          imgSrc: ["'self'", "https:"],
          connectSrc: ["'self'", require("./lib/render").api],
          formAction: ["'self'", "mailto:"],
        },
      },
    }),
    require("cookie-parser")(),
    express.json({ limit: "700kb" }),
  );
  app.get("/admin/bcrypt.js", (_, res) =>
    res.sendFile(require.resolve("bcryptjs")),
  );
  app.get("/health", (_, res) => res.json({ ok: true }));
  app.get(
    [
      "/admin/login",
      "/admin/login.html",
      "/admin.html",
      "/dashboard",
      "/dashboard/",
    ],
    (_, res) => res.redirect("/admin/"),
  );
  app.use(
    "/admin",
    (_, res, next) => {
      res.set("X-Robots-Tag", "noindex");
      next();
    },
    express.static("editor"),
  );
  app.get("/schema.js", (_, res) =>
    res.sendFile("public/schema.js", { root: __dirname }),
  );
  app.use(
    "/assets",
    express.static("public/assets", {
      maxAge: "1d",
      setHeaders: (res) =>
        res.set("Cross-Origin-Resource-Policy", "cross-origin"),
    }),
  );
  app.get(["/style.css", "/site.js"], (req, res) =>
    res
      .set("Cross-Origin-Resource-Policy", "cross-origin")
      .sendFile("public" + req.path, { root: __dirname }),
  );
  auth(app, store.doc("account"), env);
  require("./lib/messages").mount(app, db, env, notify);
  require("./lib/accounts").mount(app, db, store);
  require("./lib/google").mount(app, db, store, env);
  require("./lib/media")(app, env, uploader);
  let cached,
    loading,
    expires = 0;
  async function read() {
    const snap = await site.get();
    if (!snap.exists) throw Object.assign(Error(), { status: 503 });
    return snap.data();
  }
  async function live() {
    if (Date.now() < expires) return cached;
    // Coalesce cold reads. A save detaches reads that started before its commit.
    if (!loading) loading = read();
    const request = loading;
    try {
      const state = await request;
      if (request !== loading) return live();
      cached = {
        revision: state.publicRevision || state.revision,
        data: published(state.data),
      };
      expires = Date.now() + 60000;
      return cached;
    } finally {
      if (loading === request) loading = null;
    }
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
  // The same renderer and published-only snapshot serve both domains.
  app.get("/api/page/:file", async (req, res) => {
    res.set("Cache-Control", "no-store");
    const { data, revision } = await live();
    const file = req.params.file;
    if (!routes(data).includes(file))
      return res.json({ missing: true, revision });
    if (req.query.version === revision) return res.status(204).end();
    res.json({ revision, html: render(data, file, revision) });
  });
  app.get("/api/content", async (_, res) => res.json((await live()).data));
  app.get("/api/snapshot", async (_, res) =>
    res.set("Cache-Control", "no-store").json(await live()),
  );
  app.get("/manage/release", limit(10), async (_, res) => {
    try {
      const { revision, builtAt } = await readRelease();
      if (
        !/^[a-f0-9-]{36}$/.test(revision) ||
        !Number.isFinite(Date.parse(builtAt))
      )
        throw Error();
      res.json({ revision, builtAt });
    } catch {
      res.sendStatus(503);
    }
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
          if (
            prior &&
            !require("node:util").isDeepStrictEqual(
              { ...row, pending: null },
              { ...old, pending: null },
            )
          )
            row.updatedAt = updatedAt;
        }
      validate(data);
      const value = { revision: randomUUID(), updatedAt, data };
      value.publicRevision =
        prior &&
        require("node:util").isDeepStrictEqual(
          published(prior.data),
          published(data),
        )
          ? prior.publicRevision || prior.revision
          : value.revision;
      if (prior) tx.set(store.doc("previous"), prior);
      tx.set(site, value);
      return value;
    });
    expires = 0;
    loading = null;
    res.json(state);
    await require("./lib/publish")(env, state);
  });
  app.get(["/", "/:page"], async (req, res) => {
    const page = req.params.page || "index.html";
    if (!page.endsWith(".html")) return res.sendStatus(404);
    const { data, revision } = await live();
    if (!routes(data).includes(page)) return res.sendStatus(404);
    res
      .set("X-Robots-Tag", "noindex")
      .type("html")
      .send(render(data, page, revision));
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
      process.env.FIREBASE_KEY_PATH || "/etc/secrets/firebase-key.json",
    ),
  );
  const db = require("firebase-admin/firestore").getFirestore(
    initializeApp({ credential: cert(key) }),
  );
  const app = createApp(db, {
    ...process.env,
    ORIGIN:
      process.env.ORIGIN ||
      process.env.RENDER_EXTERNAL_URL ||
      require("./lib/render").api,
  });
  Promise.all([
    require("./lib/initialize")(db),
    require("./lib/auth").bindExistingPassword(db, process.env),
  ])
    .then(() => app.listen(process.env.PORT || 3000))
    .catch((error) => {
      console.error("Failed to initialize portfolio", error.code);
      process.exit(1);
    });
}
module.exports = createApp;
