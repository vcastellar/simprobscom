"""Build the shared stylesheet and refresh its cache key in the static pages."""
import argparse
from hashlib import sha256
from pathlib import Path
import re

from rcssmin import cssmin


ROOT = Path(__file__).resolve().parent
LINK = re.compile(rb'(href="(?:\.\./)*)style_new(?:\.min)?\.css(?:\?v=[\w.-]+)?"')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Report stale files without writing")
    args = parser.parse_args()

    source = (ROOT / "style_new.css").read_text(encoding="utf-8")
    css = (cssmin(source, keep_bang_comments=True) + "\n").encode("utf-8")
    version = sha256(css).hexdigest()[:12]
    target = ROOT / "style_new.min.css"
    url = f'{target.name}?v={version}"'.encode("ascii")

    changes = {}
    if not target.exists() or target.read_bytes() != css:
        changes[target] = css
    for page in ROOT.rglob("*.html"):
        html = page.read_bytes()
        updated = LINK.sub(rb"\g<1>" + url, html)
        if updated != html:
            changes[page] = updated

    if args.check and changes:
        raise SystemExit("Run python3 minify_css.py to update the CSS and its links.")
    for path, data in changes.items():
        path.write_bytes(data)
    print(f"{target.name} ({version}) – {len(changes)} files updated")


if __name__ == "__main__":
    main()
