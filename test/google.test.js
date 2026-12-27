const test = require("node:test"),
  assert = require("node:assert/strict");
const { vault, report } = require("../lib/google");
const { reference } = require("../lib/accounts");
test("refresh credentials are encrypted and bound to their private profile", () => {
  const env = { JWT_SECRET: require("node:crypto").randomUUID() };
  const stored = vault(env, "personal", "private-refresh");
  assert(!JSON.stringify(stored).includes("private-refresh"));
  assert.equal(vault(env, "personal", stored), "private-refresh");
  assert.throws(() => vault(env, "bazup", stored));
});
test("reject other channels before reading their metrics", async (t) => {
  const mock = t.mock.method(global, "fetch", async () =>
    Response.json({
      items: [{ id: "other", snippet: { customUrl: "@other" } }],
    }),
  );
  await assert.rejects(
    report(
      { provider: "youtube", ref: "https://youtube.com/@mine" },
      "temporary",
    ),
    /matching/,
  );
  assert.equal(mock.mock.callCount(), 1);
});
test("Search Console checks exact URL-prefix access and sorts actual dates", async (t) => {
  const ref = reference("search", "https://mudassirshah5.github.io/portfolio");
  assert.equal(ref, "https://mudassirshah5.github.io/portfolio/");
  const mock = t.mock.method(global, "fetch", async (url) =>
    url.endsWith("/sites")
      ? Response.json({
          siteEntry: [{ siteUrl: ref, permissionLevel: "siteOwner" }],
        })
      : Response.json({
          rows: [
            { keys: ["2026-01-02"], clicks: 7, impressions: 20 },
            { keys: ["2026-01-01"], clicks: 2, impressions: 10 },
          ],
        }),
  );
  const result = await report({ provider: "search", ref }, "temporary");
  assert.equal(result.rows[0][1], 2);
  assert(mock.mock.calls[1].arguments[0].includes(encodeURIComponent(ref)));
  await assert.rejects(
    report({ provider: "search", ref: "example.com" }, "temporary"),
    /access/,
  );
});
