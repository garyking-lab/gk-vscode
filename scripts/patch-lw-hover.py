#!/usr/bin/env python3
"""Only show LaTeX Workshop's label-preview hover inside \\ref-like macros.

Workshop's hover tokenizer treats any space-preceded word as a token (its
argument-list regex also matches plain prose), and then previews the label
whenever the word matches a label name. With ordinary-English label keys
(standard, models, ...), hovering prose pops section previews. This patches
preview/hover.js so the ref hover requires the cursor to be inside a
\\ref/\\Cref/\\autoref/\\eqref-style argument on that line.
"""
from __future__ import annotations

import glob
import os
import pathlib
import sys

OLD = """        const refData = lw_1.lw.completion.reference.getItem(token);
        if (hovReference && refData) {"""

NEW = """        // gk-patch(hover-ref-context): the stock tokenizer treats any
        // space-preceded word as a token, so prose words matching label names
        // popped previews. Require a \\ref-like argument around the cursor.
        const gkLine = document.lineAt(position.line).text;
        let gkInRef = false;
        const gkRefRe = /\\\\[A-Za-z]*ref\\*?(?:\\[[^\\]]*\\])?\\{[^{}]*\\}/g;
        let gkM;
        while ((gkM = gkRefRe.exec(gkLine))) {
            if (position.character >= gkM.index && position.character <= gkM.index + gkM[0].length) {
                gkInRef = true;
                break;
            }
        }
        const refData = gkInRef ? lw_1.lw.completion.reference.getItem(token) : undefined;
        if (hovReference && refData) {"""


def main() -> int:
    pattern = os.path.expanduser(
        "~/.vscode/extensions/james-yu.latex-workshop-*/out/src/preview/hover.js")
    paths = sorted(glob.glob(pattern))
    if not paths:
        print("    LaTeX Workshop hover.js not found — skip", file=sys.stderr)
        return 0
    path = pathlib.Path(paths[-1])
    text = path.read_text()
    if "gk-patch(hover-ref-context)" in text:
        print("    already patched: " + str(path))
        return 0
    if OLD not in text:
        print("    hover.js changed upstream — patch site not found; skip", file=sys.stderr)
        return 0
    path.write_text(text.replace(OLD, NEW, 1))
    print("    patched: " + str(path))
    return 0


if __name__ == "__main__":
    sys.exit(main())
