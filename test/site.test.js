const test = require("node:test"),
  assert = require("node:assert/strict");
const { validate, published } = require("../lib/content");
const { render, routes } = require("../lib/render");
const sample = require("../data/portfolio-data.json");
const create = require("../server");
const origin = "https://portfolio.test";
const env = {
  ADMIN_EMAIL: "test@example.com",
  ADMIN_PASSWORD_HASH: require("bcryptjs").hashSync("only for testing", 10),
  JWT_SECRET: "test-session-only-" + crypto.randomUUID(),
  ORIGIN: origin,
};
function fake() {
  const docs = {};
  return {
    collection: () => ({
      doc: (key) => ({
        get: async () => ({
          data: () => docs[key],
          exists: !!docs[key],
          updateTime: 1,
        }),
        create: (x) => (docs[key] = x),
        update: (x) => (docs[key] = x),
      }),
    }),
    runTransaction: (f) =>
      f({ get: (r) => r.get(), set: (r, v) => r.update(v) }),
  };
}
test("fail closed without signing key", () =>
  assert.throws(() => create(fake(), { ...env, JWT_SECRET: "" })));
test("public pages escape text, reject unsafe URLs and omit drafts", () => {
  const data = structuredClone(sample);
  data.projects[0].draft = true;
  data.profile[0].name = "</script><script>alert(1)</script>";
  const d = published(data);
  for (const f of routes(d)) {
    const html = render(d, f, "demo");
    assert(!html.includes(data.profile[0].name));
    assert(!html.includes(data.projects[0].title));
    assert.equal(html.match(/<h1[ >]/g).length, 1);
  }
  for (const link of [
    "javascript:alert(1)",
    "http://unsafe.test",
    "data:text/html,bad",
  ]) {
    data.projects[0].link = link;
    assert.throws(() => validate(data));
  }
});
test("isolated admin session, revision recovery, upload guards and deletion", async (t) => {
  const db = fake(),
    server = create(db, env).listen(0);
  t.after(() => server.close());
  const base = "http://127.0.0.1:" + server.address().port;
  let cookie = "";
  const post = (path, body, originOverride = origin) =>
    fetch(base + "/manage/" + path, {
      method: "POST",
      headers: {
        origin: originOverride,
        cookie,
        "X-Portfolio": "editor",
        ...(body instanceof FormData
          ? {}
          : { "content-type": "application/json" }),
      },
      body: body instanceof FormData ? body : JSON.stringify(body),
    });
  for (const path of [
    "/server.js",
    "/firebase-key.json",
    "/.env",
    "/package.json",
    "/data/portfolio-data.json",
    "/lib/auth.js",
  ])
    assert.equal((await fetch(base + path)).status, 404);
  assert.equal((await fetch(base + "/api/content")).status, 503);
  assert.equal((await post("save", {})).status, 401);
  assert.equal((await fetch(base + "/manage/accounts")).status, 401);
  assert.equal((await post("accounts", {})).status, 401);
  const login = { email: env.ADMIN_EMAIL, password: "only for testing" };
  assert.equal((await post("login", login, "https://bad.test")).status, 403);
  const res = await post("login", login);
  const raw = res.headers.get("set-cookie");
  for (const flag of ["Secure", "HttpOnly", "SameSite=Strict"])
    assert(raw.includes(flag));
  cookie = raw.split(";")[0];
  const data = structuredClone(sample);
  data.blogs[0].draft = true;
  const first = await (await post("save", { data, revision: "" })).json();
  assert(first.revision);
  const pageURL = base + "/api/page/";
  const home = await (await fetch(pageURL + "index.html")).json();
  assert.equal(home.revision, first.revision);
  assert.ok(home.html.includes('id="about"'));
  assert.equal(
    (await fetch(pageURL + "index.html?version=" + first.revision)).status,
    204,
  );
  const draft = "article-" + data.blogs[0].id + ".html";
  assert.equal((await (await fetch(pageURL + draft)).json()).missing, true);
  assert.equal(
    (await (await fetch(pageURL + "admin.html")).json()).missing,
    true,
  );
  for (const path of [
    "/admin/login.html",
    "/admin/login",
    "/admin.html",
    "/dashboard",
  ]) {
    const redirect = await fetch(base + path, { redirect: "manual" });
    assert.equal(redirect.headers.get("location"), "/admin/");
  }
  const directory = () =>
    fetch(base + "/manage/accounts", { headers: { cookie } }).then((r) =>
      r.json(),
    );
  assert.equal((await directory()).groups.length, 2);
  const client = {
    action: "client",
    name: "Private Example Client",
    notes: "Internal reminder for review",
    revision: "",
  };
  assert.equal(
    (await post("accounts", client, "https://bad.test")).status,
    403,
  );
  assert.equal((await post("accounts", client)).status, 200);
  assert.equal((await post("accounts", client)).status, 409);
  assert.equal((await directory()).groups[2].name, client.name);
  for (const path of ["/manage/data", "/api/snapshot", "/api/content", "/"]) {
    const result = await fetch(base + path, { headers: { cookie } });
    assert.equal(result.status, 200);
    const page = await result.text();
    assert(!page.includes(client.name));
    assert(!page.includes(client.notes));
  }
  assert.equal((await post("save", { data, revision: "" })).status, 409);
  assert.equal(
    (await post("save", { data: {}, revision: first.revision })).status,
    400,
  );
  assert.equal(
    (await post("preview", { data, page: "index.html" })).status,
    200,
  );
  const pub = await fetch(base + "/api/content", {
    headers: { origin: "https://other.github.io" },
  });
  assert.notEqual(
    pub.headers.get("access-control-allow-origin"),
    "https://other.github.io",
  );
  assert(pub.headers.has("content-security-policy"));
  assert.equal((await pub.json()).blogs.length, 2);
  data.projects = [];
  const second = await (
    await post("save", { data, revision: first.revision })
  ).json();
  assert.deepEqual(
    (await (await fetch(base + "/api/content")).json()).projects,
    [],
  );
  const previous = await (
    await fetch(base + "/manage/previous", { headers: { cookie } })
  ).json();
  assert.equal(previous.data.projects.length, sample.projects.length);
  assert.equal(
    (await post("save", { revision: second.revision, data: previous.data }))
      .status,
    200,
  );
  const form = new FormData();
  form.append("file", new Blob(["<svg/>"], { type: "image/png" }), "fake.png");
  assert.equal((await post("upload/image", form)).status, 415);
  assert.equal(
    (
      await post("password", {
        current: login.password,
        password: "replacement test password",
      })
    ).status,
    200,
  );
  assert.equal((await post("save", {})).status, 401);
  assert.equal((await post("login", login)).status, 401);
  for (let i = 0; i < 5; i++) await post("login", login);
  assert.equal((await post("login", login)).status, 429);
});
test("pending changes preserve published content and cannot leak", () => {
  const d = structuredClone(sample),
    x = d.projects[0];
  x.pending = { ...x, title: "Private example" };
  assert.equal(published(d).projects[0].title, x.title);
  assert(!JSON.stringify(published(d)).includes("Private example"));
  x.pending.link = "javascript:invalid";
  assert.throws(() => validate(d));
});
test("local Search Console reports filter dates and count project clicks", () => {
  const report = require("../editor/analytics");
  assert.match(
    report(
      "Date,Clicks,Impressions\n2026-01-01,7,25\n2026-01-02,5,10",
      "2026-01-02",
    ).text,
    /^5 Google Search clicks/,
  );
  assert.match(
    report(
      'Top pages,Clicks,Impressions\n"https://example.com/project-one",3,5',
    ).text,
    /3 project clicks/,
  );
  assert.throws(() => report("invalid"));
});
test("read-only comparison retains original rows, zero order and new private records as drafts", () => {
  const source = {
    achievements: [
      { id: "achieve-1", fields: { title: "Private record", order: 0 } },
    ],
    blogs: [],
    certifications: [],
    projects: [],
    content: [],
    skills: [],
  };
  const { data, review } = require("../tools/reconcile").compare(
    source,
    sample,
  );
  assert.equal(data.achievements.at(-1).order, 0);
  assert.deepEqual(published(data), published(sample));
  assert.equal(review.projects.onlyInBaseline.length, 13);
});
test("failed database save, expired cookie and unavailable release fail closed", async (t) => {
  const db = fake();
  db.runTransaction = async () => {
    throw Error("private details");
  };
  const srv = create(db, env, {
    readRelease: async () => {
      throw Error();
    },
  }).listen(0);
  t.after(() => srv.close());
  const base = "http://127.0.0.1:" + srv.address().port;
  const headers = {
    origin,
    "X-Portfolio": "editor",
    "content-type": "application/json",
  };
  const post = (path, body) =>
    fetch(base + "/manage/" + path, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });
  const login = await post("login", {
    email: env.ADMIN_EMAIL,
    password: "only for testing",
  });
  headers.cookie = login.headers.get("set-cookie").split(";")[0];
  const failed = await post("save", { data: sample, revision: "" });
  assert.equal(failed.status, 500);
  assert(!(await failed.text()).includes("private details"));
  assert.equal(
    (await fetch(base + "/manage/release", { headers })).status,
    503,
  );
  headers.cookie =
    "__Host-portfolio=" +
    require("jsonwebtoken").sign({ version: 0 }, env.JWT_SECRET, {
      audience: origin,
      expiresIn: -1,
    });
  assert.equal((await fetch(base + "/manage/data", { headers })).status, 401);
});
