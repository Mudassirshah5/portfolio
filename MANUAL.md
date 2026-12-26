# What still needs the owner

Everything below needs your private account, personal confirmation, real devices or a future release. No production changes have been made.

## Before any push

- [ ] **Secure the existing service.** The old server allowed access to its working directory. Review historical file placement, permissions and access logs. Restrict any exposed paths and rotate potentially exposed credentials. No breach was confirmed.
- [ ] **Make current private backups.** Keep an independent Firestore backup, rules and all Cloudinary originals. Confirm recovery privately. Verify the six collections using [the read-only comparison steps](README.md#preserve-and-reconcile-content). The original ZIP is a source and public-media backup.
- [ ] **Resolve content differences.** Visitors can see your live achievements. The captured public response omitted them. Compare Firestore achieve-1, achieve-2 and achieve-3 with the two CV-derived entries and keep the correct records without duplication. Check all newer edits. Confirm whether the BazUp project started in 2025 or 2026 and whether the project should be listed. The experience record currently says 2026. Compare the separate managed DOCX with the new printable and ATS CV. Verify dates, credentials, links, contact details and what you want made public.
- [ ] **Keep costs at zero.** Check current workspace billing, overage controls, remaining Render hours, bandwidth and build minutes, Firebase Spark quotas, Cloudinary Free credits and GitHub Actions and Pages allowances. Avoid upgrades or paid usage. A dashboard screenshot is a point-in-time reading.
- [ ] **Prevent an accidental release.** Pause Render auto-deploy and switch Pages away from publishing the main branch root. Keep the release variable disabled until ready. Review any newer changes on GitHub.

## During your release

- [ ] Check the Render origin, proxy, Node version, health route and private variables, Firebase IAM and Firestore rules. Verify no public client can read or edit private revisions. Confirm the Cloudinary environment using your console and existing media URLs. Keep all keys private.
- [ ] Test the candidate on the emulator first. Check login, export and the approved snapshot on the real service before releasing. Confirm media upload and delivery, including documents. Review the public snapshot before triggering Pages.
- [ ] Open LinkedIn, X and YouTube manually. Their automated checks were inconclusive. Verify other profile destinations, WhatsApp and email on your device. Check the physical Galaxy A52 and a slower laptop, including text scaling, keyboard, screen reader and scrolling.
- [ ] After publishing, check the actual Pages URL, marker, deep links, 404, social previews, sitemap, live speed, downloads and signed-out draft privacy. Keep a verified rollback copy. Indexing and third-party link previews depend on the providers.

Follow [PUBLISH.md](PUBLISH.md) in order. For later updates use [UPDATING.md](UPDATING.md).
