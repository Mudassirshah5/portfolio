const { randomUUID } = require("node:crypto");
const { validate } = require("./content");

// Seed only a missing revision. Never replace editor changes or legacy records.
module.exports = async function initialize(db) {
  const site = db.collection("portfolioRevision").doc("site");
  await db.runTransaction(async (tx) => {
    if ((await tx.get(site)).exists) return;
    const data = require("../data/portfolio-data.json");
    validate(data);
    const revision = randomUUID();
    tx.create(site, {
      data,
      revision,
      publicRevision: revision,
      updatedAt: new Date().toISOString(),
    });
  });
};
