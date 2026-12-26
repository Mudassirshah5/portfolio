const base = "https://mudassirshah5.github.io/portfolio/";
const api = "https://portfolio-7qpk.onrender.com";
const nav = {
  index: "Home",
  projects: "Projects",
  skills: "Skills",
  certifications: "Certifications",
  blog: "Writing",
  cv: "CV",
};
const detail = (key, x) =>
  (key === "projects" ? "project-" : "article-") + x.id + ".html";
function routes(d) {
  return [
    ...Object.keys(nav).map((n) => n + ".html"),
    ...["projects", "blogs"].flatMap((k) => d[k].map((x) => detail(k, x))),
  ];
}
const e = (s = "") =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const link = (url, text, cls = "") =>
  url ? '<a class="' + cls + '" href="' + e(url) + '">' + e(text) + "</a>" : "";
const p = (s) => (s ? "<p>" + e(s) + "</p>" : "");
function image(url, alt, large = false) {
  if (!url) return "";
  const src = url.startsWith("https://res.cloudinary.com/")
    ? url.replace(
        "/image/upload/",
        "/image/upload/f_auto,q_auto,w_" + (large ? 1200 : 640) + ",c_limit/",
      )
    : url;
  return (
    '<img loading="' +
    (large ? "eager" : "lazy") +
    '" src="' +
    e(src) +
    '" alt="' +
    e(alt) +
    '">'
  );
}
function meta(x, k) {
  return (
    "<small>" +
    [
      x.category || x.issuer,
      x.date,
      x.status,
      k === "blogs"
        ? Math.ceil(x.content.split(/\s+/).length / 210) + " min read"
        : "",
    ]
      .filter(Boolean)
      .map(e)
      .join(" · ") +
    "</small>"
  );
}
function card(k, x) {
  let body = "";
  if (k === "skills")
    body =
      p(x.description) + p(x.proficiency) + link(x.evidence, "View evidence →");
  else if (k === "certifications")
    body =
      p(x.description) +
      p(x.credential) +
      p(x.skills) +
      link(x.image, "Preview certificate →") +
      " " +
      link(x.verificationLink, "Verify →");
  else
    body =
      p(
        x.excerpt || x.subtitle || x.tags?.split(", ").slice(0, 4).join(" · "),
      ) +
      link(
        detail(k, x),
        k === "blogs" ? "Read article →" : "View project →",
        "stretch",
      );
  return (
    '<article data-category="' +
    e(x.category) +
    '">' +
    image(x.image, x.title) +
    "<div>" +
    meta(x, k) +
    "<h3>" +
    e(x.name || x.title) +
    "</h3>" +
    body +
    "</div></article>"
  );
}
const grid = (k, rows) =>
  '<div class="grid">' + rows.map((x) => card(k, x)).join("") + "</div>";
const section = (name, content, url = "") =>
  content
    ? '<section><div class="row"><h2>' +
      e(name) +
      "</h2>" +
      link(url, "View all →") +
      "</div>" +
      content +
      "</section>"
    : "";
const timeline = (rows) =>
  rows
    .map(
      (x) =>
        '<div class="entry">' +
        meta(x) +
        "<h3>" +
        e(x.title) +
        "</h3><strong>" +
        e(x.organization) +
        "</strong>" +
        p(x.description) +
        link(x.link, "Details →") +
        "</div>",
    )
    .join("");
function render(d, file, revision) {
  d = {
    ...d,
    skills: d.skills.map((x) =>
      x.evidence?.startsWith("project-") &&
      !d.projects.some((r) => detail("projects", r) === x.evidence)
        ? { ...x, evidence: "" }
        : x,
    ),
  };
  const key = file.replace(".html", ""),
    s = d.profile[0],
    cv = d.cv[0];
  const k = key.startsWith("article-")
    ? "blogs"
    : key.startsWith("project-")
      ? "projects"
      : null;
  const item = k && d[k].find((x) => detail(k, x) === file);
  const title = item?.title || nav[key],
    url = base + (key === "index" ? "" : file);
  const description = (
    item?.excerpt ||
    item?.description ||
    {
      index: s.description,
      projects:
        "Selected work in SQL, computer vision, business and entrepreneurship.",
      skills: "Explore skills and supporting projects by discipline.",
      certifications: "Credentials, issuers and verification links.",
      blog: "Notes on building businesses, technology and learning.",
      cv: "Education, professional experience, skills and selected work.",
    }[key] ||
    s.intro ||
    ""
  ).slice(0, 170);
  const photo = new URL(
    item?.image || s.photo || "assets/images/favicon.png",
    base,
  ).href;
  const social = [
    "linkedin",
    "github",
    "instagram",
    "facebook",
    "twitter",
    "youtube",
  ]
    .map((n) =>
      link(
        s[n],
        { linkedin: "LinkedIn", github: "GitHub", youtube: "YouTube" }[n] ||
          n[0].toUpperCase() + n.slice(1),
      ),
    )
    .join(" ");
  const contact =
    link("mailto:" + s.email, s.email) +
    " " +
    link("https://wa.me/" + s.whatsapp, "WhatsApp →");
  const featured = (k) =>
    d[k].some((x) => x.featured === "yes")
      ? d[k].filter((x) => x.featured === "yes")
      : d[k].slice(0, 3);
  const visible = (n) =>
    !(s.hidden || "")
      .split(",")
      .map((x) => x.trim())
      .includes(n);
  let body = "";
  if (key === "index") {
    const parts = s.name.split(" "),
      last = parts.pop();
    body = `<div class="hero"><div><small class="available">${e(s.availability)}</small><h1>${e(parts.join(" "))} <em>${e(last)}</em></h1><strong>${e(s.title)}</strong>${p(s.intro)}<div class="actions">${link("projects.html", "Explore my work →", "btn")}${link("cv.html", "View CV", "btn secondary")}</div><div class="social">${link(s.linkedin, "LinkedIn →")} ${link(s.github, "GitHub →")}</div></div>${image(s.photo, s.name, true)}</div>${p(s.announcement)}`;
    if (visible("projects") && d.projects.length)
      body += section(
        "Selected projects",
        grid("projects", featured("projects")),
        "projects.html",
      );
    if (visible("skills"))
      body += section(
        "Capabilities",
        [...new Set(d.skills.map((x) => x.category))]
          .map((c) =>
            link("skills.html?category=" + encodeURIComponent(c), c, "pill"),
          )
          .join(""),
        "skills.html",
      );
    if (visible("experience"))
      body +=
        section("Experience", timeline(d.experience.slice(0, 2)), "cv.html") +
        section("Achievements", timeline(d.achievements));
    if (visible("about")) body += section("About me", p(s.about));
    if (visible("certifications") && d.certifications.length)
      body += section(
        "Selected certifications",
        grid("certifications", featured("certifications")),
        "certifications.html",
      );
    if (visible("blogs") && d.blogs.length)
      body += section(
        "Latest writing",
        grid("blogs", d.blogs.slice(0, 3)),
        "blog.html",
      );
    body += `<section id="contact"><h2>Get in touch</h2><div class="social">${contact}</div><form data-email="${e(s.email)}"><label>Inquiry<select name="topic">${["Internship", "Employment", "Project", "Collaboration", "General inquiry"].map((t) => "<option>" + t + "</option>").join("")}</select></label><label>Message<textarea required maxlength="1200" name="message"></textarea></label><button>Open email app →</button><output>Send the message from your email app.</output></form></section>`;
  } else if (item) {
    const list = k === "blogs" ? "blog.html" : "projects.html";
    body =
      '<div class="reading">' +
      link(list, "← All " + (k === "blogs" ? "articles" : "projects")) +
      "<h1>" +
      e(title) +
      "</h1>" +
      meta(item, k) +
      p(item.subtitle) +
      image(item.image, title, true) +
      p(item.content || item.description);
    for (const n of [
      "problem",
      "objective",
      "role",
      "tools",
      "process",
      "results",
      "challenges",
      "lessons",
    ])
      if (item[n]) body += section(n[0].toUpperCase() + n.slice(1), p(item[n]));
    body +=
      p(item.tags) +
      '<div class="actions">' +
      link(
        item.link,
        item.link?.includes("github.com/") ? "GitHub →" : "Visit site →",
      ) +
      link(item.demo, "Demo →") +
      link(item.proof_url, "Supporting document →") +
      '<button id="share">Share</button></div></div>';
    const related = d[k]
      .filter((x) => x !== item)
      .sort(
        (a, b) =>
          Number(b.category === item.category) -
          Number(a.category === item.category),
      )
      .slice(0, 3);
    if (related.length)
      body += section(
        "More " + (k === "blogs" ? "writing" : "projects"),
        grid(k, related),
      );
  } else if (key === "cv") {
    body =
      '<div class="reading cv"><h1>' +
      e(s.name) +
      "</h1>" +
      contact +
      p(s.description) +
      '<div class="actions">' +
      link(cv?.url, "Download CV →", "btn") +
      '<button id="print">Print / Save PDF</button><button id="ats">Download text CV</button></div>' +
      p(cv?.updatedAt ? "Document updated " + cv.updatedAt.slice(0, 10) : "");
    for (const n of ["experience", "internships", "education", "achievements"])
      body += section(n[0].toUpperCase() + n.slice(1), timeline(d[n]));
    body +=
      section(
        "Projects",
        timeline(
          featured("projects").map((x) => ({
            ...x,
            description: x.subtitle || x.tags,
            link: detail("projects", x),
          })),
        ),
      ) +
      section("Skills", p(d.skills.map((x) => x.name).join(", "))) +
      section(
        "Certifications",
        p(
          d.certifications
            .map((x) => [x.title, x.issuer].join(" — "))
            .join("\n"),
        ),
      ) +
      section("Languages", p(s.languages)) +
      section("Interests", p(s.interests)) +
      "</div>";
  } else {
    const type = key === "blog" ? "blogs" : key,
      rows = d[type];
    body = "<h1>" + title + " <sup>" + rows.length + "</sup></h1>";
    if (["projects", "skills"].includes(key))
      body +=
        '<label>Filter by category<select id="filter"><option value="">All categories</option>' +
        [...new Set(rows.map((x) => x.category).filter(Boolean))]
          .map((c) => "<option>" + e(c) + "</option>")
          .join("") +
        "</select></label>";
    body += grid(type, rows);
  }
  const person = {
    "@type": "Person",
    name: s.name,
    url: base,
    image: s.photo ? new URL(s.photo, base).href : undefined,
    sameAs: [s.linkedin, s.github].filter(Boolean),
  };
  const schema = {
    "@context": "https://schema.org",
    url,
    name: title,
    description,
    image: photo,
    ...(key === "index"
      ? { "@type": "ProfilePage", mainEntity: person }
      : k
        ? {
            "@type": k === "blogs" ? "BlogPosting" : "CreativeWork",
            headline: title,
            author: person,
          }
        : { "@type": "WebPage" }),
  };
  const heading =
    (key === "index" ? s.title || "Portfolio" : title) + " · " + s.name;
  return `<!doctype html><html lang="en" data-version="${e(revision)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${e(heading)}</title><meta name="description" content="${e(description)}"><link rel="canonical" href="${url}"><link rel="icon" href="assets/images/favicon.png"><meta property="og:title" content="${e(heading)}"><meta property="og:description" content="${e(description)}"><meta property="og:image" content="${e(photo)}"><meta property="og:url" content="${url}"><meta property="og:type" content="${k === "blogs" ? "article" : "website"}"><script type="application/ld+json">${JSON.stringify(schema).replaceAll("<", "\\u003c")}</script><link rel="stylesheet" href="style.css"><script defer src="site.js"></script></head><body><a class="skip" href="#main">Skip to content</a><header><a class="logo" href="index.html">MMS<span>.</span></a><button id="menu" aria-expanded="false" aria-controls="nav">Menu</button><nav id="nav">${Object.entries(
    nav,
  )
    .map(
      ([n, t]) =>
        "<a " +
        (key === n ? 'aria-current="page"' : "") +
        ' href="' +
        n +
        '.html">' +
        t +
        "</a>",
    )
    .join(
      "",
    )}<a href="index.html#contact">Contact</a></nav><button id="theme" aria-label="Toggle dark mode">◐</button></header><main id="main">${body}</main><footer>${e(s.footer || "© " + s.name)}<div class="social">${social}</div></footer></body></html>`;
}
module.exports = { render, routes, base, api };
