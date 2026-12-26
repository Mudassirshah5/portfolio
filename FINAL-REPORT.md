# Portfolio release review

The website and editor are prepared for owner review. No production deployment, repository push, live database change, real Gmail send or paid service was used for this release.

## Completed

| Step | Result |
| --- | --- |
| 31.4 | Redesigned project cards, category counts, multi-word search, status filters, ordering, shareable filter state, quick view and individual project pages. Detail sections depend on the evidence in each record. |
| 31.5–31.8 | Updated introduction, About and skills presentation, experience and education navigation. Kept the portrait circular. Economics Student replaces the developer title. The former businesses appear only as past work. |
| 31.9–31.11 | Certification browsing, achievement links and a BazUp Media section. The search campaign is kept in the CV and project history, off the homepage. Removed the sales-call statistic. |
| 31.12–31.13 | Article reading layout, CV navigation, print layout and plain-text export checked. The separately hosted original DOCX is unchanged. |
| 31.14–31.15 | Contact form, email and WhatsApp alternatives, private inbox, notification tracking, manual retries and footer navigation. |
| 31.16–31.18 | Responsive styling, keyboard controls, reduced motion, metadata, sitemap, accessibility checks, browser verification and packaging. |

## Verification

- All 31 Node tests passed, including unauthorized access, validation, spam controls, duplicate submissions, retry handling and a simulated signed Apps Script request with Reply-To.
- Release checker verified 23 pages, metadata, local links and sitemap. GitHub Pages path simulation passed, including a nested missing page.
- Chromium, Firefox and WebKit each passed 506 layout combinations across 23 pages, 11 widths and two themes, plus no-script checks. Tested touch layouts with fourfold CPU slowdown, motion preferences, project search, sorting and status after reload, quick view and Escape.
- Automated axe checks found no reported violations on the tested public pages or the 20 tested editor views in both themes. This is not a full manual accessibility certification.
- Editor layout passed from 320 to 2560 pixels. Firestore emulator tests covered login, drafts, previews, simulated uploads, create/edit/publish/unpublish/delete, backup, restore and logout. Tested PDF and text export across 26 CV headings in both themes.
- Sent sample data through the contact form to the Firestore emulator and separately to the private preview. Verified unread counts, search and filters, literal display of HTML-like text, failure and retry, archive, restore and deletion. The inbox was checked at 320, 390, 768 and 1366 pixels. The test message was removed.
- The dashboard loads 50 messages per page to limit database usage. Search and filters apply to loaded messages. Refresh retrieves the latest status. The badge counts all unread, unarchived records.

## Before release

1. Review the project descriptions, timeline and current CV. Use the reviewed data/portfolio-data.json as the updated starting point and reconcile newer edits privately. Source archives exclude demo account directories and private drafts. Preview changes reset on restart.
2. Follow [contact setup](CONTACT-SETUP.md) for database rules, Google permission and Render settings. MailApp acceptance is the last observable delivery stage. Check Gmail and Reply-To yourself once connected. No visitor read tracking is used.
3. Follow [the release checklist](PUBLISH.md). Preserve existing backups and compare against the live database before importing. If the old hosted CV is out of date, upload the reviewed PDF through the editor. The full source includes the editor and server. The static website archive alone cannot save messages.
4. Recheck free-plan quotas and verify production links, third-party files, database rules and email delivery from your own accounts. Local tests do not measure real network speeds, Render wake-up time or Gmail placement. No additional dependencies were introduced. Account analytics still use imports and scheduling remains reserved for later.
