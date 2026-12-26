const test = require("node:test");
const assert = require("node:assert/strict");
const initialize = require("../lib/initialize");
test("first launch seeds only the new document and never overwrites edits", async () => {
  let value;
  const ref = "portfolioRevision/site";
  const db = {
    collection: (path) => ({ doc: (id) => path + "/" + id }),
    runTransaction: (fn) =>
      fn({
        get: (key) => ({ exists: key === ref && Boolean(value) }),
        create: (key, data) => {
          assert.equal(key, ref);
          assert.equal(value, undefined);
          value = data;
        },
      }),
  };
  await initialize(db);
  assert.equal(value.data.projects.length, 13);
  value = { revision: "edited" };
  await initialize(db);
  assert.equal(value.revision, "edited");
});
