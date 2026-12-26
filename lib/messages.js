const { createHmac, randomUUID } = require("node:crypto");
const { limit } = require("./auth");
const cors = require("cors");
const { base } = require("./render");
const validId = (x) =>
  typeof x === "string" &&
  /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(
    x,
  );
function validate(input) {
  if (!input || input.website !== "" || !validId(input.id)) return;
  const clean = {};
  for (const [key, max] of Object.entries({
    name: 90,
    email: 254,
    phone: 30,
    subject: 140,
    message: 3000,
  })) {
    const field = input[key] ?? "";
    if (
      typeof field !== "string" ||
      field.length > max ||
      /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(field) ||
      (key !== "message" && /[\r\n]/.test(field))
    )
      return;
    clean[key] = field.trim();
    if (!clean[key] && key !== "phone") return;
  }
  if (
    !/^[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,63}$/i.test(
      clean.email,
    ) ||
    clean.email.includes("..") ||
    clean.email.startsWith(".") ||
    clean.email.includes(".@")
  )
    return;
  if (
    clean.phone &&
    (!/^\+?[0-9(). -]+$/.test(clean.phone) ||
      !/^\d{7,15}$/.test(clean.phone.replace(/\D/g, "")))
  )
    return;
  if (
    clean.message.length < 10 ||
    /https?:|www\./i.test(clean.name) ||
    (clean.message.match(/https?:\/\//gi) || []).length > 4
  )
    return;
  return clean;
}
async function mail(env, row) {
  const url = env.MAILAPP_URL,
    secret = env.MAILAPP_SECRET;
  if (
    !/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url) ||
    !secret ||
    secret.length < 32
  )
    return "setup";
  const { id, name, email, phone, subject, message } = row;
  const payload = JSON.stringify({
    id,
    name,
    email,
    phone,
    subject,
    message,
    time: Date.now(),
  });
  const signature = createHmac("sha256", secret)
    .update(payload)
    .digest("base64");
  const signal = AbortSignal.timeout(10000);
  let res = await fetch(url, {
    method: "POST",
    redirect: "manual",
    signal,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ payload, signature }),
  });
  if ([302, 303].includes(res.status)) {
    const target = new URL(res.headers.get("location"));
    if (target.origin !== "https://script.googleusercontent.com") throw Error();
    res = await fetch(target, { redirect: "error", signal });
  }
  if (!res.ok) throw Error();
  const result = await res.json();
  return result.ok === true && result.id === id ? "sent" : "failed";
}
function mount(app, db, env, notify = (row) => mail(env, row)) {
  const inbox = db.collection("portfolioMessages");
  const origins = [env.ORIGIN, new URL(base).origin];
  const contact = "/contact";
  const policy = cors({
    origin: origins,
    methods: ["POST"],
    allowedHeaders: ["Content-Type"],
    maxAge: 3600,
  });
  app.options(contact, policy);
  async function deliver(id) {
    const ref = inbox.doc(id);
    const claim = await db.runTransaction(async (tx) => {
      const row = (await tx.get(ref)).data();
      if (
        !row ||
        row.delivery === "sent" ||
        row.delivery === "simulated" ||
        (row.delivery === "sending" && Date.now() - row.lastAttempt < 60000)
      )
        return;
      const next = {
        ...row,
        delivery: "sending",
        attempts: row.attempts + 1,
        lastAttempt: Date.now(),
      };
      tx.set(ref, next);
      return next;
    });
    if (!claim) return;
    let delivery;
    try {
      delivery = await notify(claim);
      if (!["sent", "simulated", "setup"].includes(delivery))
        delivery = "failed";
    } catch {
      delivery = "failed";
    }
    return db.runTransaction(async (tx) => {
      const row = (await tx.get(ref)).data();
      if (!row || row.attempts !== claim.attempts) return;
      const next = { ...row, delivery };
      tx.set(ref, next);
      return next;
    });
  }
  app.post(contact, policy, limit(5, 900000), async (req, res) => {
    res.set("Cache-Control", "no-store");
    if (!origins.includes(req.get("Origin")) || !req.is("application/json"))
      return res.sendStatus(403);
    const fields = validate(req.body);
    if (!fields) return res.sendStatus(400);
    const id = req.body.id;
    const ref = inbox.doc(id);
    const created = await db.runTransaction(async (tx) => {
      const prior = (await tx.get(ref)).data();
      if (prior) {
        if (!Object.keys(fields).every((k) => fields[k] === prior[k]))
          throw Object.assign(Error(), { status: 409 });
        return false;
      }
      tx.set(ref, {
        ...fields,
        id,
        createdAt: Date.now(),
        read: false,
        archived: false,
        delivery: "pending",
        attempts: 0,
      });
      return true;
    });
    res.status(202).json({ saved: true });
    if (created) await deliver(id).catch(() => {}); // The durable pending record remains available for manual retry.
  });
  app.get("/manage/messages/count", async (req, res) => {
    const result = await inbox
      .where("read", "==", false)
      .where("archived", "==", false)
      .count()
      .get();
    res.json({ unread: result.data().count });
  });
  app.get("/manage/messages", async (req, res) => {
    let query = inbox.orderBy("createdAt", "desc");
    if (req.query.cursor) {
      if (!validId(req.query.cursor)) return res.sendStatus(400);
      const snap = await inbox.doc(req.query.cursor).get();
      if (!snap.exists) return res.sendStatus(409);
      query = query.startAfter(snap);
    }
    const result = await query.limit(51).get();
    const rows = result.docs.slice(0, 50).map((doc) => doc.data());
    res.json({ rows, cursor: result.size > 50 ? rows.at(-1).id : null });
  });
  app.post("/manage/messages/:id", limit(120), async (req, res) => {
    const { id } = req.params,
      action = req.body?.action;
    if (
      !validId(id) ||
      !["read", "unread", "archive", "restore", "delete", "retry"].includes(
        action,
      )
    )
      return res.sendStatus(400);
    if (action === "retry") {
      const result = await deliver(id);
      return result ? res.json(result) : res.sendStatus(409);
    }
    const ref = inbox.doc(id);
    const row = await db.runTransaction(async (tx) => {
      const current = (await tx.get(ref)).data();
      if (!current) throw Object.assign(Error(), { status: 409 });
      if (action === "delete") {
        tx.delete(ref);
        return { deleted: true };
      }
      if (["read", "unread"].includes(action)) current.read = action === "read";
      else current.archived = action === "archive";
      tx.set(ref, current);
      return current;
    });
    res.json(row);
  });
}
module.exports = { mount, validate, mail };
