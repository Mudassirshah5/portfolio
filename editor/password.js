const field = document.getElementById("login-password");
const toggle = document.getElementById("reveal-password");
function reveal(show) {
  field.type = show ? "text" : "password";
  toggle.setAttribute("aria-label", show ? "Hide password" : "Show password");
  toggle.title = toggle.getAttribute("aria-label");
  toggle.querySelector("line").style.display = show ? "" : "none";
}
toggle.onclick = () => {
  reveal(field.type === "password");
  field.focus({ preventScroll: true });
};
field.form.addEventListener("submit", () => reveal(false));
window.addEventListener("pagehide", () => reveal(false));
reveal(false);
