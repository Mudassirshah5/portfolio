module.exports = function hero(s, d, { e, image, link, p, visible }) {
  const [first, ...rest] = s.name.trim().split(/\s+/);
  const titles = (s.title || "")
    .split("·")
    .map((t) => t.trim())
    .filter(Boolean);
  const roles =
    titles.length > 1
      ? `<div class="roles"><strong>${e(titles.join(" · "))}</strong><button type="button" hidden aria-label="Pause rotating titles"><svg aria-hidden="true" viewBox="0 0 20 20"><path d="M6 4h3v12H6zm6 0h3v12h-3z"/></svg></button></div>`
      : titles.length
        ? `<strong>${e(titles[0])}</strong>`
        : "";
  const background = s.background ?? "assets/images/valley-dawn.webp";
  const backdrop = background
    ? `<div aria-hidden="true" class="scenery focus-${e(s.focus || "center")} zoom-${e(s.zoom || "100")}"><img src="${e(background)}" alt="" fetchpriority="high" referrerpolicy="no-referrer"></div>`
    : '<div class="valley" aria-hidden="true"></div>';
  return `<div class="hero${background ? " scenic" : ""}">${backdrop}
 <div class="hero-left">
 ${s.availability ? '<small class="available">' + e(s.availability) + "</small>" : ""}
 <h1 class="hero-name">${e(first)}<br><em>${e(rest.join(" "))}</em><span>.</span></h1>
 ${roles}${p(s.intro)}
 <div class="actions">${link("projects.html", "Explore my work  →", "btn")}${link("#contact", "Let’s talk  →", "btn secondary")}</div>
 <div class="social">${link(s.linkedin, "LinkedIn")}${link(s.github, "GitHub")}${link("cv.html", "View CV")}</div></div>
 ${s.photo ? `<div class="portrait"><div class="portrait-frame">${image(s.photo, s.name, true)}</div>${s.location ? '<small><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10q0 5-8 12Q4 15 4 10a8 8 0 1 1 16 0"/><circle cx="12" cy="10" r="3"/></svg>' + e(s.location) + "</small>" : ""}</div>` : ""}</div>
 ${p(s.announcement)}
 ${require("./highlights")(d, e, visible)}`;
};
