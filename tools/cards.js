// Optional local maintenance step. Recreate small project previews from the
// owner's original media backup without sending files to a third party.
const fs = require("node:fs");
const path = require("node:path");
const sharp = require("sharp");
const images = require("../lib/thumbnails.json");

async function cards(root) {
  const records = JSON.parse(
    fs.readFileSync(path.join(root, "media-index.json")),
  );
  const files = {};
  for (const [url, target] of Object.entries(images)) {
    if (!url.includes("/portfolio/projects/")) continue;
    const original = records.find((record) => record.url === url);
    if (!original?.file) throw Error("Missing original for " + target);
    const small = target.replace(".webp", "-card.webp");
    await sharp(path.join(root, original.file))
      .rotate()
      .resize({ width: 580, withoutEnlargement: true })
      .webp({ quality: 75 })
      .toFile(path.join("public", small));
    files[target] = small;
  }
  fs.writeFileSync("lib/cards.json", JSON.stringify(files, null, 2) + "\n");
}
cards(process.argv[2]);
