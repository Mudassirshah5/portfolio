// Standalone Apps Script. Deploy as yourself. Never accept a recipient from a visitor.
function doPost(event) {
  function reply(ok, id) {
    return ContentService.createTextOutput(
      JSON.stringify({ ok: ok, id: id }),
    ).setMimeType(ContentService.MimeType.JSON);
  }
  try {
    const props = PropertiesService.getScriptProperties();
    const secret = props.getProperty("MAILAPP_SECRET");
    const recipient = props.getProperty("NOTIFY_TO");
    if (
      !secret ||
      secret.length < 32 ||
      !recipient ||
      event.postData.contents.length > 24000
    )
      return reply(false);
    const { payload, signature } = JSON.parse(event.postData.contents);
    const expected = Utilities.base64Encode(
      Utilities.computeHmacSha256Signature(
        payload,
        secret,
        Utilities.Charset.UTF_8,
      ),
    );
    if (typeof signature !== "string" || signature.length !== expected.length)
      return reply(false);
    let difference = 0;
    for (let i = 0; i < expected.length; i++)
      difference |= signature.charCodeAt(i) ^ expected.charCodeAt(i);
    if (difference) return reply(false);
    const m = JSON.parse(payload);
    if (
      !Number.isFinite(m.time) ||
      Math.abs(Date.now() - m.time) > 300000 ||
      /[\r\n]/.test(m.subject + m.email)
    )
      return reply(false);
    const lock = LockService.getScriptLock();
    lock.waitLock(5000);
    try {
      const key = "sent_" + m.id;
      if (props.getProperty(key)) return reply(true, m.id);
      if (MailApp.getRemainingDailyQuota() < 1) return reply(false);
      MailApp.sendEmail({
        to: recipient,
        replyTo: m.email,
        subject: "[Portfolio] " + m.subject,
        body: [
          "Name: " + m.name,
          "Email: " + m.email,
          "Phone: " + (m.phone || "Not supplied"),
          "",
          m.message,
          "",
          "Reference: " + m.id,
        ].join("\n"),
      });
      props.setProperty(key, String(Date.now()));
      const records = props.getProperties();
      for (const k in records)
        if (
          k.startsWith("sent_") &&
          Number(records[k]) < Date.now() - 7 * 86400000
        )
          props.deleteProperty(k);
      return reply(true, m.id);
    } finally {
      lock.releaseLock();
    }
  } catch (error) {
    return reply(false);
  }
}
function authorizeMail() {
  MailApp.getRemainingDailyQuota();
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty("MAILAPP_SECRET")) {
    const key = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, "");
    props.setProperty("MAILAPP_SECRET", key);
  }
}
