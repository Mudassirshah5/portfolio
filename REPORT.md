# Portfolio upgrade report

The development branch starts from main at 0a9a39c. Production was read only. A Git bundle and the response from the public content endpoint were saved outside the repository. Neither contains a verified backup of private Firestore data or remote media.

## Findings and changes

- The original server served its working directory, had a JWT fallback, accepted broad origins, wrote to local storage on failure and repopulated empty collections. The new server exposes named public resources and an editor shell. It requires authenticated access to management data. HTTPS cookies last one hour. Origin and custom header checks, rate limits, session version checks, Helmet, field validation and escaped rendering protect the new paths.
- The previous server read firebase-key.json from the served root. Treat any key stored there as potentially exposed. No matching tracked key or .env filenames or private key markers were found in the inspected history. That does not establish whether a deployed file was ever downloaded. No sensitive live endpoints were probed.
- Restrict the old route immediately, inspect Render access and Google Cloud audit logs, revoke the potentially exposed service-account key in Google Cloud IAM, provision a replacement outside the served root and check Firestore for unauthorized changes. Rotate JWT and administrator credentials. Rotate Cloudinary credentials if exposure is possible. Confirm the old key is disabled and check usage after cutover.
- Firestore is authoritative after initialization. Transactions guard against stale edits and retain one previous revision. The old JSON is never read by the production server. Public outputs exclude drafts and omit whole article bodies from listings. Scheduled builds use one public snapshot and GitHub's built-in Pages permissions.
- The repository held 10 projects and 6 certificates. The public API returned 12 and 10. The candidate has 13 projects including the repository's BazUp Media entry, 10 certificates, 39 skills, 3 articles, 7 work entries and 3 education entries. BazUp starts in 2025 in the project and 2026 on the CV. Confirm before launch. No new internship or verification links were inferred. Historical article titles were retained.
- The repository did contain a local PDF. The managed document is a different DOCX. The CV now links to the managed record, with print and plain text options generated from online content. Review document parity whenever uploading a replacement. Existing assets remain in Git.
- The redesign uses the original photo, teal colors, system typography, responsive navigation, keyboard-accessible controls and persistent theme selection. Public pages include canonical and social tags, structured data, detail URLs, filters and direct certificate previews. The contact form composes an email and clearly leaves sending to the visitor.

## Measurements

One local mobile Lighthouse run per version on the homepage in Chromium. The comparison uses the original main checkout and the final static build. Scores are lab observations, not production guarantees.

| Metric | Original | Revised |
|---|---:|---:|
| Performance | 96 | 99 |
| Accessibility | 80 | 100 |
| Best practices | 96 | 96 |
| SEO | 100 | 100 |
| First contentful paint | 1.85 s | 0.75 s |
| Largest contentful paint | 2.44 s | 1.05 s |
| Total blocking time | 0 ms | 132 ms |
| Layout shift | 0 | 0 |
| Transferred bytes | 140,079 | 133,444 |

Chromium reported external TLS certificate errors, including Cloudinary, so transferred bytes and timing exclude failed resources. The localhost run also excludes production background synchronization and counters. Blocking time increased on the final run. Repeat several mobile runs after deployment. Independent HTTPS checks returned 200 for all 16 transformed images and the managed 37,056-byte CV.

## Verification and limits

- npm ci, npm test, npm run build and npm audit --omit=dev passed. Three automated suites cover startup, escaping, URL validation, private routes, origin and cookie controls, headers, draft filtering, concurrent edits, deletion, restore, upload rejection, throttling and password revocation. The database double is in memory.
- Chromium checked 22 static pages at 320, 375, 390, 768, 1024 and 1440 pixels with external resources blocked. No horizontal overflow. Local links resolved and each page had one H1. Menu, themes, filters, A4 PDF generation and text CV download ran successfully. This is not a complete screen-reader or print-layout audit.
- The editor ran against isolated data over local HTTPS. Sign-in, import, draft creation, preview, publish, delete, logout and narrow layouts passed. No production writes. Real Firebase transactions, Cloudinary upload success, live delivery, GitHub Pages publishing and recovery from a real account backup require integration checks.
- Counters are approximate per instance, limited to 30 active days and lost on restart. They measure page views and clicks, without unique visitor tracking. Upload deduplication uses content hashes. There is no automatic asset destruction, full media inventory or resumable upload manager. PDF header, trailer and active-content screening is limited and cannot certify safety. Accept only trusted documents. The editor uses a single always-public profile, one saved revision and one active CV. Draft edits do not maintain a parallel published version. Publication status in Actions is separate from database saves. The existing downloadable document does not regenerate from online edits.
