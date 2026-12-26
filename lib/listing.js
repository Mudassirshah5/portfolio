module.exports = function listing(type, rows, title, grid, e) {
  const categories = [
    ...new Set(rows.map((x) => x.category || x.issuer).filter(Boolean)),
  ];
  const labels = {
    projects: "Explore ventures, client work and research by topic or tool.",
    skills: "Explore capabilities and follow the links to supporting work.",
    certifications: "Browse credentials by issuer or search for a topic.",
    blogs: "Essays on entrepreneurship, business and technology.",
  };
  return `<div class="listing-head"><div><h1>${e(title)} <sup>${rows.length}</sup></h1><p>${labels[type]}</p></div>
 <label class="query" hidden>Search<input type="search" maxlength="120" id="search" placeholder="Search ${type === "blogs" ? "articles" : type}"></label></div><div class="tools" hidden>
 <div role="group" aria-label="Filter by category" class="filters">
 ${["", ...categories].map((c) => `<button data-filter="${e(c)}" aria-pressed="${!c}">${e(c || "All") + " · " + (c ? rows.filter((r) => (r.category || r.issuer) === c).length : rows.length)}</button>`).join("")}</div><div class="results-bar">${type === "projects" ? '<label>Status<select id="projectStatus"><option value="">Any status</option>' + [...new Set(rows.map((r) => r.status).filter(Boolean))].map((status) => "<option>" + e(status) + "</option>").join("") + '</select></label><label>Order<select id="sortProjects"><option value="">Portfolio order</option><option value="featured">Featured first</option><option value="az">A to Z</option></select></label>' : ""}<button type="button" class="secondary" id="resetSearch">Clear filters</button><output id="total" aria-live="polite"></output></div></div><h2 class="sr-only">All ${e(title)}</h2>${grid(type, rows)}`;
};
