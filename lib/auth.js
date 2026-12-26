const bcrypt = require("bcryptjs"),
  jwt = require("jsonwebtoken");
const { rateLimit } = require("express-rate-limit");
const limit = (limit, windowMs = 900000) =>
  rateLimit({ limit, windowMs, standardHeaders: true, legacyHeaders: false });
function auth(app, ref, env) {
  const { ADMIN_EMAIL, ADMIN_PASSWORD_HASH, JWT_SECRET, ORIGIN } = env;
  if (
    !ADMIN_EMAIL ||
    !/^\$2[aby]\$1[0-4]\$[./A-Za-z0-9]{53}$/.test(ADMIN_PASSWORD_HASH) ||
    !JWT_SECRET ||
    JWT_SECRET.length < 32 ||
    new Set(JWT_SECRET).size < 12 ||
    new URL(ORIGIN).origin !== ORIGIN ||
    !ORIGIN.startsWith("https://")
  )
    throw Error("Check administrator configuration");
  const cookie = {
    secure: true,
    httpOnly: true,
    sameSite: "strict",
    path: "/",
  };
  const name = "__Host-portfolio";
  app.use("/manage", (req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (
      req.method !== "GET" &&
      (req.get("Origin") !== ORIGIN || req.get("X-Portfolio") !== "editor")
    )
      return res.sendStatus(403);
    next();
  });
  app.post("/manage/login", limit(6), async (req, res) => {
    const { email, password } = req.body || {};
    const state = (await ref.get()).data() || {};
    if (
      typeof password !== "string" ||
      Buffer.byteLength(password) > 72 ||
      !(await bcrypt.compare(password, state.hash || ADMIN_PASSWORD_HASH)) ||
      email !== ADMIN_EMAIL
    )
      return res.sendStatus(401);
    const token = jwt.sign({ version: state.version || 0 }, JWT_SECRET, {
      expiresIn: "1h",
      audience: ORIGIN,
    });
    res.cookie(name, token, { ...cookie, maxAge: 3600000 }).json({ ok: true });
  });
  app.use("/manage", async (req, res, next) => {
    let claims;
    try {
      claims = jwt.verify(req.cookies[name], JWT_SECRET, {
        algorithms: ["HS256"],
        audience: ORIGIN,
      });
    } catch {
      return res.sendStatus(401);
    }
    const snap = await ref.get();
    req.account = snap.data() || {};
    if (claims.version !== (req.account.version || 0))
      return res.sendStatus(401);
    req.accountTime = snap.updateTime;
    next();
  });
  app.post("/manage/:action", limit(40), async (req, res, next) => {
    const action = req.params.action;
    if (!["logout", "password"].includes(action)) return next();
    const update = { version: (req.account.version || 0) + 1 };
    if (action === "password") {
      const { current, password } = req.body || {};
      if (
        typeof password !== "string" ||
        password.trim().length < 14 ||
        Buffer.byteLength(password) > 72 ||
        new Set(password).size < 7 ||
        typeof current !== "string" ||
        Buffer.byteLength(current) > 72 ||
        current === password ||
        !(await bcrypt.compare(
          current,
          req.account.hash || ADMIN_PASSWORD_HASH,
        ))
      )
        return res.sendStatus(400);
      update.hash = await bcrypt.hash(password, 12);
    }
    if (req.accountTime)
      await ref.update(update, { lastUpdateTime: req.accountTime });
    else await ref.create(update);
    res.clearCookie(name, cookie).json({ ok: true });
  });
}
module.exports = { auth, limit };
