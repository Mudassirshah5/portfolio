// Only use the published records passed to the page renderer.
module.exports = function highlights(data, escape, visible) {
  const items = [];
  const distinct = (values) =>
    new Set(
      values
        .filter(Boolean)
        .map((value) => value.trim())
        .filter(Boolean),
    );
  if (visible("skills") && data.skills.length)
    items.push({
      value: data.skills.length,
      label: "Practical skills",
      detail: "Explore capabilities",
      href: "skills.html",
      icon: "M4 6h16M4 12h16M4 18h16M8 4v4M16 10v4M10 16v4",
    });
  const categories = distinct(data.projects.map((row) => row.category));
  if (visible("projects") && data.projects.length)
    items.push({
      value: data.projects.length,
      label:
        data.projects.length === 1 ? "Portfolio project" : "Portfolio projects",
      detail:
        categories.size > 1
          ? "Across " + categories.size + " categories"
          : "Explore my work",
      href: "projects.html",
      icon: "M3 7V5a1 1 0 0 1 1-1h6l2 3h8a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Zm0 3h18",
    });
  if (visible("certifications") && data.certifications.length)
    items.push({
      value: data.certifications.length,
      label:
        data.certifications.length === 1 ? "Certification" : "Certifications",
      detail: "View credentials",
      href: "certifications.html",
      icon: "M19 9a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM8 15l-1 7 5-3 5 3-1-7M9 9l2 2 4-4",
    });
  if (!items.length) return "";
  return `<div role="group" class="counts" id="highlights" aria-label="Business and portfolio highlights">${items
    .map(
      ({ value, suffix = "", label, detail, href, icon }) =>
        `<a href="${href}"><span class="stat-top"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="${icon}"/></svg><b><span data-count="${value}">${value}</span>${suffix}</b><i aria-hidden="true">↗</i></span><strong>${label}</strong><small>${escape(detail)}</small></a>`,
    )
    .join("")}</div>`;
};
