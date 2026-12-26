# Muhammad Mudassir Shah · Portfolio

Node 24, Express 5, Firestore, Cloudinary and static HTML for GitHub Pages. The public pages require no framework or database connection. A shared renderer builds HTML for both hosts. Only Render hosts the editor.

## Local checks

Run `npm ci`, `npm test`, `npm run build` and `npm audit --omit=dev`. The local build uses the reviewed migration candidate in `data/portfolio-data.json`. Serve with `python -m http.server 8041 --directory dist`. Optional browser checks use Python Playwright and /usr/bin/chromium. Run `python qa/layout.py` from the repository root with that server running. It blocks external resources to simulate downtime.

Use a separate Firebase test project for integration testing. Set the variables in .env.example in a local ignored .env and run `npm start` behind a trusted HTTPS reverse proxy. Configure exactly one trusted proxy hop or adjust the Express setting. The signed cookie requires HTTPS. Never commit secrets, private content, exports or local environment files.

## Deployment order

1. Review REPORT.md first. Restrict the old Render service if a key is accessible under its application root. Rotate credentials and review access logs. Freeze editor changes for cutover. Export existing Firestore collections and Cloudinary inventory through your account before migration. Keep backups outside the public repository.
2. Compare the migration candidate to current Firestore records, especially BazUp Media and dates. The old API merges local fallback records, so a public snapshot alone cannot confirm deletion intent. Reconcile privately in a copy of the JSON. Never upload a backup to GitHub. This release uses new documents under portfolioV2. Legacy collections remain intact. Restrict Firestore client rules to deny all browser access to these documents and check for overlapping grants. The server uses Firebase Admin with a dedicated service account.
3. Use Render with Node 24, build command `npm ci --omit=dev`, start command `npm start`, health route /health. Pause automatic deployment during cutover. Configure ORIGIN as the exact HTTPS origin without a trailing slash. Set ADMIN_EMAIL and ADMIN_PASSWORD_HASH (bcrypt cost 12), JWT_SECRET (generate with `openssl rand -hex 48`), and CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET. Mount a fresh Firebase JSON secret at /etc/secrets/firebase-key.json and set FIREBASE_KEY_PATH accordingly. No secrets go in Pages or Actions.
4. For a bootstrap hash, run the following in a private Bash terminal after npm ci. Use at least 14 characters and at most 72 UTF-8 bytes. Copy the output hash into Render and clear the terminal.

```bash
read -rs -p 'New admin password: ' PASS
printf '%s' "$PASS" | node -e 'const p=require("fs").readFileSync(0,"utf8");if(p.trim().length<14||new Set(p).size<7||Buffer.byteLength(p)>72)throw Error("Change password length or variety");console.log(require("bcryptjs").hashSync(p,12))'
unset PASS
```

5. Deploy the branch to Render during cutover. Sign in at /admin/ on Render. Under Backup and recovery load the reconciled JSON, check the count and confirm restore. Until initialized, public data endpoints return 503. Check /api/snapshot and the Render homepage, open several detail links, verify the document and upload a test image in staging. The old frontend and revised API have different schemas. Keep the cutover window short.
6. Before merging to main, switch GitHub Pages source to GitHub Actions. The new root contains no static index. After merging, set repository variable PUBLISH_PORTFOLIO to yes and manually run Publish portfolio on main. Confirm the deployment in Actions, then verify the Pages URL and submit https://mudassirshah5.github.io/portfolio/sitemap.xml in Search Console. Only the origin owner can install an effective root robots.txt at mudassirshah5.github.io/robots.txt. A project-level copy is included for reference.
7. Actions refreshes the published snapshot every six hours, subject to GitHub delays and inactivity rules. For urgent removals run it manually and verify deployment. The build fails on unavailable or invalid snapshots and retains the previous Pages release. Public pages check for changes on load with a 4.5 second timeout. New URLs and removals require a static deployment for reliable direct access. Never publish confidential material. Old static copies, Git history and public media can persist.

## Editor guide

- The dashboard loads one versioned document, capped at 600 KB. Lower order appears first. Use yes for featured records. Home visibility accepts comma-separated projects, skills, experience, about, certifications, blogs. The profile is always published. Links require HTTPS except generated project filenames for skill evidence. Use the project URL filename from the address bar.
- Preview renders the current form in a sandbox. Publishing saves to Firestore immediately. Saving an existing public record as draft unpublishes it. Live API cache lifetime is 60 seconds. The last save shown by the editor is separate from the Pages deployment time in Actions.
- Use Upload or reuse saved media. JPEG, PNG and WebP uploads are decoded and converted to WebP. Simple PDFs are stored as raw files. Maximum 5 MB. Existing HTTPS documents including the managed DOCX are supported. Media URLs are public even for drafts. Remove unused links in the editor. Before deleting anything in Cloudinary, verify no drafts, live records, backups or previous static releases still need it.
- Export a JSON backup before large edits. Load previous revision stages one prior snapshot. Confirm restore replaces the full document after validation and a revision check. Passwords and media bytes are excluded. After a password change the Firestore hash supersedes the bootstrap hash. End all sessions revokes all cookies. For lockout recovery rotate JWT_SECRET and the bootstrap hash, then reset only portfolioV2/account from a trusted Firebase administrator session.
- For rollback disable the publishing variable, restore a known good Pages artifact and use a compatible backend release with the same security protections. Do not redeploy the exposed static root. Restore content from a reviewed backup if needed.
