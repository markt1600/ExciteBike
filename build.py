"""Run python build.py to create the standalone game, including WebGL textures."""
import base64
import json
from pathlib import Path
import re
import sys

root = Path(__file__).resolve().parent
output = Path(sys.argv[1]) if len(sys.argv) > 1 else root / 'Turbo Trail.html'
images = {
    path.stem: 'data:image/webp;base64,' + base64.b64encode(path.read_bytes()).decode('ascii')
    for path in sorted((root / 'assets').glob('*.webp'))
}
html = (root / 'index.html').read_text(encoding='utf8')
html = html.replace('assets/cover.webp', images.pop('cover'))
html = html.replace('<script src="js/core.js">', '<script>window.embeddedArt='
                    + json.dumps(images) + '</script><script src="js/core.js">')
html = re.sub(r'<script src="(js/[^"]+)"></script>',
              lambda m: '<script>' + (root / m[1]).read_text(encoding='utf8') + '</script>', html)
output.write_text(html, encoding='utf8')
