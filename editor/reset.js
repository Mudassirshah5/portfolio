const byId = (id) => document.getElementById(id);
const notice = byId("notice");
field.form.onsubmit = async (e) => {
  e.preventDefault();
  const password = field.value;
  byId("result").hidden = true;
  if (password !== byId("repeat").value) {
    notice.textContent = "Passwords do not match.";
    return;
  }
  if (
    password.trim().length < 14 ||
    new Set(password).size < 7 ||
    new TextEncoder().encode(password).length > 72
  ) {
    notice.textContent =
      "Use 14 or more characters, including 7 different characters, within 72 bytes.";
    return;
  }
  const submit = field.form.querySelector("[type=submit]");
  submit.disabled = true;
  notice.textContent = "Creating hash…";
  try {
    byId("hash").value = await bcrypt.hash(password, 12);
    field.value = byId("repeat").value = "";
    byId("result").hidden = false;
    notice.textContent = "One step left. Save the hash in Render.";
  } catch {
    notice.textContent = "Could not generate a hash. Reload and try again.";
  } finally {
    submit.disabled = false;
  }
};
byId("copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText(byId("hash").value);
    notice.textContent = "Hash copied.";
  } catch {
    byId("hash").select();
    notice.textContent = "Press Ctrl+C to copy.";
  }
};
