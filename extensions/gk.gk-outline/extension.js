// GK Outline: Emacs outline-mode folding for LaTeX.
//
// Why this exists: LaTeX Workshop's fold region for a \section spans the
// whole section INCLUDING its subsections, so folding a section hides the
// subsection headings — unlike Emacs outline-mode, where a heading's body
// ends at the next heading of ANY level. This provider supplies those
// Emacs-style "body" regions instead, so folding always leaves every
// heading visible. Enabled for .tex via the setting
//   "[latex]": { "editor.defaultFoldingRangeProvider": "gk.gk-outline" }
// which makes this the only folding provider for LaTeX files.

const vscode = require('vscode');

const HIERARCHY = ['part', 'chapter', 'section', 'subsection', 'subsubsection', 'paragraph'];
const HEADING_RE = new RegExp('^\\s*\\\\(' + HIERARCHY.join('|') + ')\\*?\\s*[\\[{]');

function computeStructure(doc) {
    const headings = [];
    const envRanges = [];
    const stack = [];
    let documentclassLine = -1;
    let beginDocLine = -1;
    let endDocLine = -1;
    const tokenRe = /\\(begin|end)\{([^}]*)\}/g;

    for (let i = 0; i < doc.lineCount; i++) {
        const text = doc.lineAt(i).text;
        if (/^\s*%/.test(text)) {
            continue;
        }
        const hm = HEADING_RE.exec(text);
        if (hm) {
            headings.push({ line: i, level: HIERARCHY.indexOf(hm[1]) });
            continue;
        }
        if (documentclassLine < 0 && /^\s*\\documentclass/.test(text)) {
            documentclassLine = i;
            continue;
        }
        tokenRe.lastIndex = 0;
        let m;
        while ((m = tokenRe.exec(text))) {
            const name = m[2];
            if (name === 'document') {
                if (m[1] === 'begin') {
                    beginDocLine = i;
                } else {
                    endDocLine = i;
                }
                continue;
            }
            if (m[1] === 'begin') {
                stack.push({ name, line: i });
            } else {
                for (let s = stack.length - 1; s >= 0; s--) {
                    if (stack[s].name === name) {
                        const b = stack[s];
                        stack.length = s;
                        if (i - 1 > b.line) {
                            envRanges.push({ start: b.line, end: i - 1 });
                        }
                        break;
                    }
                }
            }
        }
    }
    return { headings, documentclassLine, beginDocLine, endDocLine, envRanges };
}

function bodyRanges(doc, st) {
    const ranges = [];
    const stop = st.endDocLine >= 0 ? st.endDocLine : doc.lineCount;
    // Preamble: \documentclass ... up to \begin{document}
    if (st.documentclassLine >= 0 && st.beginDocLine > st.documentclassLine + 1) {
        ranges.push({ start: st.documentclassLine, end: st.beginDocLine - 1 });
    }
    // \begin{document} ... up to the first heading (title, abstract, etc.)
    if (st.beginDocLine >= 0) {
        const firstHeading = st.headings.length ? st.headings[0].line : stop;
        if (firstHeading - 1 > st.beginDocLine) {
            ranges.push({ start: st.beginDocLine, end: firstHeading - 1 });
        }
    }
    // Each heading's body ends at the next heading of ANY level (Emacs style)
    for (let k = 0; k < st.headings.length; k++) {
        const h = st.headings[k];
        const next = k + 1 < st.headings.length ? st.headings[k + 1].line : stop;
        if (next - 1 > h.line) {
            ranges.push({ start: h.line, end: next - 1 });
        }
    }
    return ranges;
}

const provider = {
    provideFoldingRanges(document) {
        const st = computeStructure(document);
        const out = [];
        for (const r of bodyRanges(document, st)) {
            out.push(new vscode.FoldingRange(r.start, r.end));
        }
        for (const r of st.envRanges) {
            out.push(new vscode.FoldingRange(r.start, r.end));
        }
        return out;
    }
};

// threshold: headings with level >= threshold get their bodies folded,
// shallower headings get their bodies unfolded. Preamble and the
// \begin{document} block are always folded (clutter in outline views).
async function applyLevel(threshold) {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
        return;
    }
    const st = computeStructure(editor.document);
    const fold = [];
    const unfold = [];
    for (const h of st.headings) {
        (h.level >= threshold ? fold : unfold).push(h.line);
    }
    if (st.documentclassLine >= 0) {
        fold.push(st.documentclassLine);
    }
    if (st.beginDocLine >= 0) {
        fold.push(st.beginDocLine);
    }
    if (unfold.length) {
        await vscode.commands.executeCommand('editor.unfold', { levels: 1, selectionLines: unfold });
    }
    if (fold.length) {
        await vscode.commands.executeCommand('editor.fold', { levels: 1, selectionLines: fold });
    }
}

function activate(context) {
    context.subscriptions.push(
        vscode.languages.registerFoldingRangeProvider({ language: 'latex' }, provider),
        vscode.commands.registerCommand('gkOutline.foldLevel1', () => applyLevel(0)),
        vscode.commands.registerCommand('gkOutline.foldLevel2', () => applyLevel(HIERARCHY.indexOf('subsection'))),
        vscode.commands.registerCommand('gkOutline.foldLevel3', () => applyLevel(HIERARCHY.indexOf('subsubsection')))
    );
}

function deactivate() {}

module.exports = { activate, deactivate };
