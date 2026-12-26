# YouTube setup for Personal, BazUp Media and clients

## Step 30.1 · Save a channel

Use a sample name and public handle in the temporary preview. Preview edits disappear on restart. In your installed dashboard, only the admin manages the directory.

1. Open **Connected accounts** below Analytics.
2. Pick **Personal**, **BazUp Media** or **+ Add client**. For a client, use a short alias. Check the name above the YouTube card.
3. Select **+ Add channel**. For Personal, try **Use website link**. Otherwise open YouTube, select your picture, switch to the right channel and choose **View your channel**. Copy the channel address or its @handle. For clients ask for the public link.
4. Click **Save**. Open the saved link and check the channel name and picture. If you see the wrong channel, use **Edit**. Removing a link leaves the YouTube channel untouched.
5. Repeat for the other profiles. You can save several channels under each name. To remove a client, remove their saved links first.

**No live connections** is expected. Saving a link does not give access to analytics. The directory does not provide client logins or change your public website. Never share your admin login.

## Prepare your own channel first

1. Sign in to [Google Cloud](https://console.cloud.google.com/projectcreate) with your Google account. Create a project named **Portfolio Analytics**. Skip the paid trial and billing. Stop if asked for payment.
2. Make sure **Portfolio Analytics** is selected at the top. Open [YouTube Data API v3](https://console.cloud.google.com/apis/library/youtube.googleapis.com) and click **Enable**. If you see **Manage**, it is already enabled.
3. Do the same for [YouTube Analytics API](https://console.cloud.google.com/apis/library/youtubeanalytics.googleapis.com). Both services have usage limits.
4. Pause here. You do not need an API key or password for this step.

## Step 30.2 · Still to build

A secure Google permission screen and server callback must be added before automatic reports can work. Start with your own channel and read-only access. Google test authorizations can expire after seven days. Before adding real clients, check Google's verification requirements and the app's privacy and data deletion controls.

Each client should sign in directly with Google and approve their own channel access using a separate authorization flow. Never collect a client password, security code or access token. Do not put Google credentials in chat, GitHub or the preview.
