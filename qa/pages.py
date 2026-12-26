"""Serve a copy under the GitHub Pages project path and simulate its fallback."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import copytree
from tempfile import TemporaryDirectory
from threading import Thread
from playwright.sync_api import sync_playwright

class Project(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def send_error(self, code, *args):
        if code != 404:
            return super().send_error(code, *args)
        self.send_response(404)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.end_headers()
        self.wfile.write(Path("dist/404.html").read_bytes())

with TemporaryDirectory() as root, sync_playwright() as w:
    copytree("dist", Path(root)/"portfolio")
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(Project, directory=root)) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        base = f"http://127.0.0.1:{server.server_port}/portfolio/"
        b = w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
        p = b.new_page()
        errors = []
        p.on("pageerror", lambda err: errors.append(str(err)))
        p.on("requestfailed", lambda req: errors.append(req.url))
        p.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
        p.route("**/*", lambda r: r.continue_() if r.request.url.startswith(base) else r.abort())
        files = sorted(Path("dist").glob("*.html"))
        for f in files:
            assert p.goto(base + ("" if f.stem == "index" else f.name)).ok
            p.evaluate("document.fonts.ready")
            p.evaluate("Promise.all([...document.images].filter(i=>i.src).map(i=>{i.loading='eager';return i.decode()}))")
            assert p.locator("h1").is_visible()
        assert not errors, errors
        missing = base+"nested/unknown"
        assert p.goto(missing).status == 404
        assert p.locator('meta[name=robots]').get_attribute('content') == 'noindex'
        assert p.locator('h1').is_visible() and errors == [missing], errors
        b.close()
        server.shutdown()
        print(len(files), 'project-path pages passed, including asset loads and a simulated deep 404')
