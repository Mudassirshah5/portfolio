# Portfolio revision · Final local audit

**Decision** Ready for local review. Keep production unchanged until the private backup, security and content checks below are complete. This is a revision of main at 0a9a39c. No push, deployment, provider setting change or production database write was performed. No paid plan, trial or paid dependency was added.

## What changed

| Area | Verified local outcome |
|---|---|
| Original identity | Kept the teal palette, ringed portrait, M.Mudassir mark, sidebar, light and dark themes, main navigation and original six page paths. Reworked typography, spacing, mobile controls and direct paths to work and CV. |
| Public portfolio | Built 22 pages, including 13 shareable project pages and three articles. Every ID from the captured public project, blog, skill and certificate lists is present. Kept BazUp from the original fallback for review. |
| Projects and skills | Added immediate category filtering and search, featured items, status and case study fields, links to evidence and 39 skills in seven groups. Unknown project details remain optional. Removed arbitrary percentages. |
| Experience and CV | Online experience, education, internship and achievements are editable. The original managed DOCX is labeled separately. Print and ATS export reflect the online records. Generated three A4 pages and verified text extraction and absolute links. |
| Certifications and blog | Ten certificate previews with keyboard closing and focus return, individual article URLs, reading time, tags, related posts and sharing. |
| Contact | Email and WhatsApp create drafts. A visitor must send each message in their own application. No form data is saved on the server. |
| Editor | Counts, recent edits, quick actions, section management, referenced media, preview, ordering, save, independent working drafts, approval, unpublishing, conflict detection, backups and one-step recovery. Deployment check reads the release marker. |
| Reliability | Public HTML contains approved text at build time. No runtime Render or Firestore calls in the tested public pages. Manual releases avoid waking the free server on every visit. No automatic merging of old fallback data. |
| Search and accessibility | One main heading, canonical and social metadata, ProfilePage, Person and article schema, sitemap, project robots file, labeled controls, keyboard access, reduced motion and no-script reading. Crawler access to HTML improved. Individual search and AI services still decide whether to index it. |
| Maintenance | Node 24 lockfile, modular server, shared schema, generated public output and automated validation. Old seed scripts, public editor files and duplicate runtime were retired from this branch. Original files remain in the backup and Git history. |

## Security and reliability

The old server exposed its application directory by design. Exposure of any specific credential has not been established. **Review the previous deployment and rotate potentially exposed credentials promptly.** Follow the order in [the release guide](README.md). Local source inspection and defensive tests are not a certification of the deployed service.

The revised service limits public files, applies Helmet and origin restrictions, requires proper configuration and uses same-origin authentication. Secure HttpOnly SameSite cookies expire in an hour. Password changes and logout revoke sessions. Mutations check origin and a custom request header. Rate limiting, size limits, explicit field validation, output escaping and generic errors reduce risk. In-memory limits suit the current single free instance and reset on process restart.

Firestore transactions preserve a previous revision and reject stale saves. The server caches approved records for up to 60 seconds and invalidates the cache after committing. The production data model consolidates records in a separate collection. It trades full-document writes for fewer reads and simple recovery. Review the size cap and storage design if the portfolio grows. Old and new editors must not be operated as parallel sources of truth.

## Test evidence

| Check | Result |
|---|---|
| Node suite | 8 passed, including startup configuration, access controls, request validation, expired and revoked cookies, throttling, failed writes, conflict and recovery, draft isolation, migration comparison, search CSV and simulated release failure. |
| Static validation | 22 HTML files checked for one H1, metadata, JSON-LD parsing, canonical sitemap coverage, internal files and fragments. Live-build fixture excluded drafts and left the last build intact on simulated outage. |
| Browser matrix | Chromium 156, Firefox 153 and WebKit 26.5 passed 22 pages × 6 widths × 2 themes each, 792 layout checks total. Widths were 320, 375, 390, 768, 1024 and 1440 px. No horizontal overflow or missing loaded images in these runs. All pages also opened with scripts off. |
| Browser interactions | Tested mobile menu, Escape, theme changes, all category buttons, rapid reset, no-match search, contact drafts and validation, certificate dialogs, print action and text export. Reviewed representative desktop, tablet and mobile screenshots. |
| Accessibility | axe-core found zero automated violations on 44 public page/theme combinations. This excludes manual assistive technology certification. |
| Dashboard | Chromium, local HTTPS and Google Firestore emulator. All views at six widths, record creation through deletion in eight collections, profile draft and discard, preview, CV replacement cancellation, image and PDF staging, release mismatch, CSV import, backup export, previous version recovery, file restoration and logout passed. Remote Cloudinary storage and release status were simulated. |
| Recovery | 31 backup checksum entries passed. Original Git bundle verified. The original public capture included 12 projects, 39 skills, ten certificates and three articles. Sixteen image and four Office files were recovered separately. |
| Outside destinations | GitHub profile, stock analyzer repository, Instagram and Facebook responded with HTTP 200. Automated checks of LinkedIn and X were refused. The network blocked YouTube. These responses cannot confirm identity or signed-in content. No email or WhatsApp message was sent. |

Browser runs used local Linux engines and simulated viewports. Firefox needed a disposable test process with its content sandbox disabled after child processes failed to start. WebKit used local runtime libraries. These browser settings are confined to the test runs. No physical phone or Safari hardware test was performed.

## Mobile Lighthouse

Lighthouse 13, local HTTP homepages on the same machine with external HTTPS requests blocked for both versions. The original used its fallback under these conditions. The revised version served local font and image assets. These are lab results, not production field measurements. The final run follows an earlier revised performance score of 98.

| Metric | Original main | Final revision |
|---|---:|---:|
| Performance | 97 | 100 |
| Accessibility | 80 | 100 |
| Best practices | 96 | 100 |
| SEO | 100 | 100 |
| First contentful paint | 1.53 s | 0.90 s |
| Largest contentful paint | 2.40 s | 0.90 s |
| Total blocking time | 0 ms | 63 ms |
| Cumulative layout shift | 0 | 0.00076 |
| Transferred bytes | 140,079 | 280,422 |

The updated view downloaded more bytes and incurred more blocking time. Its largest content painted earlier. The blocked original external resources make a live transfer-size comparison unreliable. The favicon was reduced from roughly 90 KB to 2.2 KB. The complete local public folder is about 1 MB.

## Outstanding before release

1. **Private security and backup**. Check real Firebase IAM and rules, current credentials, historical placement and any exposure. Back up the six source collections and all media privately. No authenticated production export or private quota check was possible. The supplied public backup is incomplete for that purpose.
2. **Content reconciliation**. Visitors reported seeing achievements. The captured API omitted them and the owner screenshot showed achieve-1 through achieve-3. The two local examples come from the original CV and certificate. Compare all three private documents, restore any missing details and remove duplicates before approval. Confirm BazUp inclusion and whether its start is 2025 or 2026. Confirm the managed DOCX is current. Replace it if it should match the new print and text exports exactly. No production record was overwritten.
3. **Free limits and data privacy**. The supplied account evidence showed a free Render instance, Spark and Cloudinary Free with 0.23 of 25 credits used at capture. Recheck account-wide quotas, billing controls and GitHub permissions. No guaranteed future charge level is implied. Local Search Console CSV analysis covers Google search only. Visitor, download and contact tracking are intentionally omitted.
4. **Media and documents**. Original Cloudinary assets are retained. The library covers referenced URLs and upload sizes, not a complete provider inventory. Permanent deletion is left to the owner after a reference review. File checks do not provide malware scanning or full PDF sanitization. Only trusted, public materials should be uploaded. Verify Cloudinary document delivery and the production CV URL before release.
5. **Rollout**. Pause Render auto-deploys and switch Pages away from main-root publishing before pushing. Stage and verify the reviewed import, check the real provider connections, confirm external social destinations and run the owner-controlled workflow. Check the public marker, URLs and sitemap after release. Live credentials, actual publishing and production rollback are outside this local run.
