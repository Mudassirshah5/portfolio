# Publish when you are ready

**Only you should publish this release.** The website ZIP contains the reviewed public sample and works without the editor. Your new site should be built from your checked records. Keep the full handoff, backups and private exports off GitHub Pages.

## Preview on your computer

Unzip website.zip. In the folder containing index.html, run the following command and visit http://127.0.0.1:3042/ in your browser. Stop it with Ctrl+C.

```sh
python3 -m http.server 3042 --bind 127.0.0.1
```

For the full source, use the bundle below, or extract portfolio-complete.zip into an empty directory. The editor needs a separate server. [README](README.md#test-the-editor-safely) explains how to run it with a disposable database.

## One-time move to your existing hosting

1. **Make a private copy.** Save the original backup, phase 15 archive and new bundle on another device. Pause editing. Back up current Firestore records, rules and original media separately. Check that you can open the backups. The supplied archive only contains previously accessible material.
2. **Check security and free usage.** Review the old Render file locations and logs. Replace potentially exposed credentials and revoke old sessions. Verify Firestore rules and permissions. Confirm Render Free, Firebase Spark, Cloudinary Free and included GitHub usage. See [security steps](README.md#secure-the-existing-services-first).
3. **Protect the live site before pushing.** In Render, pause automatic deploys. In GitHub, set Settings → Pages → Source to GitHub Actions. Leave the repository variable PUBLISH_PORTFOLIO unset. Keep your last working Pages files available for rollback.
4. **Open the new branch locally.** In an existing clean clone, use the following commands with the actual bundle path. If using the extracted source or an existing portfolio-finishing checkout, skip the two Git commands. Use Node 24.

```sh
git fetch /path/to/portfolio.bundle refs/heads/portfolio-finishing:refs/heads/portfolio-finishing
git switch portfolio-finishing
npm ci
npm test
npm run build
node tools/check-release.js
```

5. **Review your real content.** Follow the [private comparison steps](README.md#preserve-and-reconcile-content). Compare the three legacy achievement records, BazUp dates, every private change, the original CV file, social links and media with the new version. Keep the improvements in the new copy where accurate. Test your reviewed candidate in the emulator and compare its export. Never commit private files.
6. **Review changes against current main.** Resolve any newer edits before merging. Use Git history so replaced files are removed correctly. Avoid copying new files over the old site. When ready, merge and push yourself and check the GitHub test run.
7. **Start Render manually.** Follow [private inbox and Gmail setup](CONTACT-SETUP.md) before accepting submissions. Keep the free instance. Set Node 24, build command `npm ci --omit=dev`, start command `npm start` and health path `/health`. Use [.env.example](.env.example) and [the exact settings](README.md#owner-release-sequence). Store actual values only in Render. Deploy manually, open /admin/ and sign in. A successful health check alone cannot confirm database access.
8. **Import once.** Export any data already present. Under Backup & security → Backup and recovery, load the reviewed candidate and confirm only after checking its contents. Approved data becomes public on Render. Check /api/snapshot, preview each section and test media delivery. Use non-sensitive material. Keep any private draft text out of the public snapshot.
9. **Release Pages.** See automatic publishing below.
10. **Verify.** Visit https://mudassirshah5.github.io/portfolio/ signed out. Compare release.json with the approved revision via the editor. Test a real phone, the CV, project files, original certificates, email, WhatsApp and social links. Verify an unknown nested URL shows the error page. Submit the sitemap if you use Search Console. Search engines decide when to index.

## If anything goes wrong

If the build fails, leave the last working Pages release in place. For a content mistake, export current data, load the previous revision or a checked private export, review and confirm, then rerun publication. The editor retains only one previous revision. For code, use the last known safe Git revision and matching verified static release. Keep the old unrestricted server offline. Verify the restored version signed out.

## Automatic publishing

Publish now updates the live version. GitHub checks for a changed public revision at minutes 13 and 43 each hour. Scheduled jobs can be delayed or skipped. Public standard runners only. Render can wake for a check. No paid service or long-lived token is required. If the build fails, check Actions → Publish portfolio. For a manual retry choose Run workflow on main. Inactive public repos can have schedules disabled after 60 days. Re-enable this workflow if needed. Google and other crawlers choose when to revisit.

For immediate dispatch, optionally create a fine-grained GitHub token scoped to only this repository with Actions read and write. It can run workflows, so keep it private, set an expiration and store only in Render as PAGES_DISPATCH_TOKEN. The scheduled check still runs if the token expires. Do not use a broad personal token.

## Forgotten password

Open the Render editor and click Forgot password. Create the replacement bcrypt hash privately. In Render → portfolio → Environment, replace ADMIN_PASSWORD_HASH with that hash and save and deploy. This replaces any prior dashboard password and invalidates previous sessions. Keep the new password in your password manager and keep the hash private.
