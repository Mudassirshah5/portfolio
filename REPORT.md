# Portfolio audit · Phases 16–24

**Ready for local review.** The public site, editor and release files have been tested in isolation. Publication still depends on personal records and private provider checks in [MANUAL.md](MANUAL.md). No push, deployment, live database change, external message or hosting change was made. No paid service, trial, tracking product or new production dependency was introduced.

The work continues from df29815 on the local branch portfolio-finishing. The original main snapshot is 0a9a39c. The code used for the final build is e95830a. Later documentation commits contain the reports and guides. [Phase 15 results](REPORT-15.md) document the earlier comparison with main.

## Review the files

Open Before-and-after.jpg and portfolio-tour.mp4 for a quick review. Extract previews.zip and open previews/index.html for the screenshot viewer. In this managed browser, direct file URLs were restricted. The viewer passed on a local server. If needed, follow the local preview command in PUBLISH.md from the extracted previews directory. Use website.zip for the actual public pages and source.zip or portfolio.bundle for the editor and complete code. See evidence.zip for logs. The original backup and phase 15 files should be kept private.

## What visitors and the owner will see

| Area | Phase 15 | Current revision |
| --- | --- | --- |
| First visit | Pale grid, portrait and three navigation actions | Batkhela landscape, original portrait, a location label, two primary paths to projects and CV, and a direct contact link. The opening connects economics, SQL, AI and founding BazUp Media. |
| Presentation | Playfair Display and Poppins, similar emphasis across sections | Locally hosted Fraunces and DM Sans, teal and warm paper colors, gold accents and a corresponding dark palette. Original SVG art and an updated monogram. |
| Work | Separate project and article pages with search and categories | More concise summaries, consistent card hierarchy, smaller project previews, search and category feedback, related items, proof links where supplied and clearer timelines. |
| Skills | Grouped records and filtering | Clickable category counts connect the homepage to filtered results. The bars represent counts, with no invented scores. |
| Motion | Limited transitions | Short entrances, one-time section reveals, filter and menu feedback, progressive reading indicator where supported and a reduced-motion path. No autoplay video, animation framework or continuous background loop. |
| Content and CV | Existing records plus a separately hosted CV | Revised copy based on the supplied records, a three-page A4 print layout and an ATS export generated from the same online CV. The separately uploaded original stays available. |
| Editor | Sidebar, records, private drafts and revision recovery | Phone selector, improved hierarchy, phone-width preview, clearer upload and save states, approval confirmation and labeled navigation regions. Restoring or discarding an edit preserves ordering. |
| Discovery | 22 static pages with metadata | Same public routes and IDs, plus a self-contained noindex 404, 1200 × 630 default sharing image and validated project-relative routes. Approved text is readable without JavaScript. Indexing remains a decision for each service. |

The local review data retains all phase 15 record IDs and order. It has 13 projects, 39 skills, 10 certifications, three articles, seven experience records, three education records, one internship, two achievements, one profile and one managed CV. The project list includes BazUp from the original fallback. No new credentials, rankings, testimonials or results were inferred. Missing facts should stay blank until verified.

## How it was checked

1. **Functional round.** The eight Node tests exercised authentication configuration, sessions and revocation, validation, conflict handling, private drafts, read-only reconciliation, CSV reports, recovery and failed publication. Three browsers exercised all public pages, navigation, filtering, links, keyboard and form behavior. The editor used a local HTTPS service with the Google Firestore emulator. Upload and deployment responses were simulated. The first editor recovery run caught an order change after discarding a draft. The repeat confirmed equality.
2. **Visual and interaction round.** Captured all 23 public pages and five representative editor views at 360, 768, 1366 and 1920 pixels in both themes, plus four full homepage captures. Reviewed page types, key screens, contact sheets, motion and print output. Fixed a stretched tablet sun, social arrow overflow, a stray editor separator, the sign-in overlay, ambiguous landmarks and a CV date colliding with a long title. The initial axe report and corrected run are both retained. The short recording shows real browser interactions, with no sound.
3. **Clean regression.** Exported committed sources into fresh directories and installed from the lockfile, including a production-only install. Rebuilt the static site and compared the served files byte for byte after syncing the release timestamp. Repeated checks after the print and media optimizations. The evidence folder named release corresponds to the last code revision. Earlier rounds remain available for comparison.

| Check | Result and limits |
| --- | --- |
| Browser coverage | Chromium 156, Firefox 153 and WebKit 26.5. Each run covers 23 pages × 11 widths × two themes per engine, totaling 1,518 layouts. Widths are 320, 360, 375, 390, 412, 768, 1024, 1366, 1440, 1920 and 2560 CSS pixels. The tests check overflow, page errors, image loads, no-script reading and representative interactions. |
| Usability | Keyboard certificate dialogs and focus return, Escape menu close, filters, empty searches, contact validation, draft composition, printing, ATS download, category links and simulated sharing. Contact creates an email or WhatsApp draft. The visitor sends it. |
| Accessibility | Automated axe scans on 46 public page/theme combinations and 30 editor view/theme combinations had no reported violations after fixes. Keyboard and reduced-motion checks supplement these scans. This does not establish full WCAG compliance. |
| Device constraints | Chromium touch simulations at 360 × 800 with DPR 3 and 412 × 915 with DPR 2.625, plus 1366 × 768, with fourfold CPU slowdown. Browser emulation cannot certify a physical Galaxy A52, laptop GPU, assistive technology, battery use or sustained 60 FPS. |
| Database and editing | All 11 editor sizes, display modes, eight collection lifecycles, validation, profile draft/discard, media reuse, simulated image and PDF uploads, preview, backups, previous revision, restore, CSV analysis and logout. Firestore emulator data was disposable. |
| Release and SEO | 22 sitemap entries, metadata and structured-data parsing, local destinations and fragments, Pages subdirectory loading, nested 404 simulation, release failure safeguards and stripping unapproved images from builds. Actual hosting settings and live search indexing remain unverified. |
| Security | Local defensive tests, server configuration and file exposure review, blank secrets in the environment template. Production dependency audit reported zero known vulnerabilities. npm warned about a deprecated transitive node-domexception package and two install scripts. The tested build worked under the current npm defaults. No active testing of the production server was performed. |
| External links | Two GitHub requests, Instagram and Facebook returned HTTP 200. LinkedIn returned 999, X returned 403 and YouTube produced no HTTP response. Fourteen linked files matched nonempty originals in the backup. These checks cannot prove account identity, live delivery or third-party availability. |

## Performance

Lighthouse 13.9.1, mobile simulation, HTTP loopback servers, external HTTPS blocked consistently. Three runs on each build. Each cell gives the median for that metric. A real connection, server and hardware may produce different results. See the individual JSON files and performance.txt.

| Homepage metric | Phase 15 | Final |
| --- | ---: | ---: |
| Performance | 100 (99–100) | 98 (96–100) |
| Accessibility | 100 | 100 |
| Best practices | 100 | 100 |
| SEO | 100 | 100 |
| First contentful paint | 0.908 s | 0.906 s |
| Largest contentful paint | 0.908 s | 1.056 s |
| Total blocking time | 56 ms | 180 ms |
| Cumulative layout shift | 0.00079 | 0 |
| Transferred bytes | 280,422 | 245,807 |

The first comparison of the redesign transferred 344,327 bytes and had a median largest paint of 1.435 seconds. Lighthouse identified the late discovery of the landscape. Preloading it and the italic typeface and serving six smaller project-card variants reduced the transfer by 98,520 bytes and the median largest paint by about 0.38 seconds. Higher-resolution project details remain. The final homepage is about 12% lighter than phase 15. Largest paint still took about 0.15 seconds longer. Main-thread work varied, with blocking from 4 to 224 ms. Layout, rendering and script-associated tasks contributed. Lighthouse reported no non-composited animations in the final three runs. All four scores reached 100 together in one final run. Consistent perfect performance remains an unmet target.

## Release boundaries

- The static website ZIP uses the public review snapshot. It contains no editor or credentials. The complete source is needed to operate the separate Render editor. Only dist belongs on Pages. The manual workflow reads approved records and builds the same templates. A local build has a baseline marker and cannot prove a remote release.
- The old server served its application directory. No actual credential exposure was established. Review the historical configuration and rotate potentially exposed credentials before reuse. The revised server uses secure HTTP-only cookies, origin checks, throttling and restricted public directories. It supports one previous data revision. Maintain separate private backups.
- Account screenshots showed Render Free with 4.98 of 750 hours and 0 MB of 5 GB bandwidth used, Firebase Spark with 528 reads and zero writes on the displayed overview, and Cloudinary Free with 0.23 of 25 credits used. They do not establish today's account-wide usage or guarantee a zero bill. The workflow is manual for publishing. Checks run on pushes and pull requests. Confirm current GitHub quotas and all billing controls before release.
- Visitors reported seeing the achievements online. The available public snapshot lacked the three Firestore records. Reconcile these with the two local entries before importing. Also confirm the BazUp start year, current CV and contact details. No production data was replaced.

Use [the remaining checks](MANUAL.md), [publishing steps](PUBLISH.md), [technical instructions](README.md), [maintenance guide](UPDATING.md) and [completion checklist](FINISHING.md). Keep the complete package private.
