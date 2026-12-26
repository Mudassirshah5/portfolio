const test = require("node:test"),
  assert = require("node:assert/strict");
const { initial, change, reference } = require("../lib/accounts");
test("save public references and reject video links and unintended hosts", () => {
  assert.equal(
    reference("youtube", "https://www.youtube.com/@Example?si=ignored"),
    "https://youtube.com/@Example",
  );
  for (const value of [
    "https://youtube.com/watch?v=abcd",
    "https://youtube.com/shorts/abcd",
    "https://youtube.com.example.org/@example",
    "https://user:password@youtube.com/@example",
    "someone@example.org",
    "https://youtube.com/",
  ])
    assert.throws(() => reference("youtube", value));
  assert.throws(() => reference(["youtube"], "@example"));
  assert.equal(reference("analytics", "123456"), "123456");
  assert.equal(reference("search", "https://Example.org/"), "example.org");
});
test("profiles own their entries independently and clients must be empty before removal", () => {
  const start = initial();
  let d = change(start, { action: "client", name: "Example" });
  const group = d.groups[2].id;
  const add = { action: "save", provider: "youtube", ref: "@example" };
  for (const g of d.groups) d = change(d, { ...add, group: g.id });
  assert.equal(start.groups.length, 2);
  assert.throws(() => change(d, { ...add, group }));
  assert.throws(() => change(d, { action: "removeClient", group }));
  const item = d.groups[2].items[0].id;
  assert.throws(() => change(d, { action: "remove", item, group: "personal" }));
  d = change(d, { action: "remove", item, group });
  d = change(d, { action: "removeClient", group });
  assert.deepEqual(
    d.groups.map((g) => g.items.length),
    [1, 1],
  );
  assert.throws(() =>
    change(start, { action: "removeClient", group: "bazup" }),
  );
  assert.throws(() => change(start, { action: "client", name: "personal" }));
});
test("client details and labels stay scoped and survive legacy edits", () => {
  let d = change(initial(), {
    action: "client",
    name: "Acme",
    stage: "Prospect",
    notes: "  Plan review  ",
  });
  const group = d.groups[2].id;
  d = change(d, { action: "rename", group, name: "Studio" });
  assert.equal(d.groups[2].notes, "Plan review");
  assert.equal(d.groups[2].stage, "Prospect");
  assert(!d.groups[0].notes);
  const save = { action: "save", group, ref: "@demo", provider: "youtube" };
  d = change(d, { ...save, label: "Main" });
  const item = d.groups[2].items[0].id;
  d = change(d, { ...save, item, ref: "@other" });
  assert.equal(d.groups[2].items[0].label, "Main");
  d = change(d, {
    action: "rename",
    group,
    name: "Studio",
    stage: "Paused",
    notes: "",
  });
  assert.equal(d.groups[2].notes, "");
  assert.equal(d.groups[2].stage, "Paused");
  assert.throws(() => change(d, { ...save, item, label: "x".repeat(49) }));
  for (const body of [
    { stage: "Invalid" },
    { notes: "n".repeat(751) },
    { notes: {} },
  ])
    assert.throws(() =>
      change(d, { action: "client", name: "Other", ...body }),
    );
});
