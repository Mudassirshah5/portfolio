const base = "https://mudassirshah5.github.io/portfolio/";
const api = "https://portfolio-7qpk.onrender.com";
const nav = {
  index: "Home",
  projects: "Projects",
  skills: "Skills",
  certifications: "Certifications",
  blog: "Blog",
  cv: "CV",
};
const detail = (key, x) =>
  (key === "projects" ? "project-" : "article-") + x.id + ".html";
function routes(d) {
  return [
    ...Object.keys(nav).map((n) => n + ".html"),
    "privacy.html",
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
function image(url, alt, large = false, card = false) {
  if (!url) return "";
  url = require("./thumbnails.json")[url] || url;
  if (card) url = require("./cards.json")[url] || url;
  const src = url.startsWith("https://res.cloudinary.com/")
    ? url.replace(
        "/image/upload/",
        "/image/upload/f_auto,q_auto,w_" + (large ? 1200 : 640) + ",c_limit/",
      )
    : url;
  const size = require("./image-sizes.json")[src];
  const dimensions = size ? ` width="${size[0]}" height="${size[1]}"` : "";
  return (
    '<img decoding="async"' + dimensions + (large ? ' fetchpriority="high"' : '') + ' loading="' +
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
function cover(x) {
  const art = { "blog-1": "dawn", "blog-2": "steps", "blog-3": "signals" }[
    x.id
  ];
  return x.image || (art ? "assets/images/" + art + ".svg" : "");
}
const tagsFor = (x) => [
  ...new Set(
    (x.tools || x.tags || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  ),
];
function projectCard(x) {
  const url = detail("projects", x),
    tags = tagsFor(x).slice(0, 3);
  const summary = x.subtitle || x.description?.split(". ")[0] || "";
  const keywords = [
    x.tools,
    x.tags,
    x.description,
    x.problem,
    x.results,
    x.role,
    x.process,
    x.lessons,
  ]
    .filter(Boolean)
    .join(" ");
  const imageOrArt =
    image(x.image, x.title, false, true) ||
    `<div class="project-art" aria-hidden="true"><span>${e(x.title.split(" — ")[0])}</span></div>`;
  return `<article class="project-card" id="${e(x.id)}" data-category="${e(x.category)}" data-keywords="${e(keywords)}" data-state="${e(x.status || "")}" data-featured="${x.featured === "yes"}">
 ${imageOrArt}
 <div><div class="project-meta"><small>${e(x.category)}</small>${x.status ? "<span>" + e(x.status) + "</span>" : ""}</div>
 <h3>${link(url, x.title, "stretch")}</h3>${p(summary)}
 <div class="tag-list">${tags.map((tag) => "<span>" + e(tag) + "</span>").join("")}</div>
 <div class="project-links"><span aria-hidden="true">View project →</span>
 <button type="button" class="peek secondary" hidden aria-haspopup="dialog" aria-label="Quick view · ${e(x.title)}">Quick view</button></div>
 <template><small>${e(x.category)} ${e(x.date)}</small><h2 id="peek-title">${e(x.title)}</h2>${image(x.image, x.title, true)}${p(x.description)}${x.results ? "<strong>Key finding</strong>" + p(x.results.split("\n")[0]) : ""}${link(url, "Open full project →", "btn")}</template>
 </div></article>`;
}
function writing(text) {
  return text
    .split(/\n\s*\n/)
    .map((part) => {
      const lines = part.trim().split("\n");
      const heading = lines[0].startsWith("### ")
        ? "<h2>" + e(lines.shift().slice(4)) + "</h2>"
        : "";
      return heading + p(lines.join("\n").trim());
    })
    .join("");
}
function card(k, x) {
  if (k === "projects") return projectCard(x);
  let body = "";
  if (k === "skills")
    body =
      p(x.description) + p(x.proficiency) + link(x.evidence, "View evidence →");
  else if (k === "certifications")
    body =
      p(x.description) +
      p(x.credential) +
      p(x.skills) +
      link(x.image, "Preview certificate →", "certificate") +
      " " +
      link(x.verificationLink, "Verify →");
  else
    body =
      p(
        x.excerpt || x.subtitle || x.tags?.split(", ").slice(0, 4).join(" · "),
      ) +
      '<span aria-hidden="true">Read article →</span>';
  return (
    '<article id="' +
    e(x.id) +
    '" data-category="' +
    e(x.category || x.issuer) +
    '">' +
    image(k === "blogs" ? cover(x) : x.image, x.title, false, true) +
    "<div>" +
    (k === "skills"
      ? '<span class="skill-symbol" aria-hidden="true">' +
        e((x.name || "").slice(0, 2).toUpperCase()) +
        "</span>"
      : "") +
    meta(x, k) +
    "<h3>" +
    (k === "blogs" ? link(detail(k, x), x.title, "stretch") : e(x.name || x.title)) +
    "</h3>" +
    body.replace(
      /<a ([^>]+)>([^<]+)<\/a>/g,
      (_, attrs, text) =>
        "<a " +
        attrs +
        ' aria-label="' +
        text +
        " · " +
        (k === "blogs" ? link(detail(k, x), x.title, "stretch") : e(x.name || x.title)) +
        '">' +
        text +
        "</a>",
    ) +
    "</div></article>"
  );
}
const grid = (k, rows) =>
  rows.length
    ? '<div class="grid ' +
      k +
      '">' +
      rows.map((x) => card(k, x)).join("") +
      "</div>"
    : "<p>No entries published yet.</p>";
const section = (name, content, url = "", more = "View all →") =>
  content
    ? '<section><div class="row"><h2>' +
      e(name) +
      "</h2>" +
      link(url, more, "all") +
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
      (x.evidence?.startsWith("project-") &&
        !d.projects.some((r) => detail("projects", r) === x.evidence)) ||
      (x.evidence?.startsWith("certifications.html#") &&
        !d.certifications.some(
          (r) => x.evidence === "certifications.html#" + r.id,
        )) ||
      (x.evidence?.startsWith("cv.html#") &&
        !["experience", "internships", "education", "achievements"].some(
          (k) => x.evidence === "cv.html#" + k && d[k].length,
        ))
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
  const company = d.projects.find(
    (project) => project.id === "proj-1" && /BazUp Media/i.test(project.title),
  );
  const item = k && d[k].find((x) => detail(k, x) === file);
  const title = key === "privacy" ? "Privacy policy" : item?.title || nav[key],
    url = base + (key === "index" ? "" : file);
  const summary = (
    item?.excerpt ||
    item?.description ||
    {
      index: s.description,
      privacy: "How the BazUp Media Analytics Dashboard and portfolio handle Google account access, cookies, contact messages, reports and deletion requests.",
      projects:
        `Explore ${s.name}’s projects in SQL sales analysis, computer vision, software development and entrepreneurship. See the methods and results behind each project.`,
      skills: `See how ${s.name} applies data analysis, programming and digital marketing skills through portfolio projects and credentials.`,
      certifications: `Browse ${s.name}’s certificates by issuer, see the skills covered and follow available credential verification links.`,
      blog: `Read ${s.name}’s notes on starting a business in Pakistan, testing a minimum viable product and using AI to automate repetitive work.`,
      cv: `Review ${s.name}’s CV, including economics education, work experience, internships, achievements and selected projects.`,
    }[key] ||
    s.intro ||
    ""
  ).replace(/\s+/g, " ").trim();
  const description = summary.length <= 170 ? summary :
    summary.match(/^.{85,166}[.!?](?= |$)/u)?.[0] ||
    summary.slice(0, 166).replace(/\s+\S*$/, "") + "…";
  const parent = k === "blogs" ? "blog" : "projects";
  const defaultCard =
    s.photo === "assets/images/profile.jpeg" &&
    s.name === "Muhammad Mudassir Shah" &&
    s.title === "Economics. Data. Entrepreneurship.";
  const photo = new URL(
    item?.image ||
      (defaultCard ? "assets/images/share.jpg" : s.photo) ||
      "assets/images/favicon.png",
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
    body = require("./hero")(s, d, { e, image, link, p, visible });
    const studio =
      company && visible("projects")
        ? `<section id="studio"><div><small class="eyebrow">My company</small><h2>${e(company.title)}</h2>${p(company.subtitle)}</div><div>${p(company.description)}<div class="actions">${link(detail("projects", company), "Explore BazUp Media →", "btn")}${link("#contact", "Discuss a partnership →")}</div></div></section>`
        : "";
    if (visible("projects") && d.projects.length)
      body += section(
        "Selected projects",
        grid("projects", featured("projects")),
        "projects.html",
      );
    body += studio;
    if (visible("skills"))
      body += section(
        "Capabilities",
        [...new Set(d.skills.map((x) => x.category))]
          .filter(Boolean)
          .map((c) => {
            const count = d.skills.filter((x) => x.category === c).length;
            return (
              '<a class="discipline" href="skills.html?category=' +
              encodeURIComponent(c) +
              '"><span>' +
              e(c) +
              "</span><small>" +
              count +
              (count === 1 ? " skill" : " skills") +
              '</small><meter aria-label="Skills in this category" value="' +
              count +
              '" max="' +
              d.skills.length +
              '"></meter></a>'
            );
          })
          .join(""),
        "skills.html",
        "View all " + d.skills.length + " →",
      );
    if (visible("experience")) {
      const highlights = d.achievements.filter((x) => x.id !== "search-plan");
      body +=
        section(
          "Experience",
          timeline(
            d.experience
              .filter((x) => /present|current/i.test(x.date || ""))
              .slice(0, 2),
          ),
          "cv.html#experience",
          "Full timeline →",
        ) +
        section(
          "Education & training",
          timeline(d.education.slice(0, 2)),
          "cv.html#education",
          "Education history →",
        );
      if (highlights.length) body += section("Achievements", timeline(highlights));
    }
    if (visible("about") && s.about)
      body += section(
        "About me",
        "<div>" + writing(s.about) + "</div>",
      ).replace("<section>", '<section id="about">');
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
        "View all " + d.blogs.length + " →",
      );
    body += `<section id="contact"><div><small class="eyebrow">Contact</small><h2>Let’s work <em>together.</em></h2><p>Have a partnership in mind for BazUp Media or an idea for a new venture? Tell me what you’re building and how we could work together.</p><div class="social">${contact}</div></div><form hidden id="inquiry" data-api="${api}" data-whatsapp="${e(s.whatsapp)}" data-email="${e(s.email)}">
<div class="form-pair"><label>Your name<input name="sender" required autocomplete="name" maxlength="90"></label><label>Email<input type="email" name="email" required autocomplete="email" maxlength="254"></label></div>
<div class="form-pair"><label>Phone (optional)<input name="phone" type="tel" autocomplete="tel" maxlength="30"></label><label>Subject<input name="subject" required maxlength="140" list="topics" placeholder="What’s on your mind?"></label></div>
<datalist id="topics">${["Business partnership", "Collaboration", "BazUp Media · Software or website", "BazUp Media · Marketing or social media", "Content creation", "Startup idea"].map((t) => "<option>" + t + "</option>").join("")}</datalist>
<label hidden>Leave blank<input name="website" autocomplete="off" tabindex="-1"></label>
<label>Message<textarea required minlength="10" maxlength="3000" rows="5" name="message" placeholder="Tell me about your idea, goals and timeline."></textarea></label>
<small>Messages are saved privately and forwarded to my email. Please leave out passwords and sensitive details.</small>
<div class="actions"><button type="submit">Send message →</button><button type="button" class="secondary" value="wa">WhatsApp ↗</button><button type="button" class="secondary" value="mail">Email app ↗</button></div><output role="status"></output></form>
</section>`;
  } else if (item) {
    const list = k === "blogs" ? "blog.html" : "projects.html";
    body =
      '<div class="reading">' +
      '<div class="trail" role="navigation" aria-label="Breadcrumb">' +
      link("./", "Home") + " / " + link(list, nav[parent]) +
      ' / <span>' + e(title) + "</span></div>" +
      "<h1>" +
      e(title) +
      "</h1>" +
      meta(item, k) +
      p(item.subtitle) +
      image(k === "blogs" ? cover(item) : item.image, title, true) +
      (item.content ? writing(item.content) : writing(item.description || "")) +
      (item.gallery || "")
        .split(/\s+/)
        .filter(Boolean)
        .map((url, i) => image(url, title + " · " + (i + 1)))
        .join("");
    const parts = {
      problem: "The problem",
      objective: "Goal",
      role: "My role",
      process: "How I approached it",
      challenges: "Challenges",
      results: "Results",
      lessons: "What I learned",
      tools: "Tools & methods",
    };
    for (const [key, label] of Object.entries(parts))
      if (item[key])
        body += section(
          label,
          key === "tools"
            ? '<div class="tag-list">' +
                tagsFor(item)
                  .map((t) => "<span>" + e(t) + "</span>")
                  .join("") +
                "</div>"
            : writing(item[key]),
        );
    body +=
      p(item.tools === item.tags ? "" : item.tags) +
      '<div class="actions">' +
      link(
        item.link,
        item.link?.includes("github.com/") ? "GitHub →" : "Visit site →",
      ) +
      (k === "projects"
        ? link(
            "index.html#contact",
            item === company
              ? "Discuss a partnership →"
              : "Discuss a similar project →",
            "btn",
          )
        : "") +
      link(item.demo, "Demo →") +
      link(item.proof_url, "Supporting document →") +
      '<button id="share">Share</button></div></div>';
    const examples = new Map([
      ["blog-1", ["proj-7", "proj-10"]],
      ["blog-2", ["proj-2"]],
      ["blog-3", ["project-1791289391125", "project-1791287972675"]],
    ]);
    const other = k === "blogs" ? "projects" : "blogs";
    const linked = d[other].filter((x) => k === "blogs"
      ? examples.get(item.id)?.includes(x.id)
      : examples.get(x.id)?.includes(item.id));
    if (linked.length)
      body += section(other === "projects" ? "Related projects" : "Related reading",
        "<ul>" + linked.map((x) => "<li>" + link(detail(other, x), x.title) + "</li>").join("") + "</ul>");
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
  } else if (key === "privacy") {
    body = require("./privacy")(s, e);
  } else if (key === "cv") {
    body =
      '<div class="reading cv"><h1>' +
      e(s.name) +
      "</h1>" +
      '<div class="cv-contact">' +
      contact +
      " " +
      link(s.linkedin, "LinkedIn") +
      " " +
      link(s.github, "GitHub") +
      "</div>" +
      p(s.intro) +
      '<div class="actions">' +
      link(
        cv?.url,
        "Original CV · " +
          (cv?.title?.split(".").pop()?.toUpperCase() || "File") +
          " ↓",
        "btn",
      ) +
      '<button id="print">Print current CV / Save PDF</button><button id="ats">Download ATS text</button></div>' +
      (cv?.updatedAt
        ? '<small class="file-info">Uploaded document updated ' +
          e(cv.updatedAt.slice(0, 10)) +
          ". Print or export text for the current version.</small>"
        : "");
    body +=
      '<nav class="cv-links" aria-label="CV sections">' +
      ["experience", "internships", "education", "achievements"]
        .filter((n) => d[n].length)
        .map((n) => link("#" + n, n[0].toUpperCase() + n.slice(1)))
        .join("") +
      "</nav>";
    for (const n of ["experience", "internships", "education", "achievements"])
      body += section(n[0].toUpperCase() + n.slice(1), timeline(d[n])).replace(
        "<section>",
        '<section id="' + n + '">',
      );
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
      section("Skills", p(d.skills.map((x) => x.name).join(", "))).replace(
        "<section>",
        '<section class="print-group">',
      ) +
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
    body = require("./listing")(type, rows, title, grid, e);
    if (type === "certifications")
      body += section("Achievements", timeline(d.achievements)).replace(
        "<section>",
        '<section id="achievements">',
      );
  }
  if (key === "index") {
    for (const [title, id] of Object.entries({
      "Selected projects": "projects",
      "Selected certifications": "certifications",
      Capabilities: "skills",
      "Latest writing": "blog",
      Achievements: "achievements",
      Experience: "experience",
    })) {
      const heading = '<div class="row"><h2>' + title + "</h2>";
      body = body.replace(
        "<section>" + heading,
        '<section id="' + id + '">' + heading,
      );
    }
  }
  const person = {
    "@type": "Person",
    name: s.name,
    url: base,
    "@id": base + "#person",
    ...(company
      ? {
          jobTitle: "Founder",
          worksFor: {
            "@id": base + detail("projects", company) + "#organization",
            founder: { "@id": base + "#person" },
            "@type": "Organization",
            name: company.title,
            url: base + detail("projects", company),
          },
        }
      : {}),
    image: s.photo ? new URL(s.photo, base).href : undefined,
    sameAs: [s.linkedin, s.github].filter(Boolean),
  };
  const schema = {
    "@context": "https://schema.org",
    url,
    name: key === "index" ? s.name : title,
    description,
    image: photo,
    ...(key === "index"
      ? { "@type": "ProfilePage", mainEntity: person }
      : k
        ? {
            "@type": k === "blogs" ? "BlogPosting" : "CreativeWork",
            headline: title,
            mainEntityOfPage: {
              "@type": "WebPage",
              "@id": url,
              breadcrumb: {
                "@type": "BreadcrumbList",
                itemListElement: [["Home", base], [nav[parent], base + parent + ".html"], [title, url]]
                  .map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })),
              },
            },
            author: person,
            keywords: item.tags || undefined,
            datePublished:
              k === "blogs" &&
              /^(January|February|March|April|May|June|July|August|September|October|November|December) \d{4}$/.test(
                item.date,
              )
                ? new Date(item.date + " UTC").toISOString().slice(0, 7)
                : undefined,
          }
        : { "@type": "WebPage" }),
  };
  const pageTitle = {
    projects: "Data, AI and Business Projects",
    blog: "Articles on Startups and AI",
    skills: "Skills and Project Examples",
    certifications: "Certifications and Credentials",
    cv: "CV and Experience",
  }[key] || title;
  const heading = key === "index"
    ? s.name + " | " + (s.title?.split("·").slice(0, 2).join("·").trim() || "Portfolio")
    : item && item === company && /software/i.test(summary) && /marketing/i.test(summary)
      ? title + " | Software, Websites and Digital Marketing"
      : pageTitle.length > 49 ? pageTitle : pageTitle + " | " + s.name;
  const links = [
    ["index", "Home"],
    ...(visible("about") && s.about ? [["index.html#about", "About"]] : []),
    ...(company ? [[detail("projects", company), "BazUp Media"]] : []),
    ...Object.entries(nav).slice(1),
  ]
    .map(([page, label]) => {
      const href = page.includes(".html") ? page : page + ".html";
      const active =
        href === file
          ? "page"
          : (k === "blogs" && page === "blog") ||
              (k === "projects" && page === "projects" && item !== company)
            ? "location"
            : "";
      return (
        '<a href="' +
        e(href) +
        '"' +
        (active ? ' aria-current="' + active + '"' : "") +
        ">" +
        e(label) +
        "</a>"
      );
    })
    .join("");
  return `<!doctype html><html lang="en" data-version="${e(revision)}"><head><meta charset="utf-8">${file === "index.html" ? '<meta name="google-site-verification" content="wdGWIdb-nSdHGIApavRITiDRfI6v-yYSll-1H4c-vR0" />' : ""}<meta name="viewport" content="width=device-width, initial-scale=1"><title>${e(heading)}</title><meta name="description" content="${e(description)}"><link rel="canonical" href="${url}"><link rel="icon" href="assets/images/favicon.png"><meta name="twitter:card" content="summary_large_image"><meta property="og:title" content="${e(heading)}"><meta property="og:description" content="${e(description)}"><meta property="og:image" content="${e(photo)}"><meta property="og:url" content="${url}"><meta property="og:type" content="${k === "blogs" ? "article" : "website"}"><script type="application/ld+json">${JSON.stringify(schema).replaceAll("<", "\\u003c")}</script>${key === "index" ? '<link rel="preload" href="assets/fonts/italic.woff2" as="font" type="font/woff2" crossorigin>' : ""}<link rel="preload" href="assets/fonts/dm-sans.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="assets/fonts/fraunces.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="style.css?v=320"><script defer src="site.js?v=320"></script></head><body id="home" class="page-${k || key}"><a class="skip" href="#main">Skip to content</a><header class="site-header"><a aria-label="Mudassir home" class="nav-logo" href="index.html#home"><svg aria-hidden="true" viewBox="0 0 44 32"><path d="M1 28 13 4l9 17 9-17 12 24H35l-5-10-5 10h-7l-5-10-5 10Z" fill="currentColor"/></svg>Mudassir<span>.</span></a><button id="menu" aria-expanded="false" aria-controls="nav"><svg aria-hidden="true" viewBox="0 0 20 20"><path d="M2 6h16M2 14h16"/></svg><span>Menu</span></button><nav aria-label="Main" class="nav-links" id="nav">${links}<a class="contact-link" href="index.html#contact">Let’s talk →</a></nav><button id="theme" aria-label="Toggle dark mode"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 14.5A9 9 0 0 1 9.5 3.5a9 9 0 1 0 11 11Z"/></svg><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/></svg></button></header><main id="main">${body}</main><dialog id="certificate" aria-labelledby="cert-title"><button autofocus id="close-cert">Close</button><h2 id="cert-title">Certificate</h2><img alt=""><span id="original"></span></dialog><footer><div class="footer-links"><a href="projects.html">Projects</a><a href="blog.html">Articles</a><a href="cv.html">CV</a><a href="index.html#contact">Contact</a><a href="privacy.html">Privacy policy</a></div>${e(s.footer || "© " + s.name)}<div class="social">${social}</div><a href="#home">Back to top ↑</a></footer></body></html>`;
}
module.exports = { render, routes, base, api };
