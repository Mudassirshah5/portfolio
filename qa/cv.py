"""Generate and check both A4 themes plus the actual ATS export of the baseline."""
from playwright.sync_api import sync_playwright
from pathlib import Path
from subprocess import check_output
import sys

out = Path(sys.argv[1])
out.mkdir(exist_ok=True, parents=True)
pdf = out / "Mudassir-Shah-CV.pdf"
ats = out / "Mudassir-Shah-ATS.txt"
with sync_playwright() as w:
    b = w.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    p = b.new_page(reduced_motion='reduce')
    p.goto("http://127.0.0.1:3042/cv.html")
    p.evaluate("document.fonts.ready")
    assert 'raw/upload' in p.locator('.cv .btn').get_attribute('href')
    with p.expect_download() as download:
        p.click("#ats")
    download.value.save_as(ats)
    text = ats.read_text()
    assert "127.0.0.1" not in text and "https://mudassirshah5.github.io/portfolio/project-" in text
    rows = p.locator(".cv h1, .cv h2, .cv h3").all_inner_texts()
    for dark in [True, False]:
        p.evaluate("d=>document.documentElement.classList.toggle('dark',d)",dark)
        p.emulate_media(media="print")
        p.pdf(path=pdf, format="A4")
        body = check_output(["pdftotext", "-layout", pdf, "-"]).decode()
        assert body.count("\f") == 3
        assert "AnalysisData" not in body
        for name in rows:
            assert name in text, name
            assert all(part in body for part in name.split()), name
        print("3 A4 pages, ATS and PDF checked",len(rows),"headings, dark",dark)
