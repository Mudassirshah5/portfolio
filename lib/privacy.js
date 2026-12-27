module.exports = function privacy(profile, escape) {
  const email = escape(profile.email);
  return `<div class="reading">
  <small>BazUp Media Analytics Dashboard · Updated 27 December 2026</small>
  <h1>Privacy policy</h1>
  <p>${escape(profile.name)} operates this portfolio and the private BazUp Media Analytics Dashboard. You can browse the portfolio without signing in to Google. The dashboard helps its administrator understand how websites and YouTube channels perform.</p>
  <h2>Connecting a Google account</h2>
  <p>When you approve a connection, the dashboard uses Google OAuth to request read-only access to the service you choose. Google handles sign-in. The dashboard does not receive your Google password.</p>
  <ul>
    <li><strong>YouTube</strong> provides channel identity, video details, views, watch time, subscriber changes and engagement reports.</li>
    <li><strong>Search Console</strong> provides site properties, search queries, landing pages, clicks, impressions, rankings and sitemap status.</li>
    <li><strong>Google Analytics</strong> provides traffic and event statistics, including referrals, device types, approximate locations and visitor actions.</li>
  </ul>
  <p>The dashboard uses these data to check account access, display trends, suggest content improvements and prepare reports. These permissions cannot upload or delete videos or change your analytics settings. The app does not sell Google user data, use it for advertising or train general-purpose AI models with it.</p>
  <h2>Storage, sharing and removal</h2>
  <p>Render hosts the dashboard server. Google Cloud Firestore stores saved account references and encrypted refresh tokens so the server can request updated reports. The server uses short-lived access tokens and sends report results to the signed-in administrator. Connecting an account does not publish its reports on this site.</p>
  <p>Disconnecting in <strong>Connected accounts</strong> deletes the stored refresh token. Remove the saved account separately to clear its reference. You can also revoke permission in <a href="https://myaccount.google.com/connections">Google Account connections</a>. Revoking permission stops future access but does not erase previously downloaded reports or data held by Google.</p>
  <p>The administrator can export reports for the relevant account owner or client. Downloads and browser-saved imports remain until deleted by the person holding them. Contact the operator below to request deletion of saved information or report copies.</p>
  <p>Use and transfer of information received from Google APIs follows the <a href="https://developers.google.com/terms/api-services-user-data-policy">Google API Services User Data Policy</a>, including its Limited Use requirements. YouTube integrations use YouTube API Services. See <a href="https://policies.google.com/privacy">Google’s Privacy Policy</a> and the <a href="https://www.youtube.com/t/terms">YouTube Terms of Service</a>.</p>
  <h2>Visiting the portfolio</h2>
  <p>This site remembers your theme and cookie choice in your browser. If you allow analytics, Google Analytics uses cookies to measure visits, traffic sources, device information and interactions such as CV download clicks and contact actions. You can decline or withdraw consent through <strong>Cookie settings</strong> in the <a href="index.html">homepage</a> footer. This policy page does not load the analytics tag.</p>
  <p>GitHub Pages serves the public site. Render supplies published updates and Cloudinary serves media. These providers may process technical details such as IP addresses and browser information when handling requests.</p>
  <h2>Contact and privacy requests</h2>
  <p>Sending the contact form stores your name, email, optional phone number, subject and message in the private inbox so the operator can respond. Google Apps Script may send an email notification containing these details. Messages remain until deleted. Using WhatsApp or your email app instead opens the selected service with your draft.</p>
  <p>For questions, corrections or deletion requests, email <a href="mailto:${email}">${email}</a>. Identify the relevant account or message. Please do not send passwords or access tokens.</p>
  </div>`;
};
