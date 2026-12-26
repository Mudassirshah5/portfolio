const fs = require("node:fs");
const { base } = require("../lib/render");
const { revision } = require("../dist/release.json");
async function decide() {
  let publish = true;
  if (process.env.GITHUB_EVENT_NAME === "schedule") {
    const url = new URL("release.json", base);
    url.searchParams.set("check", Date.now());
    const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
    if (res.ok) publish = (await res.json()).revision !== revision;
  }
  fs.appendFileSync(process.env.GITHUB_OUTPUT, "publish=" + publish + "\n");
  console.log(
    publish
      ? "Publishing approved snapshot"
      : "Public revision already current",
  );
}
decide();
