# Keep your portfolio current

## Each update

1. Sign in at the Render service under /admin/. If it has been idle, let it wake up. If it shows a retry time, wait that long before trying again.
2. Open **Backup & security → Backup and recovery → Export saved data** before a batch of changes. Keep that file private and date the copy.
3. Choose a section from the sidebar or phone selector. Pick an existing record or **New record**. Use clear titles, real dates, HTTPS links and specific outcomes you can support. Preview on desktop and at phone width.
4. **Save as draft** keeps the edit private. Choose **Review → Publish now** once to make it public. Visitors get approved changes when they open the page or return to that tab after ten seconds.
5. **Check sync** checks both the live API and static release. GitHub checks twice an hour and automatically publishes changed HTML, project and article pages, and sitemap. Scheduled checks may run late. GitHub may disable schedules after 60 days without repository activity. Re-enable under Actions → Publish portfolio. Older public copies can remain cached.

## What to edit

| Where | What changes |
| --- | --- |
| Profile & website | Intro, photo, availability, contact, social links, site title and description. Check the full name and profile image after editing. |
| Projects and Articles | Summaries, categories, images, detail text and links. Keep existing IDs to preserve shared URLs. New entries use the same card styles, animations and detail templates after the next build. |
| Skills | Reuse the exact category spelling. The bar counts records in that group. It makes no claim about proficiency. |
| Education, Experience, Internships, Achievements and Certifications | Update dates, evidence and outcomes. Check the CV for duplicates. |
| CV | Upload a reviewed public file if needed. Printing and ATS text use the website data. The separate uploaded file must be kept up to date manually. |
| Media library | Copy and reuse public asset links. Upload JPEG, PNG, WebP or a simple PDF up to 5 MB. Never upload sensitive files, even to a draft. Removing a link leaves the original on Cloudinary. |
| Analytics | Import search and social data locally, then download a report. See the instructions below. |

## Monthly checks

- Check Render bandwidth, build minutes and instance hours, Firestore usage, Cloudinary credits and GitHub billing before large imports or releases. Stay on free plans and avoid keep-alive services.
- Download recent media originals separately. Keep private exports off the website. Verify a restore in a disposable environment after major changes.
- Open links and downloads on a phone. Check search snippets and sharing previews. A social network may cache an older image.
- Before code changes run the tests in README.md. Review dependency advisories and retest updates. Keep the font licenses with the files. The italic Fraunces file is a single weight derived from the OFL variable font at weight 510.
- If a save reports a conflict, keep a private copy of unsaved text, reload, compare and reapply it. To undo a mistake see [rollback](PUBLISH.md#if-anything-goes-wrong).

## Download a performance report

1. Open Analytics. It starts in sample mode with fictional figures. Click **Import CSV** to replace them. Choose **Try sample data** to reset to the example.
2. For your own report, export CSV from Google Search Console Performance. Unzip it. Select one or more English files together, one per dimension (Dates or Chart, Pages, Devices, Queries and Countries). Use a single site and reporting period.
3. Optionally download the social CSV template. Fill in the publication date, platform, account alias, post label, views, likes, comments and shares for each post. Use comparable observation periods. Unknown counts should not be entered as zero. This is a manual import.
4. Choose the files together, up to 1 MB each. Date filters apply to daily search rows and publication dates. Aggregated search files retain their original period. Include 14 consecutive dates for a weekly comparison.
5. Click **Download AI report** for the current account, breakdown and date range. For the complete unfiltered export, expand **Review AI report before sharing** and select **Download this profile’s full report (.txt)**. Review page paths and labels for sensitive details before sharing. The report includes instructions for an AI reviewer. Upload it yourself to your preferred assistant. Use **Clear view** to remove the imported rows from this tab. The downloaded file stays on your device.

The dashboard uses a local, rule-based analysis model. The optional Python command uses the same model via Node 24. No API key or Python packages are needed. Run from the source folder with Python 3.10+ and a new output filename.

```sh
python3 tools/analytics.py Pages.csv Chart.csv social.csv --out review.txt
```

Omit files you do not have. Optional flags are `--start YYYY-MM-DD` and `--end YYYY-MM-DD`. Scheduling is a reserved section only. There are no posting jobs, connected accounts or automatic uploads.

## Reading the charts

Switch between Social media and Google Search. Tap a metric to chart it. Hover, tap or use the arrow keys on a date chart to inspect points. Search and sort the table to find individual posts. Table search only affects the table.

The last 7, 28 or 90 days end at the latest recorded date for the selection. Changes are relative to the preceding equal period, shown only if both periods have daily records and a nonzero baseline. Dates without rows are omitted. A dash means a value is unavailable. Social results group the reported totals for posts by publication date. They do not measure the date each view occurred. Engagement rate divides total likes, comments and shares by total views. Google click-through rate divides total clicks by total impressions. Average position is weighted by impressions where reported. Lower position numbers indicate better ranking.

Data is held in the current tab only. No account sync, scheduling, publishing or third-party AI calls are enabled by the charts.

## Connected accounts

See [YouTube setup](YOUTUBE-SETUP.md). The authenticated editor uses a separate Firestore document at `portfolioRevision/accountDirectory` for profile names and public references. It is excluded from site exports, restores and public snapshots. Back it up separately if needed. Before using real client names, verify Firestore rules deny direct client reads and writes to this document. Use aliases and keep credentials out of the directory. The demo stores temporary samples in memory. This version makes no social API calls.

## Analytics by profile

Choose Personal, BazUp Media or a client at the top of Analytics. Use **+ Add client** for a new profile. **Manage accounts** and **View analytics** keep your current selection. Choose **All accounts** for combined social results within this profile or pick one platform and account for its charts and AI report.

By default imports stay in this tab until refresh. Use one combined social CSV per profile, with one row per post and the account handle without @. Import social and search separately or together. Replacing one source keeps the other. A search import replaces every previous search breakdown for that profile, so select all the files for one property and period together. Check the file belongs to the selected owner before importing. Account buttons look for matching platform and handle labels. Saved links alone do not supply statistics. Samples are fictional and new clients start empty. The full report under Review AI report includes all imported sources for this profile.

## Homepage photo and preview

Open **Profile & website** and use **Homepage background** at the top. Choose the included AI mountain sunrise, the original illustration or upload a JPEG, PNG or WebP up to 5 MB and 18 megapixels. The portrait stays separate. **Keep in view** sets the focal point and **Crop zoom** changes the crop without overwriting the image.

Use **Preview homepage** and **Phone width** to check the text and crop. Close the preview, then **Save as draft** to keep the selection private. Uploads go to the configured media service before a record is saved. Use only images suitable for public hosting. Replacing an image keeps the old Cloudinary file. The demo simulates storage in memory.

Profiles without a background setting use the bundled sunrise. Choosing **Original illustration** stores an empty background. Publication updates the live website automatically. Update the backend and editor together so validation recognizes the new fields.

## Dashboard and navigation

Use the expandable sidebar groups on desktop or the grouped dropdown on mobile. **Website → Skills, CV & more** holds skills, certifications, achievements, experience, education, internships and CV. Select a recent edit to open that record. **Pending drafts** lists new drafts and edits awaiting approval. Website counts refer to approved editor records. Check Publication separately for the deployed version.

Personal, BazUp Media and client shortcuts open Analytics. The dashboard shows the number of saved references and clients. It excludes fictional sample results. When you import social data in this tab, the dashboard summarizes all dates for that profile, including views, engagement rate and the post with the most likes, comments and shares combined. Live synchronization is still off. Preferences stores only the dashboard color theme on your device.

## Editing and uploading

Use **Basics** for the main content, **Details** for optional fields and display settings, and **Review** to check a summary before approval. You can open any step directly. **Preview** and **Save as draft** stay available throughout. Required fields are marked with an asterisk. The editor opens the relevant step if a required field is missing. Delete, unpublish and discard actions are on Review when applicable.

Drop a file on an upload area or select it from your device. Images can be JPEG, PNG or WebP. Document fields accept PDF. The limit is 5 MB per file and 18 megapixels per image. Under **Projects → Details → More files and links**, add up to eight gallery images together or paste HTTPS links. Reuse previously attached files through **Use a saved file or paste a link**. Removing a file detaches its reference when saved. Uploads are processed immediately and can remain in Cloudinary even if edits are discarded.

In **Profile & website → Basics**, choose **Homepage background** to reach the crop controls. **Details → Homepage settings** includes checkboxes for hiding sections.

## Step 30.1F · Clients and social accounts

Open **Social media → Clients** to see all client profiles. Use **+ Add client**, type a name or alias, choose Active, Prospect or Paused and optionally add a private note. Older profiles appear as Active until edited. Status is for organizing your list. It does not change Google permissions or schedule anything. Search by client, handle, account label or platform. **Edit client** updates the existing profile without changing its ID or references.

Choose **Accounts** on a client card to add a public link. A short label such as Main channel helps identify it. Use the account filters to see saved or unused platforms. **Saved only** means the link is stored. **Imported results** means this tab has matching CSV rows. Live sync remains off. Choose **Analytics** beside an individual social link to filter by platform and handle. Use the handle without @ in the CSV, even when the account has a custom label. The client card’s Analytics button opens the overall profile. Google Analytics and Search Console identifiers do not grant access.

**Export private directory** downloads all profiles, labels, public references and private notes in an unencrypted JSON file regardless of search filters. Keep this separate from AI reports and public files. There is no directory import in this version. Use sample information in the temporary preview. Never store passwords, tokens or confidential client details in notes. Before production use, verify that Firestore rules block direct access to the private directory. To delete a client, remove that profile’s saved references first, then choose Remove client. This deletes its notes too.

## 30.1G · Browser storage and reporting

- Choose **BazUp Media → Google Search**. Use the Dates menu for page, country, device or anonymized query details. Only imported breakdowns appear after an import. Each profile supports one search property at a time. Saved account references do not sync data.
- **Save in browser** keeps the profile’s parsed imports in IndexedDB on this device and site. Use **Update saved copy** after another import. Reload to restore the saved copy. This is unencrypted, persists after sign-out and is excluded from server backups. Keep your original exports. Avoid shared browsers. Preview data does not transfer to production.
- **Delete saved copy** removes the local copy. Then use **Clear view** to remove results from this tab. Deleting a client removes the local copy here. Clear other devices separately.
- **Client report** downloads a printable HTML summary for the selected source, account and period. Open it and choose Print → Save as PDF. Table search and pagination only affect the screen. Check public labels and paths before sharing.

## 31.2 · Homepage titles and introduction

Open **Profile & website → Basics**. In **Hero headline**, separate each title with a middle dot (·). Put your main role first because it also appears in the browser tab. A single title stays still. Visitors can pause the rotation. When JavaScript is off or reduced motion is on, the page displays the complete list.

**Intro** appears on both the homepage and web CV. Use **Homepage background** for the landscape and **Photo** for the portrait. A vertical photo with a little room above your head works best.

## 31.3 · Homepage statistics

The homepage links each number to its supporting page. Projects and certifications count published records. The skills and article totals appear beside their section links. Hiding a homepage section also hides its associated figures.

The homepage shows skills, projects and certifications. The search campaign stays in the CV and project history.

## Projects and messages

Set each project’s category and status. Preview it, check the evidence links and keep the two former businesses marked Closed. The homepage studio uses the BazUp Media project. Update that record when services change.

Open **Messages** for inquiries. See [Gmail setup and inbox controls](CONTACT-SETUP.md).
