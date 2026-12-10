#!/usr/bin/env python3
"""Cut the Geist variable fonts down to what the site draws.

    pip install fonttools brotli
    python3 scripts/subset-fonts.py Geist-Variable.woff2 GeistMono-Variable.woff2

Reads the full fonts of a Geist release (https://github.com/vercel/geist-font, SIL OFL 1.1) and
writes app/fonts/<name>.woff2 with:

  - the weight axis limited to 400..700 (the page uses 400, 500, 600 and bold)
  - Latin, Latin-1, Latin Extended-A, Greek, punctuation, currency, arrows, mathematical and
    technical symbols, box drawing, block elements and geometric shapes; Cyrillic and Vietnamese
    are left out (a preview that needs them falls back to the system monospace font)
  - only the layout features the page relies on

Together the two files go from about 141 KB to about 53 KB.
"""
import os
import sys
import tempfile

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

KEEP = [(0x20, 0x7E), (0xA0, 0x17F), (0x2C6, 0x2DC), (0x370, 0x3FF), (0x2000, 0x206F), (0x20A0, 0x20CF),
        (0x2100, 0x27BF), (0xFB00, 0xFB06), (0xFFFD, 0xFFFD)]
FEATURES = ["ccmp", "locl", "liga", "kern", "mark", "mkmk", "calt", "rlig", "case"]
OUT = os.path.join(os.path.dirname(__file__), "..", "app", "fonts")

for src in sys.argv[1:]:
    font = TTFont(src)
    wanted = [c for c in font.getBestCmap() if any(a <= c <= b for a, b in KEEP)]
    font = instancer.instantiateVariableFont(font, {"wght": (400, 700)})
    # the subsetter needs the instanced font read back from disk
    with tempfile.NamedTemporaryFile(suffix=".ttf", delete=False) as tmp:
        font.flavor = None
        font.save(tmp.name)
    font = TTFont(tmp.name)
    opt = subset.Options()
    opt.layout_features = FEATURES
    opt.name_IDs = ["*"]
    opt.notdef_outline = True
    opt.glyph_names = False
    sub = subset.Subsetter(opt)
    sub.populate(unicodes=wanted)
    sub.subset(font)
    out = os.path.join(OUT, os.path.basename(src))
    font.flavor = "woff2"
    font.save(out)
    os.remove(tmp.name)
    print(f"{os.path.basename(src)}: {os.path.getsize(src)} -> {os.path.getsize(out)} bytes, {len(font.getBestCmap())} characters")
