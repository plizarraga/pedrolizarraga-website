# /// script
# dependencies = ["fonttools==4.69.1", "brotli"]
# ///
"""Puts the text font inside a post's SVG diagram. Usage: uv run scripts/embed-diagram-font.py <diagram.svg>

The page shows a diagram as an image, and an image cannot use the page's fonts. This embeds Atkinson Hyperlegible Next
with the printable ASCII characters, any other letter the diagram uses, such as the accents of a Spanish one, and the
weights from 400 to 700. Changing the diagram's text needs a new run only when it adds a new letter of that kind.
"""
import base64
import re
import sys
from io import BytesIO
from pathlib import Path

from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

FONT = "src/assets/fonts/atkinson-hyperlegible-next/atkinson-hyperlegible-next-latin-wght-normal.woff2"
FACE = re.compile(r"@font-face \{[^}]*\}")

svg = Path(sys.argv[1])
source = svg.read_text()
if len(FACE.findall(source)) != 1:
    sys.exit(f"{svg}: needs exactly one `@font-face {{ }}` rule in its <style>, which this fills in.")

font = instantiateVariableFont(TTFont(Path(__file__).resolve().parent.parent / FONT), {"wght": (400, 700)})
subsetter = Subsetter(Options(flavor="woff2"))
subsetter.populate(unicodes=range(0x20, 0x7F), text=source)
subsetter.subset(font)
font.flavor = "woff2"
data = BytesIO()
font.save(data)
encoded = base64.b64encode(data.getvalue()).decode()
rule = f"@font-face {{ font-family: 'Atkinson Hyperlegible Next'; font-weight: 400 700; src: url(data:font/woff2;base64,{encoded}) format('woff2'); }}"
svg.write_text(FACE.sub(lambda _: rule, source))
print(f"Wrote {svg}: font of {len(data.getvalue())} bytes")
