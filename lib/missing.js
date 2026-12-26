// Absolute destinations also work from deeply nested GitHub Pages error URLs.
module.exports = (base) => `<!doctype html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Page not found · Mudassir Shah</title><meta name="robots" content="noindex">
<style>
html{background:#faf9f3;color:#102f32;font:18px/1.6 system-ui}
body{display:grid;align-content:center;margin:auto;width:min(88%,820px);min-height:96vh}
h1{font:normal clamp(2.6rem,7vw,5.8rem)/1.05 Georgia;letter-spacing:-.05em;margin:.2em 0}
nav{display:flex;gap:12px;flex-wrap:wrap}a{padding:12px 20px;border-radius:40px;background:#006e65;color:white}
@media(prefers-color-scheme:dark){html{background:#091f23;color:#f4f5ec}a{background:#8fe6cf;color:#102f32}}
</style></head><body><main><strong>Mudassir. / 404</strong>
<h1>Page not found.</h1><p>The link may be old or the page may have moved.</p>
<nav><a href="${base}">Return home</a><a href="${base}projects.html">Explore projects</a></nav></main><script>
if (location.href.startsWith("${base}")) {
  const script = document.createElement("script");
  script.src = "${base}site.js";
  document.body.append(script);
}
</script></body></html>`;
