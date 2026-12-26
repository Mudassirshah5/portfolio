"""Offline batch export using the dashboard's exact analysis model and Node 24."""
import argparse
import datetime
import json
from pathlib import Path
import subprocess

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("files", nargs="+", type=Path)
    parser.add_argument("--start", type=datetime.date.fromisoformat)
    parser.add_argument("--end", type=datetime.date.fromisoformat)
    parser.add_argument("--out", type=Path, default=Path("portfolio-report.txt"))
    args = parser.parse_args()
    if len(args.files) > 6 or any(p.stat().st_size > 1_000_000 for p in args.files):
        parser.error("Choose up to six files of 1 MB or less each.")
    payload = [ [p.read_text(encoding="utf-8-sig") for p in args.files],
                str(args.start or ""), str(args.end or "") ]
    result = subprocess.run(["node", "-e", """
const model = require('./editor/analytics.js')
const [files,start,end] = JSON.parse(require('fs').readFileSync(0,'utf8'))
try { process.stdout.write(model.generate(files.map(model.parse),start,end)) }
catch(error) { console.error(error.message); process.exitCode=1 }
"""], cwd=Path(__file__).resolve().parents[1], input=json.dumps(payload),
        encoding="utf-8", capture_output=True)
    if result.returncode:
        parser.error(result.stderr.strip())
    if args.out.exists():
        parser.error("Choose a new output filename with --out.")
    with args.out.open("x",encoding="utf-8") as target:
        target.write(result.stdout)
    print(args.out)

if __name__ == "__main__":
    main()
