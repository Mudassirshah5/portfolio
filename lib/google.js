const crypto = require("node:crypto");
const { limit } = require("./auth");
const scope = "https://www.googleapis.com/auth/";
const hash = (v) => crypto.createHash("sha256").update(v).digest("base64url");
const requireOk = (ok, message) => {
  if (!ok) throw Object.assign(Error(message), { safe: true });
};
function vault(env, identity, token) {
  const key = crypto.hkdfSync(
    "sha256",
    env.JWT_SECRET,
    "portfolio",
    "google-refresh-v1",
    32,
  );
  const aad = Buffer.from(identity);
  if (typeof token === "string") {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
    cipher.setAAD(aad);
    const value = Buffer.concat([
      cipher.update(token),
      cipher.final(),
    ]).toString("base64");
    return {
      iv: iv.toString("base64"),
      tag: cipher.getAuthTag().toString("base64"),
      value,
    };
  }
  const cipher = crypto.createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(token.iv, "base64"),
  );
  cipher.setAAD(aad);
  cipher.setAuthTag(Buffer.from(token.tag, "base64"));
  return Buffer.concat([
    cipher.update(token.value, "base64"),
    cipher.final(),
  ]).toString();
}
async function call(url, options) {
  const res = await fetch(url, {
    ...options,
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok && url === "https://oauth2.googleapis.com/token") {
    const failure = await res.json().catch(() => ({}));
    if (failure.error === "invalid_grant")
      requireOk(
        false,
        "Google authorization expired or was revoked. Open Connected accounts and reconnect this account.",
      );
    if (failure.error === "invalid_client")
      requireOk(false, "Check your Google OAuth client settings on Render.");
  }
  if (res.status === 429)
    requireOk(false, "Google quota reached. Wait before refreshing again.");
  requireOk(
    res.ok,
    res.status === 403
      ? "Access denied. Check Google API settings, permissions and quota."
      : "Google did not accept the request. Reconnect the account and check setup.",
  );
  return res.json();
}
async function report(item, access, expected, range, connecting) {
  const headers = { Authorization: "Bearer " + access };
  if (item.provider === "analytics") {
    requireOk(
      /^\d{1,18}$/.test(item.ref) && (!expected || expected === item.ref),
      "Check the GA4 property ID and reconnect.",
    );
    return require("./ga4")(item.ref, range, headers, call, connecting);
  }
  if (item.provider === "youtube") {
    const channels = await call(
      "https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&mine=true",
      { headers },
    );
    const name = item.ref.split("/").pop();
    const channel = channels.items?.find(
      (c) =>
        c.id === name ||
        (name.startsWith("@") &&
          c.snippet.customUrl?.toLowerCase() === name.toLowerCase()),
    );
    requireOk(
      channel && (!expected || channel.id === expected),
      "Choose the matching YouTube channel. Save its current @handle or /channel/ ID.",
    );
    if (connecting) return { property: channel.id };
    return require("./youtube").youtube(channel, range, call, headers);
  }
  const sites = await call("https://www.googleapis.com/webmasters/v3/sites", {
    headers,
  });
  const allowed = (sites.siteEntry || [])
    .filter((s) => s.permissionLevel !== "siteUnverifiedUser")
    .map((s) => s.siteUrl);
  const property = (
    expected
      ? [expected]
      : item.ref.startsWith("https://")
        ? [item.ref]
        : ["sc-domain:" + item.ref, "https://" + item.ref + "/"]
  ).find((v) => allowed.includes(v));
  requireOk(
    property,
    "Use an account with access to the saved domain or exact HTTPS property in Search Console.",
  );
  if (connecting) return { property };
  return require("./search").search(property, range, headers, call);
}
function mount(app, db, store, env) {
  const directory = store.doc("accountDirectory");
  app.post("/manage/google", limit(45), async (req, res) => {
    try {
      res.set("Cache-Control", "private, no-store");
      const { action, group, id, verifier, code, challenge, state } =
        req.body || {};
      const locate = (d) =>
        d?.groups.find((g) => g.id === group)?.items.find((i) => i.id === id);
      const item = locate((await directory.get()).data());
      requireOk(
        item && ["youtube", "search", "analytics"].includes(item.provider),
        "Open a saved YouTube, GA4 or Search Console account.",
      );
      const doc = directory.collection("google").doc(id);
      const identity = JSON.stringify([group, id, item.provider, item.ref]);
      async function update(secret) {
        await db.runTransaction(async (tx) => {
          const data = (await tx.get(directory)).data(),
            target = locate(data);
          requireOk(
            target &&
              target.ref === item.ref &&
              target.provider === item.provider,
            "Account changed. Reload first.",
          );
          if (secret) {
            tx.set(doc, secret);
            target.connected = true;
          } else {
            tx.delete(doc);
            delete target.connected;
          }
          data.revision = crypto.randomUUID();
          tx.set(directory, data);
        });
      }
      if (action === "disconnect") {
        await update(null);
        return res.json({ ok: true });
      }
      const client_id = env.GOOGLE_CLIENT_ID,
        client_secret = env.GOOGLE_CLIENT_SECRET,
        redirect_uri = env.ORIGIN + "/admin/";
      requireOk(
        client_id?.endsWith(".apps.googleusercontent.com") && client_secret,
        "Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in Render first. See the Google setup guide in Accounts.",
      );
      if (action === "start") {
        requireOk(
          /^[\w-]{43}$/.test(challenge) && /^[\w-]{43}$/.test(state),
          "Invalid sign-in request.",
        );
        const scopes =
          item.provider === "youtube"
            ? ["youtube.readonly", "yt-analytics.readonly"]
            : item.provider === "analytics"
              ? ["analytics.readonly"]
              : ["webmasters.readonly"];
        const params = new URLSearchParams({
          client_id,
          redirect_uri,
          scope: scopes.map((s) => scope + s).join(" "),
          response_type: "code",
          access_type: "offline",
          prompt: "consent select_account",
          state,
          code_challenge: challenge,
          code_challenge_method: "S256",
        });
        return res.json({
          url: "https://accounts.google.com/o/oauth2/v2/auth?" + params,
        });
      }
      const connect = action === "finish";
      requireOk(
        connect
          ? typeof code === "string" &&
              code.length < 4096 &&
              /^[\w-]{43}$/.test(verifier) &&
              hash(verifier) === challenge
          : action === "read" && item.connected,
        "Reconnect this account.",
      );
      const stored = connect ? null : (await doc.get()).data();
      if (!connect)
        requireOk(
          stored?.value && stored.property,
          "Connection missing. Reconnect from Connected accounts.",
        );
      const params = connect
        ? {
            grant_type: "authorization_code",
            code,
            code_verifier: verifier,
            redirect_uri,
          }
        : {
            grant_type: "refresh_token",
            refresh_token: vault(env, identity, stored),
          };
      const token = await call("https://oauth2.googleapis.com/token", {
        method: "POST",
        body: new URLSearchParams({ ...params, client_id, client_secret }),
      });
      requireOk(
        token.access_token && (!connect || token.refresh_token),
        "Allow read access and reconnect.",
      );
      if (!connect && token.refresh_token) {
        // A concurrent disconnect or reconnect must win over a late refresh.
        await db.runTransaction(async (tx) => {
          const current = (await tx.get(doc)).data();
          requireOk(
            current?.value === stored.value && current?.iv === stored.iv,
            "Connection changed. Refresh this report.",
          );
          tx.set(doc, {
            ...vault(env, identity, token.refresh_token),
            property: stored.property,
          });
        });
      }
      const data = await report(
        item,
        token.access_token,
        stored?.property,
        req.body.range,
        connect,
      );
      if (connect)
        await update({
          ...vault(env, identity, token.refresh_token),
          property: data.property,
        });
      res.json(data);
    } catch (e) {
      res.status(400).json({
        message: e.safe
          ? e.message
          : "Could not load Google analytics. Retry or reconnect.",
      });
    }
  });
}
module.exports = { mount, vault, report };
