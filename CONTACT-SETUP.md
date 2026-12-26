# Connect the inbox to Gmail

The private preview uses sample data and simulated email. Use fake details there. Try **Retry demo** as the subject, open **Messages**, open the message and choose **Retry notification**. Preview data resets on restart.

## 1. Protect the database

- Back up your Firestore rules and records privately. Use the existing Spark project. The Render server uses the Firebase Admin SDK and creates the portfolioMessages collection on the first submission.
- In Firebase → Firestore → Rules, check that direct client access is denied for both portfolioMessages and portfolioRevision. The following lines go inside the existing database documents block. A broader matching allow rule can still grant access. Review overlapping rules before publishing. Preserve rules needed by other apps.

```
match /portfolioMessages/{id} { allow read, write: if false; }
match /portfolioRevision/{id} { allow read, write: if false; }
```

- In the rules simulator verify that signed-out and ordinary signed-in clients cannot list, read or write either collection. The editor talks to your authenticated server. Keep the service account in Render secret files only.
- Public page builds, editor content backups and analytics exports exclude messages. Keep only messages you need. Deleting a message does not delete any email copy or stop an email already in progress.

## 2. Give Google permission once

1. Sign in with the Gmail account that should send notifications. Open [Google Apps Script](https://script.google.com/) and choose **New project**.
2. Replace the contents of Code.gs with all of [Notify.gs](tools/Notify.gs). Save. Keep the project private.
3. From the function menu at the top choose **authorizeMail**. Click **Run**, review the code and allow the send-mail permission in your own Google account. Wait for **Execution completed**. This creates a private key once and sends no email.
4. Open the gear icon **Project Settings** and scroll to **Script properties**. Refresh if needed. Keep the automatically generated **MAILAPP_SECRET**. Copy its value to a private password manager for Render. Never post the value in chat or save it to GitHub.
5. Choose **Edit script properties → Add script property**. Add **NOTIFY_TO** with your destination Gmail address and save both properties.
6. Choose **Deploy → New deployment → Web app**. Set **Execute as** to yourself and **Who has access** to **Anyone**. The server signs each request and the script rejects invalid signatures. If your organization blocks this setting, leave notifications off. The inbox still works.
7. Copy the web app URL ending in /exec. When updating the script later use Manage deployments and select a new version.

## 3. Connect Render when ready to release

Follow [the release checklist](PUBLISH.md) first. Saving Render settings can start a deploy. Under your portfolio service → Environment, set **MAILAPP_URL** to the /exec URL and **MAILAPP_SECRET** to the same secret. Keep ORIGIN set to the exact HTTPS origin of the Render service without a trailing slash. Keep the server and public addresses in lib/render.js aligned with your hosting. Use the existing free plans. No scheduler or paid add-on is required.

## 4. Verify with your own test message

1. After you activate the updated server, use the form on its homepage with a second email address you control. Confirm your message appears once under **Messages**. Test again from GitHub Pages after you release it.
2. Refresh Messages. **Accepted by MailApp** means Google accepted the send request. Check Gmail and Spam for actual arrival. Click Reply and check that the recipient is your visitor address. Visitor addresses are self-reported.
3. **Mail setup needed** means the Render settings are missing or invalid. For **Notification failed**, check Apps Script executions, permission, the two secret values, deployment URL and remaining free quota. Fix the cause and choose **Retry notification**. For a stuck **Sending** status, refresh after one minute. Check Gmail before retrying an uncertain send.
4. Search covers loaded records. Choose **Load older messages** to include the next 50. The unread count covers the entire active inbox. Opening a message marks it read. Archive preserves the record. Delete requires confirmation.

## Limits

The form saves first. A failed email leaves the message in Firestore. Notifications get one automatic attempt and manual retries. The script retains successful message IDs for seven days to reduce duplicate sends. Network interruptions can still cause uncertainty. MailApp provides no inbox placement, open or read receipts. Google applies daily limits. Monitor Render, Firestore and Apps Script usage. The per-IP limit of five attempts per 15 minutes resets when the free instance restarts. The form also checks field lengths, origin, link counts and a hidden bot field. No filter prevents every spam submission. Direct email and WhatsApp open separate apps and bypass the inbox.
