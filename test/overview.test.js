const test = require("node:test"),
  assert = require("node:assert/strict");
const view = require("../editor/overview");
const { inspect } = require("../tools/seo-health");
const { render, base } = require("../lib/render");
const data = require("../lib/content").published(
  require("../data/portfolio-data.json"),
);
test("overview aligns 28 days and excludes provisional dates", () => {
  const r = view.span({ days: 28 });
  assert.equal(Date.parse(r.end) - Date.parse(r.start), 27 * 86400000);
  assert.throws(() =>
    view.span({ days: "custom", start: "2024-01-02", end: "2024-01-01" }),
  );
});
test("weighted search CTR and recommendation changes", () => {
  const d = {
    search: true,
    rows: [
      ["a", 1, 10],
      ["b", 1, 90],
    ],
    groups: { query: [[["alpha", 1, 90, 7]], [["alpha", 2, 90, 4]]] },
  };
  const s = view.summarize({ provider: "search" }, d);
  assert.equal(s.metrics[2][1], "2%");
  assert.equal(s.tips.length, 2);
  d.groups.query[0][0] = ["alpha", 18, 90, 3];
  assert(!view.suggestions(d).join("").includes("alpha"));
  d.rows = [];
  assert.equal(view.summarize({ provider: "search" }, d).metrics[0][1], "—");
});
test("one failed connection does not hide another and stale requests stop", async () => {
  const results = await view.collect(
    [{ id: "first" }, { id: "second" }],
    async (i) => {
      if (i.id === "first") throw Error("expired");
      return { ga4: true, summary: [14, 20, 40, 6], daily: [], contacts: 7 };
    },
    () => true,
  );
  assert.equal(results[0].error, "expired");
  assert.equal(results[1].metrics[3][1], "50%");
  assert.deepEqual(
    await view.collect(
      [{ id: "different" }],
      () => assert.fail(),
      () => false,
    ),
    [],
  );
});
test("live audit rejects missing metadata and robots exclusions", () => {
  const html = render(data, "index.html", "test");
  assert(inspect(base, html).title);
  assert.throws(() => inspect(base, html.replace("canonical", "broken")));
  assert.throws(() =>
    inspect(base, html + '<meta name="robots" content="noindex">'),
  );
  assert.match(html, /decoding="async" width="\d+" height="\d+"/);
});
test("expired authorizations do not leak credentials and account selection is scoped", async (t) => {
  const { mount, vault } = require("../lib/google");
  const env = {
    JWT_SECRET: require("node:crypto").randomUUID(),
    GOOGLE_CLIENT_ID: "demo.apps.googleusercontent.com",
    GOOGLE_CLIENT_SECRET: "private",
  };
  const id = "account",
    group = "me",
    ref = "123",
    provider = "analytics",
    identity = JSON.stringify([group, id, provider, ref]);
  const snapshot = (data) => ({ get: async () => ({ data: () => data }) });
  const doc = snapshot({
    ...vault(env, identity, "refresh-demo"),
    property: ref,
  });
  const dir = {
    ...snapshot({
      groups: [{ id: group, items: [{ id, ref, provider, connected: true }] }],
    }),
    collection: () => ({ doc: () => doc }),
  };
  let read;
  mount({ post: (p, m, h) => (read = h) }, {}, { doc: () => dir }, env);
  const fn = t.mock.method(global, "fetch", async () =>
    Response.json(
      { error: "invalid_grant", error_description: "private" },
      { status: 400 },
    ),
  );
  let result;
  const res = {
    set() {},
    status() {
      return this;
    },
    json(v) {
      result = v;
    },
  };
  await read({ body: { action: "read", group: "other", id } }, res);
  assert.equal(fn.mock.callCount(), 0);
  await read({ body: { action: "read", group, id } }, res);
  assert.match(result.message, /expired/);
  assert(!JSON.stringify(result).includes("private"));
});
