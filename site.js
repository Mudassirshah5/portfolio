// Only the published GitHub Pages portfolio may start GA4.
const portfolioAnalytics = (() => {
  const id = "G-JCL8NBYF4P",
    key = "portfolio.analytics.v1";
  let active = false;
  function preference() {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }
  function start() {
    if (active) return;
    window["ga-disable-" + id] = false;
    active = true;
    window.dataLayer ||= [];
    function tag() {
      window.dataLayer.push(arguments);
    }
    // Fixed event names only. Never forward form values or link destinations.
    const record = (name) => {
      if (active && !window["ga-disable-" + id])
        tag("event", name, { send_to: id });
    };
    document.addEventListener(
      "click",
      (e) => {
        const el = e.target.closest("button,a");
        if (!el) return;
        if (el.matches("#ats,.cv .actions a.btn")) record("cv_download");
        else if (el.matches("#print")) record("cv_print");
        else if (el.matches('a[href^="https://wa.me/"],#inquiry [value="wa"]'))
          record("whatsapp_click");
        else if (el.matches('a[href^="mailto:"],#inquiry [value="mail"]'))
          record("email_click");
        else if (el.matches('a[href$="#contact"]')) record("contact_click");
      },
      true,
    );
    document.addEventListener("portfolio:inquiry-saved", () =>
      record("inquiry_sent"),
    );
    tag("consent", "default", {
      analytics_storage: "granted",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    });
    tag("js", new Date());
    tag("config", id, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_path: "/portfolio/",
      cookie_domain: "none",
      cookie_prefix: "portfolio",
      cookie_expires: 15552000,
      page_location: location.origin + location.pathname,
      page_referrer: /^https?:/.test(document.referrer)
        ? new URL(document.referrer).origin
        : "",
    });
    const script = document.createElement("script");
    script.referrerPolicy = "origin";
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + id;
    document.head.append(script);
  }
  function stop() {
    window["ga-disable-" + id] = true;
    for (const pair of document.cookie.split(";")) {
      const name = pair.trim().split("=")[0];
      if (/^portfolio_+ga(?:_|$)/.test(name))
        document.cookie = name + "=; Max-Age=0; Path=/portfolio/; Secure";
    }
    if (active) location.reload();
  }
  return (signal) => {
    const footer = document.querySelector("footer .footer-links");
    if (
      !footer ||
      location.origin !== "https://mudassirshah5.github.io" ||
      !/^\/portfolio\/(?:index.html|projects.html|skills.html|certifications.html|blog.html|cv.html|(?:article|project)-[\w-]+\.html)?$/.test(
        location.pathname,
      ) ||
      !document.querySelector('meta[property="og:url"]')
    )
      return;
    const settings = document.createElement("button");
    settings.textContent = "Cookie settings";
    settings.className = "cookie-settings";
    footer.append(settings);
    const panel = document.createElement("aside");
    panel.className = "cookie-choice";
    panel.setAttribute("aria-label", "Analytics cookies");
    panel.innerHTML =
      '<strong>Help improve this portfolio?</strong><p>With your permission, Google Analytics uses cookies to measure visits, page views and interactions. You can change your choice in Cookie settings. <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer">How Google uses data</a></p><div><button>Decline</button><button>Allow analytics</button></div>';
    document.body.append(panel);
    const [no, yes] = panel.querySelectorAll("button");
    function sync() {
      const choice = preference();
      panel.hidden = choice === "yes" || choice === "no";
      if (choice === "yes") start();
      else if (active) stop();
    }
    settings.onclick = () => {
      panel.hidden = false;
      no.focus();
    };
    function choose(value) {
      try {
        localStorage.setItem(key, value);
      } catch {}
      panel.hidden = true;
      if (value === "yes") start();
      else stop();
    }
    no.onclick = () => choose("no");
    yes.onclick = () => choose("yes");
    window.addEventListener(
      "storage",
      (e) => {
        if (!e.key || e.key === key) sync();
      },
      { signal },
    );
    window.addEventListener("pageshow", sync, { signal });
    sync();
  };
})();
const root = document.documentElement;
const get = (id) => document.getElementById(id);
// Keep the static page interactive while the free service wakes up.
let controller;
function mountPage() {
  controller?.abort();
  controller = new AbortController();
  const { signal } = controller;
  portfolioAnalytics(signal);
  const listen = (target, type, fn, options = {}) =>
    target.addEventListener(type, fn, { ...options, signal });
  function init() {
    const menu = get("menu");
    const nav = get("nav");
    const header = menu.closest("header");
    function toggleMenu(open) {
      nav.classList.toggle("open", open);
      menu.setAttribute("aria-expanded", String(open));
      menu.querySelector("span").textContent = open ? "Close" : "Menu";
      menu
        .querySelector("path")
        .setAttribute("d", open ? "M3 3l14 14M3 17L17 3" : "M2 6h16M2 14h16");
      if (open) nav.scrollTop = 0;
    }
    menu.onclick = () => toggleMenu(!nav.classList.contains("open"));
    function dismiss(event) {
      if (
        nav.classList.contains("open") &&
        !nav.contains(event.target) &&
        !menu.contains(event.target)
      )
        toggleMenu(false);
    }
    listen(document, "click", dismiss);
    listen(document, "focusin", dismiss);
    listen(matchMedia("(max-width: 940px)"), "change", () => toggleMenu(false));
    listen(window, "pageshow", () => toggleMenu(false));
    const highlight = () => {
      const section =
        ["#about", "#contact"].includes(location.hash) &&
        get(location.hash.slice(1))
          ? location.hash
          : "";
      if (!document.body.classList.contains("page-index")) return;
      for (const a of nav.querySelectorAll("a")) {
        if (a.getAttribute("href") === "index.html" + section)
          a.setAttribute("aria-current", section ? "location" : "page");
        else a.removeAttribute("aria-current");
      }
    };
    highlight();
    listen(window, "hashchange", highlight);
    const shadow = () => header.classList.toggle("raised", scrollY > 8);
    shadow();
    listen(window, "scroll", shadow, { passive: true });
    get("theme").setAttribute("aria-pressed", root.classList.contains("dark"));
    get("theme").onclick = () => {
      root.classList.add("theme-shift");
      setTimeout(() => root.classList.remove("theme-shift"), 260);
      const dark = root.classList.toggle("dark");
      get("theme").setAttribute("aria-pressed", dark);
      try {
        localStorage.theme = dark ? "dark" : "light";
      } catch {}
    };
    const previews = document.querySelectorAll(".peek");
    if (previews.length && window.HTMLDialogElement) {
      const dialog = document.createElement("dialog");
      dialog.id = "projectPeek";
      dialog.setAttribute("aria-labelledby", "peek-title");
      const close = document.createElement("button");
      close.className = "secondary";
      close.textContent = "Close ×";
      close.onclick = () => dialog.close();
      const content = document.createElement("div");
      dialog.append(close, content);
      document.body.append(dialog);
      for (const button of previews) {
        button.hidden = false;
        button.onclick = () => {
          content.replaceChildren(
            button
              .closest("article")
              .querySelector("template")
              .content.cloneNode(true),
          );
          dialog.showModal();
          dialog.scrollTop = 0;
          close.focus();
        };
      }
    }
    const tools = document.querySelector(".tools");
    if (tools) {
      const params = new URLSearchParams(location.search);
      const buttons = [...tools.querySelectorAll("[data-filter]")];
      const cards = [...document.querySelectorAll("article")];
      const search = get("search"),
        status = get("projectStatus"),
        sort = get("sortProjects");
      let category = params.get("category") || "";
      if (!buttons.some((b) => b.dataset.filter === category)) category = "";
      search.value = (params.get("q") || "").slice(0, 120);
      if (status) {
        status.value = params.get("status") || "";
        sort.value = params.get("sort") || "";
        if (!status.value) status.value = "";
        if (!sort.value) sort.value = "";
      }
      function filter() {
        const words = search.value.trim().toLowerCase().split(/\s+/);
        let total = 0;
        for (const b of buttons)
          b.setAttribute("aria-pressed", b.dataset.filter === category);
        for (const a of cards) {
          const text = (
            a.textContent +
            " " +
            (a.dataset.keywords || "")
          ).toLowerCase();
          a.hidden = !!(
            (category && a.dataset.category !== category) ||
            (status?.value && status.value !== a.dataset.state) ||
            !words.every((w) => text.includes(w))
          );
          if (!a.hidden) total++;
        }
        get("total").textContent = total
          ? total + " of " + cards.length + " shown"
          : "No matches. Clear filters or try another term.";
        const url = new URL(location.href);
        for (const [k, v] of Object.entries({
          category,
          q: search.value,
          status: status?.value,
          sort: sort?.value,
        }))
          if (v) url.searchParams.set(k, v);
          else url.searchParams.delete(k);
        if (url.href !== location.href && /^https?:$/.test(location.protocol))
          history.replaceState(null, "", url);
      }
      function order() {
        if (cards.length && sort) {
          const ordered = [...cards];
          if (sort.value === "az")
            ordered.sort((a, b) =>
              a
                .querySelector("h3")
                .textContent.localeCompare(b.querySelector("h3").textContent),
            );
          if (sort.value === "featured")
            ordered.sort((a, b) =>
              b.dataset.featured.localeCompare(a.dataset.featured),
            );
          cards[0].parentElement.append(...ordered);
        }
        filter();
      }
      tools.hidden = false;
      document.querySelector(".query").hidden = false;
      for (const b of buttons)
        b.onclick = () => {
          category = b.dataset.filter;
          filter();
          if (motion.matches)
            for (const item of cards)
              if (
                !item.hidden &&
                item.getBoundingClientRect().top < innerHeight
              )
                item.classList.add("enter");
        };
      search.oninput = filter;
      if (status) {
        status.onchange = filter;
        sort.onchange = order;
      }
      get("resetSearch").onclick = () => {
        category = search.value = "";
        if (status) sort.value = status.value = "";
        order();
        search.focus();
      };
      order();
    }
    if (get("print")) {
      get("print").onclick = () => window.print();
      get("ats").onclick = () => {
        const cv = document.querySelector(".cv").cloneNode(true);
        cv.querySelector(".actions").remove();
        cv.querySelector(".file-info")?.remove();
        const a = document.createElement("a");
        a.href = URL.createObjectURL(
          new Blob(
            [
              [...cv.querySelectorAll("h1,h2,h3,small,strong,p,a")]
                .map(
                  (n) =>
                    n.textContent +
                    (n.href && !n.href.startsWith("mailto:")
                      ? " " +
                        new URL(
                          n.getAttribute("href"),
                          document.querySelector('link[rel="canonical"]').href,
                        ).href
                      : ""),
                )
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
            await navigator.share({
              url: location.href,
              title: document.title,
            });
          else {
            await navigator.clipboard.writeText(location.href);
            get("share").textContent = "Link copied";
          }
        } catch (err) {
          if (err.name !== "AbortError") prompt("Copy link", location.href);
        }
      };
    const form = get("inquiry");
    if (form) {
      form.hidden = false;
      const output = form.querySelector("output");
      const submit = form.querySelector("[type=submit]");
      const preview =
        location.hostname.endsWith(".preview.chatgpt.site") ||
        location.hostname.endsWith("--preview.chatgpt.site");
      if (preview)
        output.textContent =
          "Private demo. Use sample details only. Email is simulated.";
      const values = () =>
        Object.fromEntries(
          [...new FormData(form)].map(([k, v]) => [k, v.trim()]),
        );
      let last = "",
        id;
      form.onsubmit = async (event) => {
        event.preventDefault();
        if (submit.disabled) return;
        const {
          sender: name,
          email,
          phone,
          subject,
          message,
          website,
        } = values();
        if (!name || !email || !subject || message.length < 10) {
          output.textContent =
            "Enter a name, email, subject and at least 10 characters in your message.";
          return;
        }
        if (
          phone &&
          (!/^\+?[0-9(). -]+$/.test(phone) ||
            !/^\d{7,15}$/.test(phone.replace(/\D/g, "")))
        ) {
          output.textContent = "Please enter 7 to 15 phone digits.";
          return;
        }
        const fields = { name, email, phone, subject, message, website };
        const key = JSON.stringify(fields);
        if (last !== key) {
          id = crypto.randomUUID();
          last = key;
        }
        submit.disabled = true;
        for (const field of form.querySelectorAll("input,textarea"))
          field.readOnly = true;
        output.textContent =
          "Sending… The free server may take a minute to start.";
        try {
          const endpoint =
            location.hostname === "mudassirshah5.github.io"
              ? form.dataset.api
              : "";
          const response = await fetch(endpoint + "/contact", {
            method: "POST",
            credentials: "same-origin",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...fields, id }),
            signal: AbortSignal.timeout(90000),
          });
          if (response.status === 429) {
            output.textContent =
              "Too many attempts. Try again in 15 minutes or use email.";
            return;
          }
          if (response.status === 400) {
            output.textContent =
              "Check your email, phone and message. Avoid including too many links.";
            return;
          }
          if (!response.ok || !(await response.json()).saved) throw Error();
          if (!preview)
            document.dispatchEvent(new Event("portfolio:inquiry-saved"));
          last = "";
          form.reset();
          output.textContent = preview
            ? "Saved in the demo inbox. No real email was sent."
            : "Thanks! Your message is in my inbox.";
        } catch {
          output.textContent =
            "I couldn’t confirm your message. Retry with the same details or use email.";
        } finally {
          submit.disabled = false;
          for (const field of form.querySelectorAll("input,textarea"))
            field.readOnly = false;
        }
      };
      for (const button of form.querySelectorAll("[type=button]"))
        button.onclick = () => {
          const { sender, email, phone, subject, message } = values();
          const body = [sender, email, phone, message]
            .filter(Boolean)
            .join("\n\n");
          const url =
            button.value === "wa"
              ? "https://wa.me/" +
                form.dataset.whatsapp +
                "?text=" +
                encodeURIComponent(subject + "\n" + body)
              : "mailto:" +
                form.dataset.email +
                "?subject=" +
                encodeURIComponent(subject) +
                "&body=" +
                encodeURIComponent(body);
          window.open(url, "_blank", "noopener,noreferrer");
          output.textContent =
            "Review and send in the app. This draft is not saved in the website inbox.";
        };
    }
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
  const certificate = get("certificate");
  for (const a of document.querySelectorAll("a.certificate")) {
    a.onclick = (event) => {
      if (!certificate?.showModal || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      const source = a.closest("article").querySelector("img");
      get("cert-title").textContent = source.alt;
      const img = certificate.querySelector("img");
      img.src = source.src;
      img.alt = source.alt;
      const original = document.createElement("a");
      original.href = a.href;
      original.target = "_blank";
      original.rel = "noopener";
      original.textContent = "Open original";
      get("original").replaceChildren(original);
      certificate.showModal();
      certificate.onclose = () => a.focus();
    };
  }
  get("close-cert").onclick = () => certificate.close();
  listen(document, "keydown", (event) => {
    if (event.key === "Escape" && get("nav").classList.contains("open")) {
      get("menu").click();
      get("menu").focus();
    }
  });
  // All content is visible before enhancement. Observe each element only once.
  const motion = matchMedia("(prefers-reduced-motion: no-preference)");
  // The server supplies the final number. Only the decorative copy changes.
  const highlights = document.querySelector(".counts");
  if (highlights && motion.matches && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        if (!motion.matches) return;
        const counters = Array.from(
          highlights.querySelectorAll("[data-count]"),
          (original) => {
            const visual = document.createElement("span");
            visual.setAttribute("aria-hidden", "true");
            original.classList.add("sr-only");
            original.after(visual);
            return { visual, original, value: Number(original.dataset.count) };
          },
        );
        const start = performance.now();
        function count(now) {
          const progress = motion.matches
            ? Math.min(1, Math.max(0, (now - start) / 1050))
            : 1;
          if (progress === 1) {
            for (const { original, visual } of counters) {
              visual.remove();
              original.classList.remove("sr-only");
            }
            return;
          }
          for (const { visual, value } of counters)
            visual.textContent = Math.floor(value * (1 - (1 - progress) ** 2));
          requestAnimationFrame(count);
        }
        count(start);
      },
      { threshold: 0.25 },
    );
    signal.addEventListener("abort", () => observer.disconnect());
    observer.observe(highlights);
  }
  const roles = document.querySelector(".hero .roles");
  if (roles) {
    const label = roles.querySelector("strong"),
      control = roles.querySelector("button");
    const slides = document.createElement("strong");
    slides.className = "slides";
    slides.setAttribute("aria-hidden", "true");
    const items = label.textContent.split(" · ").map((title, index) => {
      const item = document.createElement("span");
      item.textContent = title;
      item.classList.toggle("active", index === 0);
      slides.append(item);
      return item;
    });
    let index = 0,
      timer,
      paused = false,
      visible = true;
    function update() {
      clearInterval(timer);
      if (!motion.matches || paused || document.hidden || !visible) return;
      timer = setInterval(() => {
        items[index].classList.remove("active");
        index = (index + 1) % items.length;
        items[index].classList.add("active");
      }, 3400);
    }
    function setMode() {
      label.classList.toggle("sr-only", motion.matches);
      control.hidden = !motion.matches;
      if (motion.matches) roles.insertBefore(slides, control);
      else slides.remove();
      update();
    }
    control.onclick = () => {
      paused = !paused;
      control.setAttribute(
        "aria-label",
        paused ? "Resume rotating titles" : "Pause rotating titles",
      );
      control
        .querySelector("path")
        .setAttribute(
          "d",
          paused ? "M6 3l11 7-11 7z" : "M6 4h3v12H6zm6 0h3v12h-3z",
        );
      update();
    };
    listen(document, "visibilitychange", update);
    listen(motion, "change", setMode);
    signal.addEventListener("abort", () => clearInterval(timer));
    if ("IntersectionObserver" in window) {
      const watcher = new IntersectionObserver(([entry]) => {
        if (signal.aborted) return;
        visible = entry.isIntersecting;
        update();
      });
      watcher.observe(roles);
      signal.addEventListener("abort", () => watcher.disconnect());
    }
    setMode();
  }
  if (motion.matches && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries)
        if (entry.isIntersecting) {
          observer.unobserve(entry.target);
          if (scrollY > 0) entry.target.classList.add("enter");
        }
    });
    signal.addEventListener("abort", () => observer.disconnect());
    for (const el of document.querySelectorAll(
      "article,.entry,.row,.discipline",
    ))
      observer.observe(el);
    listen(document, "animationend", (event) =>
      event.target.classList.remove("enter"),
    );
  }
  get("nav").addEventListener("click", (e) => {
    if (e.target.closest("a") && get("nav").classList.contains("open"))
      get("menu").click();
  });
}
if (get("menu")) mountPage();
if (
  location.origin === "https://mudassirshah5.github.io" &&
  location.pathname.startsWith("/portfolio/")
) {
  const api = "https://portfolio-7qpk.onrender.com";
  const path = location.pathname.slice("/portfolio/".length) || "index.html";
  if (
    /^(admin|dashboard)(\.html|\/(login(\.html)?|index\.html)?)?$/i.test(path)
  ) {
    location.replace(api + "/admin/");
  } else if (/^[a-zA-Z0-9_-]+\.html$/.test(path) && path !== "404.html") {
    let inFlight = false,
      lastCheck = 0;
    async function sync() {
      if (inFlight || document.hidden || Date.now() - lastCheck < 10000) return;
      inFlight = true;
      lastCheck = Date.now();
      try {
        const response = await fetch(
          api +
            "/api/page/" +
            path +
            "?version=" +
            encodeURIComponent(root.dataset.version || ""),
          {
            cache: "no-store",
            credentials: "omit",
            signal: AbortSignal.timeout(90000),
          },
        );
        if (!response.ok || response.status === 204) return;
        const { revision, missing, html } = await response.json();
        if (missing) {
          if (root.dataset.version && /^(article|project)-/.test(path))
            location.replace(
              path.startsWith("article-") ? "blog.html" : "projects.html",
            );
          return;
        }
        if (!html || !revision || revision === root.dataset.version) return;
        const doc = new DOMParser().parseFromString(html, "text/html");
        if (
          doc.documentElement.dataset.version !== revision ||
          !doc.getElementById("menu")
        )
          return;
        // Never interrupt a visitor typing or using a dialog.
        if (
          document.querySelector("dialog[open],#menu[aria-expanded=true]") ||
          document.activeElement?.matches("input,textarea,select") ||
          [
            ...document.querySelectorAll("#inquiry input,#inquiry textarea"),
          ].some((el) => el.value)
        ) {
          if (!get("updateNotice")) {
            const notice = document.createElement("button");
            notice.id = "updateNotice";
            notice.textContent = "Updates available · Reload when ready";
            notice.onclick = () => location.reload();
            document.body.append(notice);
          }
          return;
        }
        doc
          .querySelectorAll("script:not([type='application/ld+json'])")
          .forEach((el) => el.remove());
        document.head.replaceChildren(...doc.head.childNodes);
        document.body.replaceWith(doc.body);
        root.dataset.version = revision;
        mountPage();
        if (location.hash) get(location.hash.slice(1))?.scrollIntoView();
      } catch {
        // Keep the last verified HTML when offline.
      } finally {
        inFlight = false;
      }
    }
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("pageshow", (e) => {
      if (e.persisted) sync();
    });
    // Let the first frame and critical assets take priority over the snapshot check.
    if ("requestIdleCallback" in window)
      window.requestIdleCallback(sync, { timeout: 1500 });
    else setTimeout(sync, 200);
  }
}
