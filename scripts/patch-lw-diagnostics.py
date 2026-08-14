#!/usr/bin/env python3
"""Narrow LaTeX Workshop compiler squiggles to the cite/ref key.

Workshop's log parser often has only a line number. Its fallback then
underlines the entire physical line — a whole paragraph when you write
LaTeX that way. This patches parserutils.js so the underline covers the
missing key (or a single character if the key cannot be found).
"""
from __future__ import annotations

import pathlib
import sys

OLD = """function getErrorPosition(item) {
    if (!item.errorPosText) {
        return;
    }
    const content = lw_1.lw.cache.get(item.file)?.content;
    if (!content) {
        return;
    }
    // Try to find the errorPosText in the respective line of the document
    const lines = content.split('\\n');
    if (lines.length >= item.line) {
        const line = lines[item.line - 1];
        let pos = line.indexOf(item.errorPosText);
        if (pos >= 0) {
            pos += item.errorPosText.length;
            // Find the length of the last word in the error.
            // This is the length of the error-range
            const len = item.errorPosText.length - item.errorPosText.lastIndexOf(' ') - 1;
            if (len > 0) {
                return { start: pos - len, end: pos };
            }
        }
    }
    return;
}"""

NEW = """function getErrorPosition(item) {
    let content = lw_1.lw.cache.get(item.file)?.content;
    if (!content) {
        try {
            const uri = lw_1.lw.file.toUri(item.file);
            const doc = vscode.workspace.textDocuments.find(d => d.uri.fsPath === uri.fsPath);
            content = doc?.getText();
        } catch (e) { /* ignore */ }
    }
    if (!content) {
        return;
    }
    const lines = content.split('\\n');
    if (lines.length < item.line) {
        return;
    }
    const line = lines[item.line - 1];
    const keys = [];
    if (item.errorPosText) {
        keys.push(item.errorPosText);
    }
    const tick = (item.text || '').match(/`([^`]+)`/);
    if (tick) {
        keys.push(tick[1]);
    }
    for (const key of keys) {
        if (!key) {
            continue;
        }
        let pos = line.indexOf('{' + key + '}');
        if (pos >= 0) {
            return { start: pos + 1, end: pos + 1 + key.length };
        }
        pos = line.indexOf(key);
        if (pos >= 0) {
            return { start: pos, end: pos + key.length };
        }
    }
    const start = Math.max(0, line.search(/\\S/));
    return { start: start, end: Math.min(line.length, start + 1) };
}"""

OLD_RANGE = """        let startChar = 0;
        let endChar = 65535;
        // Try to compute a more precise position
        const preciseErrorPos = getErrorPosition(item);
        if (preciseErrorPos) {
            startChar = preciseErrorPos.start;
            endChar = preciseErrorPos.end;
        }"""

NEW_RANGE = """        let startChar = 0;
        let endChar = 1;
        // Try to compute a more precise position (gk-vscode: never span the whole line)
        const preciseErrorPos = getErrorPosition(item);
        if (preciseErrorPos) {
            startChar = preciseErrorPos.start;
            endChar = preciseErrorPos.end;
        }"""


def patch_file(path: pathlib.Path) -> bool:
    text = path.read_text(encoding="utf-8")
    orig = text
    if "gk-vscode: never span the whole line" in text:
        print(f"    already patched: {path}")
        return False
    if OLD not in text:
        print(f"    skip (getErrorPosition not found): {path}", file=sys.stderr)
        return False
    text = text.replace(OLD, NEW, 1)
    if OLD_RANGE in text:
        text = text.replace(OLD_RANGE, NEW_RANGE, 1)
    if text == orig:
        return False
    path.write_text(text, encoding="utf-8")
    print(f"    patched {path}")
    return True


def main() -> int:
    root = pathlib.Path.home() / ".vscode" / "extensions"
    found = list(root.glob("james-yu.latex-workshop-*/out/src/parse/parser/parserutils.js"))
    if not found:
        print("    no LaTeX Workshop parserutils.js found")
        return 0
    n = 0
    for p in found:
        if patch_file(p):
            n += 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
