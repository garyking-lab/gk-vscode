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

// Fold every heading body except the one that contains the cursor
// (innermost Emacs-style region: heading → next heading of any level).
async function soloCurrent() {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
        return;
    }
    const doc = editor.document;
    const st = computeStructure(doc);
    const cursor = editor.selection.active.line;
    const stop = st.endDocLine >= 0 ? st.endDocLine : doc.lineCount;

    let currentLine = -1;
    for (let k = 0; k < st.headings.length; k++) {
        const start = st.headings[k].line;
        const end = k + 1 < st.headings.length ? st.headings[k + 1].line : stop;
        if (cursor >= start && cursor < end) {
            currentLine = start;
            break;
        }
    }
    let currentIsPreamble = false;
    if (currentLine < 0 && st.documentclassLine >= 0
        && cursor >= st.documentclassLine
        && (st.beginDocLine < 0 || cursor < st.beginDocLine)) {
        currentIsPreamble = true;
    }
    let currentIsBeginDoc = false;
    if (currentLine < 0 && st.beginDocLine >= 0) {
        const firstH = st.headings.length ? st.headings[0].line : stop;
        if (cursor >= st.beginDocLine && cursor < firstH) {
            currentIsBeginDoc = true;
        }
    }

    const fold = [];
    const unfold = [];
    for (const h of st.headings) {
        (h.line === currentLine ? unfold : fold).push(h.line);
    }
    if (st.documentclassLine >= 0) {
        (currentIsPreamble ? unfold : fold).push(st.documentclassLine);
    }
    if (st.beginDocLine >= 0) {
        (currentIsBeginDoc ? unfold : fold).push(st.beginDocLine);
    }
    if (fold.length) {
        await vscode.commands.executeCommand('editor.fold', { levels: 1, selectionLines: fold });
    }
    if (unfold.length) {
        await vscode.commands.executeCommand('editor.unfold', { levels: 1, selectionLines: unfold });
    }
}

// Join a blank-line-delimited paragraph into one wrapping line.
// If the selection already spans lines, join that instead (like Join Lines
// for a selected block). Ctrl+J is bound to this.
async function joinParagraph() {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
        return;
    }
    const doc = editor.document;
    const sel = editor.selection;
    let startLine;
    let endLine;
    if (!sel.isEmpty && sel.start.line !== sel.end.line) {
        startLine = sel.start.line;
        endLine = sel.end.line;
        if (sel.end.character === 0) {
            endLine -= 1;
        }
    } else {
        const line = sel.active.line;
        if (doc.lineAt(line).text.trim() === '') {
            return;
        }
        startLine = line;
        endLine = line;
        while (startLine > 0 && doc.lineAt(startLine - 1).text.trim() !== '') {
            startLine--;
        }
        while (endLine < doc.lineCount - 1 && doc.lineAt(endLine + 1).text.trim() !== '') {
            endLine++;
        }
    }
    if (endLine <= startLine) {
        return;
    }
    const indent = (doc.lineAt(startLine).text.match(/^\s*/) || [''])[0];
    const parts = [];
    for (let i = startLine; i <= endLine; i++) {
        const t = doc.lineAt(i).text.trim();
        if (t) {
            parts.push(t);
        }
    }
    const joined = indent + parts.join(' ');
    const range = new vscode.Range(
        startLine, 0,
        endLine, doc.lineAt(endLine).text.length
    );
    await editor.edit(e => e.replace(range, joined));
}

// --- Heading decorations: Emacs font-latex-sectioning style ---
// Per-level color/weight/size so headings stand out from body text.
// The font-size is applied through the textDecoration escape hatch; values
// are kept small so enlarged text still fits within the line height.

function makeDeco(opts) {
    return vscode.window.createTextEditorDecorationType({
        rangeBehavior: vscode.DecorationRangeBehavior.ClosedClosed,
        ...opts
    });
}

let DECOS = null;
function ensureDecos() {
    if (DECOS) {
        return DECOS;
    }
    const partChapter = makeDeco({
        fontWeight: 'bold',
        textDecoration: 'none; font-size: 1.2em',
        light: { color: '#1a3e8c' },
        dark: { color: '#4FC1FF' }
    });
    DECOS = {
        0: partChapter,
        1: partChapter,
        2: makeDeco({ // section
            fontWeight: 'bold',
            textDecoration: 'none; font-size: 1.15em',
            light: { color: '#1a3e8c' },
            dark: { color: '#4FC1FF' }
        }),
        3: makeDeco({ // subsection
            fontWeight: 'bold',
            textDecoration: 'none; font-size: 1.07em',
            light: { color: '#2f5fb3' },
            dark: { color: '#9CDCFE' }
        }),
        4: makeDeco({ // subsubsection
            fontWeight: 'bold',
            light: { color: '#2f5fb3' },
            dark: { color: '#9CDCFE' }
        }),
        5: makeDeco({ // paragraph
            fontWeight: 'bold',
            fontStyle: 'italic',
            light: { color: '#7a3e9d' },
            dark: { color: '#C586C0' }
        }),
        // Whole \footnote{...} / \footnotetext{...}: a warm wash so the
        // note is visible as a unit. No foreground change — inner
        // \cite / \emph stay highlighted, and the text stays readable.
        footnote: makeDeco({
            light: { backgroundColor: 'rgba(160, 110, 40, 0.12)' },
            dark: { backgroundColor: 'rgba(201, 168, 96, 0.16)' }
        })
    };
    return DECOS;
}

function skipWs(text, i) {
    while (i < text.length && /[ \t\n\r]/.test(text[i])) {
        i++;
    }
    return i;
}

// Balanced { } or [ ], skipping \% escapes and % line comments.
function matchDelim(text, start, open, close) {
    if (text[start] !== open) {
        return -1;
    }
    let depth = 0;
    for (let i = start; i < text.length; i++) {
        const c = text[i];
        if (c === '\\' && i + 1 < text.length) {
            i++;
            continue;
        }
        if (c === '%') {
            while (i < text.length && text[i] !== '\n') {
                i++;
            }
            continue;
        }
        if (c === open) {
            depth++;
        } else if (c === close) {
            depth--;
            if (depth === 0) {
                return i;
            }
        }
    }
    return -1;
}

function isOffsetInComment(doc, offset) {
    const pos = doc.positionAt(offset);
    const line = doc.lineAt(pos.line).text;
    for (let i = 0; i < pos.character; i++) {
        if (line[i] === '%' && (i === 0 || line[i - 1] !== '\\')) {
            return true;
        }
    }
    return false;
}

// Ranges covering \footnote[...]{...} and \footnotetext[...]{...},
// including nested braces and optional [num].
function footnoteRanges(doc) {
    const text = doc.getText();
    const re = /\\footnote(text)?\*?/g;
    const ranges = [];
    let m;
    while ((m = re.exec(text))) {
        if (isOffsetInComment(doc, m.index)) {
            continue;
        }
        let i = skipWs(text, m.index + m[0].length);
        if (text[i] === '[') {
            const endOpt = matchDelim(text, i, '[', ']');
            if (endOpt < 0) {
                continue;
            }
            i = skipWs(text, endOpt + 1);
        }
        if (text[i] !== '{') {
            continue;
        }
        const endArg = matchDelim(text, i, '{', '}');
        if (endArg < 0) {
            continue;
        }
        ranges.push(new vscode.Range(
            doc.positionAt(m.index),
            doc.positionAt(endArg + 1)
        ));
        re.lastIndex = endArg + 1;
    }
    return ranges;
}

function updateDecorations(editor) {
    if (!editor || editor.document.languageId !== 'latex') {
        return;
    }
    const decos = ensureDecos();
    const st = computeStructure(editor.document);
    const buckets = { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [] };
    for (const h of st.headings) {
        const line = editor.document.lineAt(h.line);
        buckets[h.level].push(new vscode.Range(
            h.line, line.firstNonWhitespaceCharacterIndex,
            h.line, line.text.length
        ));
    }
    for (const lvl of ['0', '1', '2', '3', '4', '5']) {
        editor.setDecorations(decos[lvl], buckets[lvl]);
    }
    editor.setDecorations(decos.footnote, footnoteRanges(editor.document));
}

function updateAllVisible() {
    for (const editor of vscode.window.visibleTextEditors) {
        updateDecorations(editor);
    }
}

function activate(context) {
    let timer = null;
    context.subscriptions.push(
        vscode.languages.registerFoldingRangeProvider({ language: 'latex' }, provider),
        vscode.commands.registerCommand('gkOutline.foldLevel1', () => applyLevel(0)),
        vscode.commands.registerCommand('gkOutline.foldLevel2', () => applyLevel(HIERARCHY.indexOf('subsection'))),
        vscode.commands.registerCommand('gkOutline.foldLevel3', () => applyLevel(HIERARCHY.indexOf('subsubsection'))),
        vscode.commands.registerCommand('gkOutline.solo', () => soloCurrent()),
        vscode.commands.registerCommand('gkOutline.joinParagraph', () => joinParagraph()),
        vscode.window.onDidChangeActiveTextEditor(updateDecorations),
        vscode.workspace.onDidChangeTextDocument(e => {
            if (e.document.languageId !== 'latex') {
                return;
            }
            clearTimeout(timer);
            timer = setTimeout(updateAllVisible, 300);
        })
    );
    updateAllVisible();
}

function deactivate() {}

module.exports = { activate, deactivate };
