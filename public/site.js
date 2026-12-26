const root = document.documentElement;
const get = (id) => document.getElementById(id);
function init() {
  const menu = get("menu");
  menu.onclick = () =>
    menu.setAttribute("aria-expanded", get("nav").classList.toggle("open"));
  get("theme").onclick = () => {
    const dark = root.classList.toggle("dark");
    try {
      localStorage.theme = dark ? "dark" : "light";
    } catch {}
  };
  const filter = get("filter");
  if (filter) {
    filter.value = new URLSearchParams(location.search).get("category") || "";
    filter.onchange = () =>
      document
        .querySelectorAll("article")
        .forEach(
          (a) =>
            (a.hidden = !!filter.value && filter.value !== a.dataset.category),
        );
    filter.onchange();
  }
  if (get("print")) {
    get("print").onclick = () => window.print();
    get("ats").onclick = () => {
      const cv = document.querySelector(".cv").cloneNode(true);
      cv.querySelector(".actions").remove();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob(
          [
            [...cv.querySelectorAll("h1,h2,h3,small,strong,p,a")]
              .map((n) => n.textContent + (n.href ? " " + n.href : ""))
              .join("\n"),
          ],
          { type: "text/plain" },
        ),
      );
      a.download = "Mudassir-Shah-CV.txt";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    };
  }
  if (get("share"))
    get("share").onclick = async () => {
      try {
        if (navigator.share)
          await navigator.share({ url: location.href, title: document.title });
        else {
          await navigator.clipboard.writeText(location.href);
          get("share").textContent = "Link copied";
        }
      } catch (err) {
        if (err.name !== "AbortError") prompt("Copy link", location.href);
      }
    };
  const form = document.querySelector("form");
  if (form)
    form.onsubmit = (event) => {
      event.preventDefault();
      const message = form.elements.message.value.trim();
      form.querySelector("output").textContent = message
        ? "Draft requested. Nothing has been sent yet."
        : "Please enter a message.";
      if (message)
        location.href =
          "mailto:" +
          form.dataset.email +
          "?subject=" +
          encodeURIComponent(form.elements.topic.value) +
          "&body=" +
          encodeURIComponent(message);
    };
}
try {
  root.classList.toggle(
    "dark",
    localStorage.theme
      ? localStorage.theme === "dark"
      : matchMedia("(prefers-color-scheme:dark)").matches,
  );
} catch {}
init();
async function refresh() {
  if (
    root.dataset.version === "preview" ||
    location.hostname !== "mudassirshah5.github.io"
  )
    return;
  const page = location.pathname.split("/").pop() || "index.html";
  const res = await fetch(
    "https://portfolio-7qpk.onrender.com/api/page/" +
      encodeURIComponent(page) +
      "?v=" +
      encodeURIComponent(root.dataset.version),
    { signal: AbortSignal.timeout(4500) },
  );
  if (!res.ok) return;
  const { html } = await res.json();
  if (
    !html ||
    document.activeElement !== document.body ||
    scrollY > 0 ||
    document.querySelector("textarea")?.value
  )
    return;
  const doc = new DOMParser().parseFromString(html, "text/html");
  document.body.replaceWith(doc.body);
  document.title = doc.title;
  init();
}
window.addEventListener("load", () => refresh().catch(() => {}));
if (
  location.hostname === "mudassirshah5.github.io" &&
  navigator.doNotTrack !== "1" &&
  !navigator.globalPrivacyControl
) {
  const count = (name) =>
    navigator.sendBeacon("https://portfolio-7qpk.onrender.com/events", name);
  const ref = !document.referrer
    ? "direct"
    : new URL(document.referrer).origin === location.origin
      ? "internal"
      : "external";
  count(
    [
      "view",
      location.pathname.split("/").pop().replace(".html", "") || "index",
      innerWidth < 768 ? "mobile" : "desktop",
      ref,
    ].join(":"),
  );
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a");
    if (a?.href.startsWith("mailto:") || a?.href.startsWith("https://wa.me/"))
      count("contact");
    if (e.target.id === "ats" || a?.textContent.startsWith("Download CV"))
      count("download");
  });
}
