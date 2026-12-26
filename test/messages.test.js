const test = require("node:test"),
  assert = require("node:assert/strict"),
  crypto = require("node:crypto");
const create = require("../server"),
  memory = require("../qa/memory-db.cjs");
const origin = "https://portfolio.test",
  page = "https://mudassirshah5.github.io";
const env = {
  ORIGIN: origin,
  ADMIN_EMAIL: "admin@example.org",
  JWT_SECRET: "test-session-only-" + crypto.randomUUID(),
  ADMIN_PASSWORD_HASH: require("bcryptjs").hashSync("testing", 10),
};
function visitor() {
  return {
    id: crypto.randomUUID(),
    website: "",
    name: "Demo visitor",
    phone: "+92 123 456 7890",
    email: "visitor@example.org",
    subject: "Collaboration",
    message: "<b>Example text</b> for a demo.",
  };
}
function client(t, notify) {
  const db = memory(),
    server = create(db, env, { notify }).listen(0);
  t.after(() => server.close());
  let cookie = "";
  const call = (path, body, site = origin) =>
    fetch("http://127.0.0.1:" + server.address().port + path, {
      method: body ? "POST" : "GET",
      body: JSON.stringify(body),
      headers: {
        "Content-Type": "application/json",
        origin: site,
        "X-Portfolio": "editor",
        cookie,
      },
    });
  return {
    call,
    login: async () => {
      const r = await call("/manage/login", {
        email: env.ADMIN_EMAIL,
        password: "testing",
      });
      cookie = r.headers.get("set-cookie").split(";")[0];
    },
    db,
  };
}
test("private visitor inbox saves before notifying, rejects repeats, retries and supports full lifecycle", async (t) => {
  let sent = 0;
  const { call, login, db } = client(t, async (row) => {
    sent++;
    assert.ok(
      (await db.collection("portfolioMessages").doc(row.id).get()).exists,
    );
    if (sent === 1) throw Error();
    return "sent";
  });
  const data = visitor(),
    path = "/manage/messages",
    item = path + "/" + data.id;
  assert.equal((await call(path)).status, 401);
  assert.equal((await call(item, { action: "delete" })).status, 401);
  const r = await call("/contact", data, page);
  assert.equal(r.status, 202);
  assert.equal(r.headers.get("access-control-allow-origin"), page);
  assert.deepEqual(await r.json(), { saved: true });
  assert.equal((await call("/contact", data)).status, 202);
  await login();
  const list = async () => (await (await call(path)).json()).rows;
  const count = async () => (await (await call(path + "/count")).json()).unread;
  assert.equal(await count(), 1);
  assert.equal((await list()).length, 1);
  assert.equal((await list())[0].delivery, "failed");
  assert.equal(sent, 1);
  assert.equal((await call(item, { action: "delete" }, page)).status, 403);
  const action = async (action) => (await call(item, { action })).json();
  assert.equal((await action("retry")).delivery, "sent");
  assert.equal((await call(item, { action: "retry" })).status, 409);
  assert.equal(sent, 2);
  await action("read");
  assert.equal(await count(), 0);
  await action("unread");
  assert.equal(await count(), 1);
  await action("archive");
  assert.equal(await count(), 0);
  await action("restore");
  assert.equal(await count(), 1);
  await action("delete");
  assert.equal((await list()).length, 0);
});
test("invalid inputs, honeypot, origin, email header injection and throttling", async (t) => {
  const { call } = client(t);
  assert.equal(
    (await call("/contact", visitor(), "https://wrong.test")).status,
    403,
  );
  for (const patch of [
    { website: "spam" },
    { email: "a@b.co\nBcc:x@y.co" },
    { phone: "bad" },
    { message: "x".repeat(3001) },
  ])
    assert.equal(
      (await call("/contact", { ...visitor(), ...patch })).status,
      400,
    );
  assert.equal((await call("/contact", visitor())).status, 429);
});
test("signed MailApp request sends only to owner, sets Reply-To and deduplicates", async (t) => {
  const secret = crypto.randomUUID(),
    recipient = "owner@example.org",
    props = new Map([
      ["MAILAPP_SECRET", secret],
      ["NOTIFY_TO", recipient],
    ]),
    out = [];
  const ctx = {
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (k) => props.get(k),
        setProperty: (k, v) => props.set(k, v),
        getProperties: () => Object.fromEntries(props),
      }),
    },
    Utilities: {
      getUuid: crypto.randomUUID,
      Charset: {},
      base64Encode: (b) => b.toString("base64"),
      computeHmacSha256Signature: (s, k) =>
        crypto.createHmac("sha256", k).update(s).digest(),
    },
    ContentService: {
      MimeType: {},
      createTextOutput: (s) => ({ setMimeType: () => s }),
    },
    MailApp: { sendEmail: (m) => out.push(m), getRemainingDailyQuota: () => 1 },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  };
  require("vm").runInNewContext(
    require("fs").readFileSync("tools/Notify.gs", "utf8"),
    ctx,
  );
  ctx.authorizeMail();
  assert.equal(props.get("MAILAPP_SECRET"), secret);
  props.delete("MAILAPP_SECRET");
  ctx.authorizeMail();
  assert.match(props.get("MAILAPP_SECRET"), /^[a-f0-9]{64}$/);
  assert.equal(out.length, 0);
  props.set("MAILAPP_SECRET", secret);
  const { mail } = require("../lib/messages");
  t.mock.method(
    global,
    "fetch",
    async (url, init) =>
      new Response(ctx.doPost({ postData: { contents: init.body } })),
  );
  const settings = {
      MAILAPP_URL: "https://script.google.com/macros/s/test/exec",
      MAILAPP_SECRET: secret,
    },
    data = visitor();
  assert.equal(await mail({}, data), "setup");
  assert.equal(
    await mail({ ...settings, MAILAPP_SECRET: crypto.randomUUID() }, data),
    "failed",
  );
  assert.equal(await mail(settings, data), "sent");
  assert.equal(await mail(settings, data), "sent");
  assert.equal(out.length, 1);
  assert.equal(out[0].to, recipient);
  assert.equal(out[0].replyTo, data.email);
});
