const test = require("node:test"),
  assert = require("node:assert/strict"),
  publish = require("../lib/publish");
test("optional dispatch sends only the main branch on public changes", async (t) => {
  const mock = t.mock.method(global, "fetch", async () => ({ ok: true }));
  const env = { PAGES_DISPATCH_TOKEN: "test" },
    state = { revision: "approved", publicRevision: "approved" };
  await publish({}, state);
  await publish(env, { ...state, revision: "draft" });
  assert.equal(mock.mock.callCount(), 0);
  await publish(env, state);
  assert.equal(mock.mock.callCount(), 1);
  const [url, opts] = mock.mock.calls[0].arguments;
  assert.equal(new URL(url).hostname, "api.github.com");
  assert.deepEqual(JSON.parse(opts.body), { ref: "main" });
});
