// Best-effort counters per running instance. No visitor identifiers or persistent writes.
const { limit } = require("./auth");
module.exports = function metrics(app) {
  const days = new Map();
  app.post(
    "/events",
    limit(60, 60000),
    require("express").text({ limit: "1kb" }),
    (req, res) => {
      if (
        req.get("Origin") !== "https://mudassirshah5.github.io" ||
        typeof req.body !== "string"
      )
        return res.sendStatus(403);
      const event = req.body;
      if (
        !/^(?:view:(?:index|skills|projects|certifications|blog|cv|(?:article|project)-[a-zA-Z0-9_-]{1,80}):(mobile|desktop):(direct|internal|external)|contact|download)$/.test(
          event,
        )
      )
        return res.sendStatus(400);
      const day = new Date().toISOString().slice(0, 10);
      if (!days.has(day)) days.set(day, new Map());
      if (days.size > 30) days.delete(days.keys().next().value);
      const counts = days.get(day);
      if (counts.size < 600 || counts.has(event))
        counts.set(event, (counts.get(event) || 0) + 1);
      res.sendStatus(204);
    },
  );
  app.get("/manage/activity", (req, res) =>
    res.json([...days].map(([day, counts]) => [day, [...counts]])),
  );
};
