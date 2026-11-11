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
const { execFile } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { findJustBuildDir, runJustBuild } = require('./justbuild');
const { showInTypora } = require('./typora');

const HIERARCHY = ['part', 'chapter', 'section', 'subsection', 'subsubsection', 'paragraph', 'subparagraph'];
const HEADING_RE = new RegExp('^\\s*\\\\(' + HIERARCHY.join('|') + ')\\*?\\s*[\\[{]');
// Beamer slides: \begin{frame} is a heading so Option+Cmd+1 lists slides.
// Put \frametitle on the same line to see the title in that list.
const FRAME_RE = /^\s*\\begin\{frame\*?\}/;
const FRAME_LEVEL = HIERARCHY.length;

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
        if (FRAME_RE.test(text)) {
            headings.push({ line: i, level: FRAME_LEVEL });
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
                            envRanges.push({ start: b.line, end: i - 1, name: b.name });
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

// A LaTeX heading line is never part of a joined paragraph. Text that
// shares the heading's line (before a newline after the closing }) stays
// with the heading.
const HEADING_CMD_RE = /^\s*(\\begin\{frame\*?\}|\\(part|chapter|section|subsection|subsubsection|paragraph|subparagraph)\*?)/;
const BEGIN_LINE_RE = /^\s*\\begin\{/;
const END_LINE_RE = /^\s*\\end\{/;
const ITEM_LINE_RE = /^\s*\\item\b/;
const COMMENT_LINE_RE = /^\s*%/;
// Display math on its own line (or starting the line). Inline $...$ is prose.
const DISPLAY_FENCE_RE = /^\s*(\\\[|\\\]|\$\$)/;
const ENV_TOKEN_RE = /\\(begin|end)\{([^}]*)\}/g;
const RIGID_ENVS = new Set([
    'equation', 'align', 'alignat', 'flalign', 'gather', 'multline',
    'eqnarray', 'displaymath', 'math', 'split', 'subequations',
    'array', 'matrix', 'pmatrix', 'bmatrix', 'Bmatrix', 'vmatrix', 'Vmatrix',
    'smallmatrix', 'cases', 'aligned', 'gathered', 'alignedat',
    'verbatim', 'verbatim*', 'lstlisting', 'minted', 'alltt', 'fancyvrb',
    'Verbatim', 'BVerbatim', 'tikzpicture', 'tikzcd',
    'tabular', 'tabular*', 'tabularx', 'tabulary', 'longtable'
]);

function isBlankLine(text) {
    return text.trim() === '';
}

function isLatexDoc(doc) {
    return doc.languageId === 'latex';
}

function isMarkdownDoc(doc) {
    return doc.languageId === 'markdown' || doc.languageId === 'mdx';
}

const MD_ATX_RE = /^ {0,3}#{1,6}(\s|$)/;
const MD_SETEXT_RE = /^ {0,3}(?:=+|-+)\s*$/;
const MD_HR_RE = /^ {0,3}(?:(?:-[\s-]*){3,}|(?:\*[\s*]*){3,}|(?:_[\s_]*){3,})$/;
const MD_FENCE_RE = /^ {0,3}(`{3,}|~{3,})/;
const MD_ITEM_RE = /^ {0,3}([-*+]|\d+[.)])(\s+\[[ xX]\])?\s+/;
const MD_QUOTE_RE = /^ {0,3}>/;
const MD_TABLE_RE = /^\s*\|/;
const MD_HTML_RE = /^\s*(<\/?[A-Za-z][\w:-]*|<!--|-->)/;
const MD_DEF_RE = /^ {0,3}(\[[^\]]+\]|\[\^[^\]]+\])\s*:/;
const MD_FRONT_RE = /^---\s*$/;

function peelMdQuote(text) {
    let t = text;
    while (MD_QUOTE_RE.test(t)) {
        t = t.replace(/^ {0,3}>\s?/, '');
    }
    return t;
}

function isLatexHeading(text) {
    return HEADING_CMD_RE.test(text);
}

function isMdAtxHeading(text) {
    return MD_ATX_RE.test(text);
}

function isMdSetextUnderline(text) {
    const t = text.trim();
    return t.length >= 2 && MD_SETEXT_RE.test(text);
}

function isFrontMatterRule(doc, line) {
    if (line < 0 || line >= doc.lineCount || !MD_FRONT_RE.test(doc.lineAt(line).text)) {
        return false;
    }
    if (line === 0) {
        return true;
    }
    if (!MD_FRONT_RE.test(doc.lineAt(0).text)) {
        return false;
    }
    for (let i = 1; i < line; i++) {
        if (MD_FRONT_RE.test(doc.lineAt(i).text)) {
            return false;
        }
    }
    return true;
}

function isHeadingAt(doc, line) {
    if (line < 0 || line >= doc.lineCount) {
        return false;
    }
    const text = doc.lineAt(line).text;
    if (isLatexDoc(doc)) {
        return isLatexHeading(text);
    }
    if (!isMarkdownDoc(doc)) {
        return false;
    }
    if (isMdAtxHeading(text)) {
        return true;
    }
    if (isMdSetextUnderline(text) && !isFrontMatterRule(doc, line)) {
        return true;
    }
    if (!isBlankLine(text) && line + 1 < doc.lineCount
        && isMdSetextUnderline(doc.lineAt(line + 1).text)
        && !isFrontMatterRule(doc, line + 1)) {
        return true;
    }
    return false;
}

function isMdFenceLine(text) {
    return MD_FENCE_RE.test(text);
}

function isMdHrLine(text) {
    return MD_HR_RE.test(text);
}

function isMdItemLine(text) {
    return MD_ITEM_RE.test(peelMdQuote(text));
}

function isMdQuoteLine(text) {
    return MD_QUOTE_RE.test(text);
}

function isMdTableLine(text) {
    return MD_TABLE_RE.test(text) || /^\S.*\|.+\|/.test(text);
}

function isMdHtmlBoundary(text) {
    return MD_HTML_RE.test(text);
}

function isMdDefLine(text) {
    return MD_DEF_RE.test(text);
}

function mdFenceInfo(text) {
    const m = text.match(MD_FENCE_RE);
    if (!m) {
        return null;
    }
    return { ch: m[1][0], len: m[1].length };
}

function isInsideMdFence(doc, line) {
    let open = null;
    for (let i = 0; i < line && i < doc.lineCount; i++) {
        const info = mdFenceInfo(doc.lineAt(i).text);
        if (!info) {
            continue;
        }
        if (!open) {
            open = info;
        } else if (info.ch === open.ch && info.len >= open.len) {
            open = null;
        }
    }
    return !!open;
}

function isInsideFrontMatter(doc, line) {
    if (doc.lineCount === 0 || !MD_FRONT_RE.test(doc.lineAt(0).text) || line <= 0) {
        return false;
    }
    for (let i = 1; i < line && i < doc.lineCount; i++) {
        if (MD_FRONT_RE.test(doc.lineAt(i).text)) {
            return false;
        }
    }
    return true;
}

function isInsideHtmlComment(doc, line) {
    let open = false;
    for (let i = 0; i < line && i < doc.lineCount; i++) {
        const t = doc.lineAt(i).text;
        if (t.includes('<!--')) {
            open = true;
        }
        if (t.includes('-->')) {
            open = false;
        }
    }
    return open;
}

function stripMdLead(text) {
    return peelMdQuote(text).replace(MD_ITEM_RE, '').trim();
}

// Code on a line, stopping at an unescaped %. Used so `% \begin{...}`
// and `% \[` are comments, not structure.
function codePart(text) {
    let out = '';
    for (let i = 0; i < text.length; i++) {
        if (text[i] === '\\' && i + 1 < text.length) {
            out += text[i] + text[i + 1];
            i++;
            continue;
        }
        if (text[i] === '%') {
            break;
        }
        out += text[i];
    }
    return out;
}

function isBeginLine(text) {
    return BEGIN_LINE_RE.test(codePart(text));
}

function isEndLine(text) {
    return END_LINE_RE.test(codePart(text));
}

function isItemLine(text) {
    return ITEM_LINE_RE.test(codePart(text));
}

function isItemAt(doc, line) {
    if (line < 0 || line >= doc.lineCount) {
        return false;
    }
    const text = doc.lineAt(line).text;
    if (isLatexDoc(doc)) {
        return isItemLine(text);
    }
    if (isMarkdownDoc(doc)) {
        return isMdItemLine(text);
    }
    return false;
}

function isCommentLine(text) {
    return COMMENT_LINE_RE.test(text);
}

function isDisplayFenceLine(text) {
    return DISPLAY_FENCE_RE.test(codePart(text));
}

function envBaseName(name) {
    return name.replace(/\*$/, '');
}

function isRigidEnv(name) {
    return RIGID_ENVS.has(name) || RIGID_ENVS.has(envBaseName(name));
}

function applyEnvTokens(stack, raw) {
    ENV_TOKEN_RE.lastIndex = 0;
    let m;
    while ((m = ENV_TOKEN_RE.exec(raw))) {
        if (m[2] === 'document') {
            continue;
        }
        if (m[1] === 'begin') {
            stack.push(m[2]);
        } else {
            for (let s = stack.length - 1; s >= 0; s--) {
                if (stack[s] === m[2]) {
                    stack.length = s;
                    break;
                }
            }
        }
    }
}

function applyDisplayDelims(state, raw) {
    let i = 0;
    while (i < raw.length) {
        if (raw[i] === '\\' && i + 1 < raw.length) {
            const n = raw[i + 1];
            if (n === '[') {
                if (state.display !== '[') {
                    state.display = '[';
                }
                i += 2;
                continue;
            }
            if (n === ']') {
                if (state.display === '[') {
                    state.display = null;
                }
                i += 2;
                continue;
            }
            i += 2;
            continue;
        }
        if (raw[i] === '$' && raw[i + 1] === '$') {
            state.display = state.display === '$' ? null : '$';
            i += 2;
            continue;
        }
        i++;
    }
}

function innermostEnv(doc, line) {
    const stack = [];
    for (let i = 0; i <= line && i < doc.lineCount; i++) {
        applyEnvTokens(stack, codePart(doc.lineAt(i).text));
    }
    return stack.length ? stack[stack.length - 1] : null;
}

function isInsideDisplayMath(doc, line) {
    const state = { display: null };
    for (let i = 0; i < line && i < doc.lineCount; i++) {
        if (isMarkdownDoc(doc) && (isInsideMdFence(doc, i) || isMdFenceLine(doc.lineAt(i).text))) {
            continue;
        }
        const raw = isLatexDoc(doc) ? codePart(doc.lineAt(i).text) : doc.lineAt(i).text;
        applyDisplayDelims(state, raw);
    }
    return !!state.display;
}

// Display math and equation/align/verbatim/tabular bodies keep their
// line breaks. itemize/quote/etc. still join, but stop at \begin/\end.
function joinForbidden(doc, line) {
    if (line < 0 || line >= doc.lineCount) {
        return false;
    }
    if (isInsideDisplayMath(doc, line)) {
        return true;
    }
    if (isLatexDoc(doc)) {
        const env = innermostEnv(doc, line);
        return !!(env && isRigidEnv(env));
    }
    if (isMarkdownDoc(doc)) {
        return isInsideMdFence(doc, line) || isInsideFrontMatter(doc, line)
            || isInsideHtmlComment(doc, line) || isMdTableLine(doc.lineAt(line).text);
    }
    return false;
}

function isHardBoundary(doc, line) {
    if (line < 0 || line >= doc.lineCount) {
        return true;
    }
    const text = doc.lineAt(line).text;
    if (isBlankLine(text) || isHeadingAt(doc, line)) {
        return true;
    }
    if (isLatexDoc(doc)) {
        return isCommentLine(text) || isBeginLine(text) || isEndLine(text) || isDisplayFenceLine(text);
    }
    if (isMarkdownDoc(doc)) {
        return isMdFenceLine(text) || isMdHrLine(text) || isDisplayFenceLine(text)
            || isMdTableLine(text) || isMdHtmlBoundary(text) || isMdDefLine(text);
    }
    return false;
}

function isParagraphStop(doc, line) {
    return isHardBoundary(doc, line);
}

function mdQuoteMismatch(doc, a, b) {
    return isMarkdownDoc(doc)
        && isMdQuoteLine(doc.lineAt(a).text) !== isMdQuoteLine(doc.lineAt(b).text);
}

function skipWhenJoining(doc, line) {
    const raw = doc.lineAt(line).text;
    if (isHeadingAt(doc, line)) {
        return true;
    }
    if (isLatexDoc(doc)) {
        return isBeginLine(raw) || isEndLine(raw) || isDisplayFenceLine(raw) || isCommentLine(raw);
    }
    if (isMarkdownDoc(doc)) {
        return isMdFenceLine(raw) || isMdHrLine(raw) || isDisplayFenceLine(raw)
            || isMdTableLine(raw) || isMdHtmlBoundary(raw) || isMdDefLine(raw);
    }
    return false;
}

function joinPart(doc, raw, first) {
    if (isMarkdownDoc(doc) && !first) {
        return stripMdLead(raw);
    }
    return raw.trim();
}

function paragraphBounds(doc, sel) {
    let startLine;
    let endLine;
    if (!sel.isEmpty && sel.start.line !== sel.end.line) {
        startLine = sel.start.line;
        endLine = sel.end.line;
        if (sel.end.character === 0) {
            endLine -= 1;
        }
        while (startLine <= endLine && isParagraphStop(doc, startLine)) {
            startLine++;
        }
        while (endLine >= startLine && isParagraphStop(doc, endLine)) {
            endLine--;
        }
        for (let i = startLine; i <= endLine; i++) {
            const t = doc.lineAt(i).text;
            if (joinForbidden(doc, i) || skipWhenJoining(doc, i)
                || (isLatexDoc(doc) && (isBeginLine(t) || isEndLine(t) || isDisplayFenceLine(t)))) {
                return null;
            }
        }
    } else {
        let line = sel.active.line;
        if (line < doc.lineCount && isHeadingAt(doc, line)) {
            line++;
            while (line < doc.lineCount && (isBlankLine(doc.lineAt(line).text) || isHeadingAt(doc, line))) {
                line++;
            }
        }
        if (line >= doc.lineCount || isParagraphStop(doc, line)) {
            return null;
        }
        if (joinForbidden(doc, line)) {
            return null;
        }
        startLine = line;
        endLine = line;
        while (startLine > 0) {
            if (isHardBoundary(doc, startLine - 1) || isItemAt(doc, startLine)
                || mdQuoteMismatch(doc, startLine, startLine - 1)) {
                break;
            }
            startLine--;
        }
        while (endLine < doc.lineCount - 1) {
            if (isHardBoundary(doc, endLine + 1) || isItemAt(doc, endLine + 1)
                || mdQuoteMismatch(doc, endLine, endLine + 1)) {
                break;
            }
            endLine++;
        }
    }
    if (endLine < startLine) {
        return null;
    }
    const indent = (doc.lineAt(startLine).text.match(/^\s*/) || [''])[0];
    const parts = [];
    for (let i = startLine; i <= endLine; i++) {
        if (skipWhenJoining(doc, i)) {
            continue;
        }
        const t = joinPart(doc, doc.lineAt(i).text, parts.length === 0);
        if (t) {
            parts.push(t);
        }
    }
    if (!parts.length) {
        return null;
    }
    return {
        startLine,
        endLine,
        indent,
        parts,
        range: new vscode.Range(startLine, 0, endLine, doc.lineAt(endLine).text.length)
    };
}

// Sentence ends: . ? ! then optional closing quotes/brackets. Skip
// decimals (3.14) and the usual abbreviations so M-a / M-e feel like Emacs.
const SENTENCE_ABBREV = /(?:^|[\s([{])(?:e\.g|i\.e|etc|vs|cf|Dr|Mr|Ms|Mrs|Prof|Fig|Eq|Sec|al)\s*$/i;

function sentenceEnds(text) {
    const ends = [];
    const re = /[.?!]['"’”)\]]*/g;
    let m;
    while ((m = re.exec(text))) {
        const after = text[m.index + m[0].length];
        if (after !== undefined && !/\s/.test(after)) {
            continue;
        }
        if (m[0][0] === '.' && (SENTENCE_ABBREV.test(text.slice(0, m.index)) || /\d$/.test(text[m.index - 1] || ''))) {
            continue;
        }
        ends.push(m.index + m[0].length);
    }
    return ends;
}

function sentenceStarts(text, ends) {
    const starts = [0];
    for (const e of ends) {
        let i = e;
        while (i < text.length && /\s/.test(text[i])) {
            i++;
        }
        if (i < text.length && i !== starts[starts.length - 1]) {
            starts.push(i);
        }
    }
    return starts;
}

function moveSentence(dir, select) {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
        return;
    }
    const doc = editor.document;
    const text = doc.getText();
    const ends = sentenceEnds(text);
    const starts = sentenceStarts(text, ends);
    editor.selections = editor.selections.map(sel => {
        const off = doc.offsetAt(sel.active);
        let dest;
        if (dir > 0) {
            dest = ends.find(e => e > off);
            if (dest === undefined) {
                dest = text.length;
            }
        } else {
            dest = undefined;
            for (let i = starts.length - 1; i >= 0; i--) {
                if (starts[i] < off) {
                    dest = starts[i];
                    break;
                }
            }
            if (dest === undefined) {
                dest = 0;
            }
        }
        const pos = doc.positionAt(dest);
        return new vscode.Selection(select ? sel.anchor : pos, pos);
    });
    editor.revealRange(new vscode.Range(editor.selection.active, editor.selection.active));
}

// Insert another file's text at the cursor (Emacs C-x i). Replaces a
// highlight. UTF-8; strips a leading BOM.
async function insertFile() {
    const editor = vscode.window.activeTextEditor;
    if (!editor || editor.document.isClosed) {
        return;
    }
    let defaultUri;
    if (editor.document.uri.scheme === 'file') {
        defaultUri = vscode.Uri.joinPath(editor.document.uri, '..');
    } else if (vscode.workspace.workspaceFolders?.[0]) {
        defaultUri = vscode.workspace.workspaceFolders[0].uri;
    }
    const picked = await vscode.window.showOpenDialog({
        canSelectMany: false,
        canSelectFiles: true,
        canSelectFolders: false,
        defaultUri,
        openLabel: 'Insert',
        title: 'Insert file at cursor'
    });
    if (!picked || !picked.length || editor.document.isClosed) {
        return;
    }
    let text;
    try {
        const bytes = await vscode.workspace.fs.readFile(picked[0]);
        text = Buffer.from(bytes).toString('utf8');
        if (text.charCodeAt(0) === 0xFEFF) {
            text = text.slice(1);
        }
    } catch (err) {
        vscode.window.showErrorMessage(`Could not read ${picked[0].fsPath}: ${err.message}`);
        return;
    }
    await editor.edit(edit => edit.replace(editor.selection, text));
}

// Join a blank-line-delimited paragraph into one wrapping line.
// In .tex: headings, \begin/\end, display math, comments, \item; no join
// inside equation/align/verbatim/tabular. In .md: ATX/setext headings,
// thematic breaks, fences, tables, HTML, link defs, list items, $$;
// no join inside fences, front matter, or display math. Inline $...$
// is ordinary text. Ctrl+J is bound to this.
async function joinParagraph() {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
        return;
    }
    const p = paragraphBounds(editor.document, editor.selection);
    if (!p || p.parts.length < 2) {
        return;
    }
    await editor.edit(e => e.replace(p.range, p.indent + p.parts.join(' ')));
}

function continuationIndent(editor, firstIndent) {
    const wi = vscode.workspace.getConfiguration('editor', editor.document).get('wrappingIndent');
    if (wi === 'none') {
        return '';
    }
    if (wi === 'indent' || wi === 'deepIndent') {
        const tab = editor.options.insertSpaces
            ? ' '.repeat(editor.options.tabSize || 4)
            : '\t';
        return firstIndent + tab;
    }
    return firstIndent;
}

function applyVisualBreaks(lineText, ends, contIndent) {
    const chunks = [];
    let last = 0;
    for (const end of ends) {
        let slice = lineText.slice(last, end).trimEnd();
        if (last > 0) {
            slice = contIndent + slice.trimStart();
        }
        chunks.push(slice);
        last = end;
    }
    let tail = lineText.slice(last);
    if (ends.length) {
        tail = contIndent + tail.trimStart();
    }
    chunks.push(tail);
    return chunks.join('\n');
}

// Character offsets where the current view wraps a single physical line.
async function visualWrapEnds(editor, line, lineLen) {
    const saved = editor.selection;
    const ends = [];
    try {
        editor.selection = new vscode.Selection(line, 0, line, 0);
        editor.revealRange(new vscode.Range(line, 0, line, 0));
        for (;;) {
            await vscode.commands.executeCommand('cursorMove', { to: 'wrappedLineEnd' });
            const pos = editor.selection.active;
            if (pos.line !== line || pos.character >= lineLen) {
                break;
            }
            if (ends.length && pos.character <= ends[ends.length - 1]) {
                break;
            }
            ends.push(pos.character);
            await vscode.commands.executeCommand('cursorMove', {
                to: 'down',
                by: 'wrappedLine',
                value: 1
            });
            if (editor.selection.active.line !== line) {
                break;
            }
        }
    } finally {
        editor.selection = saved;
    }
    return ends;
}

// Hard-wrap the paragraph to match the current on-screen wrap (editor
// width), not a fixed column. Same heading/env/math rules as join.
async function reflowParagraph() {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
        return;
    }
    const p = paragraphBounds(editor.document, editor.selection);
    if (!p) {
        return;
    }
    const joined = p.indent + p.parts.join(' ');
    const already = p.startLine === p.endLine
        && editor.document.lineAt(p.startLine).text === joined;
    if (!already) {
        await editor.edit(e => e.replace(p.range, joined), {
            undoStopBefore: true,
            undoStopAfter: false
        });
    }
    const line = p.startLine;
    const lineText = editor.document.lineAt(line).text;
    const ends = await visualWrapEnds(editor, line, lineText.length);
    if (!ends.length) {
        return;
    }
    const cont = continuationIndent(editor, p.indent);
    const wrapped = applyVisualBreaks(lineText, ends, cont);
    const oneLine = new vscode.Range(line, 0, line, lineText.length);
    if (wrapped === lineText) {
        return;
    }
    await editor.edit(e => e.replace(oneLine, wrapped), {
        undoStopBefore: false,
        undoStopAfter: true
    });
}

const DISPLAYLINE = '/Applications/Skim.app/Contents/SharedSupport/displayline';

// Optional command-palette SyncTeX. The Option+Cmd+J key uses LaTeX
// Workshop's synctex (project PDF, works from \\input files). Inverse
// is the same chord in Skim (Scripts → Go to Source) or Shift-Cmd-click.
function syncToSkim() {
    const editor = vscode.window.activeTextEditor;
    if (!editor || editor.document.languageId !== 'latex') {
        return;
    }
    const tex = editor.document.uri.fsPath;
    if (!tex.toLowerCase().endsWith('.tex')) {
        return;
    }
    const pdf = tex.replace(/\.tex$/i, '.pdf');
    const line = String(editor.selection.active.line + 1);
    execFile(DISPLAYLINE, [line, pdf, tex], err => {
        if (err) {
            vscode.window.showErrorMessage(
                'Skim SyncTeX failed (build the PDF first): ' + err.message
            );
        }
    });
}

// ---- Re-indent a frame, or a line, in context ---------------------------
// Cmd+K Cmd+F is VS Code's Format Selection; LaTeX Workshop serves it by
// handing latexindent the selected text ALONE. Selecting a whole frame works
// because a frame starts at column 0. Selecting one line inside a frame does
// not: latexindent sees a one-line document and returns it at column 0, so
// the line is indented relative to itself, not to the frame around it.
//
// These two commands give latexindent the surrounding structure and then keep
// only the lines asked for. The context is the frame around the cursor; outside
// Beamer, the outermost environment whose \begin sits at column 0; failing
// both, the whole document. Only leading whitespace changes, line by line, so
// the cursor keeps its place.

const LATEXINDENT_FALLBACKS = ['/opt/homebrew/bin/latexindent', '/Library/TeX/texbin/latexindent', '/usr/local/bin/latexindent'];

// The OUTERMOST \begin{X} at column 0 above `line` (other than document)
// whose matching column-0 \end{X} is at or below `line`; null when there is
// none. Outermost, because an inner environment left at column 0 by hand is
// exactly the kind of line these commands exist to fix — taking it as the
// context would indent its contents relative to that mistake.
function topLevelEnvAround(doc, line) {
    let found = null;
    for (let i = line; i >= 0; i--) {
        const m = /^\\begin\{([^}]*)\}/.exec(doc.lineAt(i).text);
        if (!m || m[1] === 'document') {
            continue;
        }
        const endRe = new RegExp('^\\\\end\\{' + m[1].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\}');
        for (let j = i + 1; j < doc.lineCount; j++) {
            if (endRe.test(doc.lineAt(j).text)) {
                if (j >= line) {
                    found = { start: i, end: j, name: m[1] };
                }
                break;
            }
        }
    }
    return found;
}

// The frame around `line`: the nearest \begin{frame} above it with no
// \end{frame} in between (frames do not nest), through its \end{frame}.
function frameAround(doc, line) {
    const endRe = /^\s*\\end\{frame\*?\}/;
    let start = -1;
    for (let i = line; i >= 0; i--) {
        const text = doc.lineAt(i).text;
        if (FRAME_RE.test(text)) {
            start = i;
            break;
        }
        if (i < line && endRe.test(text)) {
            return null;
        }
    }
    if (start < 0) {
        return null;
    }
    for (let j = start + 1; j < doc.lineCount; j++) {
        if (endRe.test(doc.lineAt(j).text)) {
            return { start, end: j };
        }
    }
    return null;
}

function editorIndentUnit(editor) {
    const { insertSpaces, tabSize } = editor.options;
    return insertSpaces === false ? '\t' : ' '.repeat(typeof tabSize === 'number' ? tabSize : 4);
}

// Run latexindent on `text` (as LaTeX Workshop does: a temporary file, the
// document's directory as the working directory, defaultIndent from the
// editor) and resolve with the output lines. Rejects when the binary is
// missing, fails, or changes the number of lines — it should not, since the
// line-rewrapping -m mode is off.
function runLatexindent(doc, text, indentUnit) {
    const configured = vscode.workspace.getConfiguration('latex-workshop').get('formatting.latexindent.path') || 'latexindent';
    const candidates = [configured, ...LATEXINDENT_FALLBACKS.filter(c => c !== configured)];
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gk-latexindent-'));
    const tmpFile = path.join(tmpDir, 'in.tex');
    fs.writeFileSync(tmpFile, text);
    const args = ['-c', tmpDir + path.sep, tmpFile, "-y=defaultIndent: '" + indentUnit + "'"];
    const cwd = doc.isUntitled ? os.homedir() : path.dirname(doc.fileName);
    const cleanup = () => { try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch (_) { /* ignore */ } };
    const attempt = i => new Promise((resolve, reject) => {
        execFile(candidates[i], args, { cwd, maxBuffer: 64 * 1024 * 1024 }, (err, stdout, stderr) => {
            if (err && err.code === 'ENOENT' && i + 1 < candidates.length) {
                return attempt(i + 1).then(resolve, reject);
            }
            if (err) {
                return reject(new Error('latexindent failed: ' + (stderr || err.message).trim()));
            }
            resolve(stdout);
        });
    });
    return attempt(0).then(stdout => {
        const inLines = text.split(/\r?\n/);
        const outLines = stdout.split(/\r?\n/);
        if (inLines.length !== outLines.length) {
            throw new Error('latexindent changed the line count (' + inLines.length + ' → ' + outLines.length + '); nothing changed');
        }
        return outLines;
    }).finally(cleanup);
}

// Re-indent document lines [first, last] using the context around `line`.
async function reindentLines(editor, first, last, what) {
    const doc = editor.document;
    const ctx = frameAround(doc, first) || topLevelEnvAround(doc, first) || { start: 0, end: doc.lineCount - 1 };
    if (ctx.end < last) {
        ctx.end = doc.lineCount - 1;
        ctx.start = 0;
    }
    const text = doc.getText(new vscode.Range(ctx.start, 0, ctx.end, doc.lineAt(ctx.end).text.length));
    let out;
    try {
        out = await runLatexindent(doc, text, editorIndentUnit(editor));
    } catch (e) {
        vscode.window.showErrorMessage(e.message);
        return;
    }
    const edits = [];
    for (let i = first; i <= last; i++) {
        const cur = doc.lineAt(i).text;
        const want = out[i - ctx.start];
        if (cur === want) {
            continue;
        }
        const curLead = /^\s*/.exec(cur)[0];
        const wantLead = /^\s*/.exec(want)[0];
        if (cur.slice(curLead.length) === want.slice(wantLead.length)) {
            edits.push({ range: new vscode.Range(i, 0, i, curLead.length), text: wantLead });
        } else {
            edits.push({ range: new vscode.Range(i, 0, i, cur.length), text: want });
        }
    }
    if (!edits.length) {
        vscode.window.setStatusBarMessage(what + ' already indented', 2000);
        return;
    }
    await editor.edit(b => edits.forEach(e => b.replace(e.range, e.text)), { undoStopBefore: true, undoStopAfter: true });
    vscode.window.setStatusBarMessage('Re-indented ' + what + ' (' + edits.length + (edits.length === 1 ? ' line' : ' lines') + ' changed)', 2000);
}

// Cmd+K Shift+Cmd+F: the whole frame around the cursor (outside Beamer, the
// enclosing top-level environment).
async function indentFrame() {
    const editor = vscode.window.activeTextEditor;
    if (!editor || !isLatexDoc(editor.document)) {
        return;
    }
    const line = editor.selection.active.line;
    const target = frameAround(editor.document, line) || topLevelEnvAround(editor.document, line);
    if (!target) {
        vscode.window.setStatusBarMessage('Not inside a frame or a top-level environment', 2500);
        return;
    }
    await reindentLines(editor, target.start, target.end, target.name ? target.name + ' environment' : 'frame');
}

// Cmd+K Option+Cmd+F: the cursor line, or every line the selection touches,
// indented as latexindent would place it within its frame — other lines
// untouched.
async function indentLines() {
    const editor = vscode.window.activeTextEditor;
    if (!editor || !isLatexDoc(editor.document)) {
        return;
    }
    const sel = editor.selection;
    let last = sel.end.line;
    if (!sel.isEmpty && sel.end.character === 0 && last > sel.start.line) {
        last--;
    }
    const n = last - sel.start.line + 1;
    await reindentLines(editor, sel.start.line, last, n === 1 ? 'line' : n + ' lines');
}

let lastQuitAt = 0;
function quitGuard() {
    const now = Date.now();
    if (now - lastQuitAt < 1500) {
        lastQuitAt = 0;
        vscode.commands.executeCommand('workbench.action.quit');
        return;
    }
    lastQuitAt = now;
    vscode.window.setStatusBarMessage('Press Cmd+Q again to quit', 1500);
}

let lastCloseWindowAt = 0;
function closeGuard() {
    const hasTabs = vscode.window.tabGroups.all.some(g => g.tabs.length > 0);
    if (hasTabs) {
        vscode.commands.executeCommand('workbench.action.closeActiveEditor');
        return;
    }
    if (vscode.window.tabGroups.all.length > 1) {
        vscode.commands.executeCommand('workbench.action.closeGroup');
        return;
    }
    const now = Date.now();
    if (now - lastCloseWindowAt < 1500) {
        lastCloseWindowAt = 0;
        vscode.commands.executeCommand('workbench.action.closeWindow');
        return;
    }
    lastCloseWindowAt = now;
    vscode.window.setStatusBarMessage('Press Cmd+W again to close the window', 1500);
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
        6: makeDeco({ // subparagraph
            fontStyle: 'italic',
            light: { color: '#7a3e9d' },
            dark: { color: '#C586C0' }
        }),
        7: makeDeco({ // beamer \begin{frame}
            fontWeight: 'bold',
            light: { color: '#2f5fb3' },
            dark: { color: '#9CDCFE' }
        }),
        // Whole \footnote{...} / \footnotetext{...}: a warm wash so the
        // note is visible as a unit. No foreground change — inner
        // \cite / \emph stay highlighted, and the text stays readable.
        footnote: makeDeco({
            light: { backgroundColor: 'rgba(160, 110, 40, 0.12)' },
            // On Tomorrow Night Blue's navy, a light tan wash either barely
            // showed (0.16) or turned the band a lighter gray that cut the
            // text's contrast (0.28). This dark brown-gray differs from the
            // navy in hue, not lightness, so the text stays as legible as
            // the text outside the footnote.
            dark: { backgroundColor: 'rgba(120, 60, 0, 0.40)' }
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

// ---- pretty headings ---------------------------------------------------------
// On heading lines, hide the LaTeX scaffolding (\section{ … } \label{ … })
// and render: level glyph, the title (already bold+colored by the level
// decorations), and the label dimmed. The line whose cursor is on it shows
// raw code, so editing is normal. Toggle with gkOutline.prettyHeadings.
let prettyOn = true;
let concealDeco = null;
let labelDeco = null;
let afterLabelDeco = null;
let inlineItalicDeco = null;
let inlineBoldDeco = null;
let inlineAlertDeco = null;
const LEVEL_GLYPH = ['¶ ', '¶ ', '§ ', '§§ ', '§§§ ', '¶ ', '¶ ', '▸ '];
let glyphDecos = null;

function ensurePrettyDecos() {
    if (concealDeco) {
        return;
    }
    // near-zero font size + zero opacity: the hidden text takes ~no width and
    // paints nothing (negative letter-spacing smudged glyphs on top of each
    // other). Clicking into it lands the caret there, which reveals the line.
    // !important: the level decorations inject their own font-size (1.15em
    // headings) via the same textDecoration trick, and whichever class the
    // cascade favors would win — the conceal must always out-rank them.
    concealDeco = vscode.window.createTextEditorDecorationType({
        textDecoration: 'none; font-size: 0.001em !important; opacity: 0 !important'
    });
    labelDeco = vscode.window.createTextEditorDecorationType({
        opacity: '0.45', fontStyle: 'italic', fontWeight: 'normal',
        textDecoration: 'none; margin-left: 1ch'   // breathing room after the title
    });
    // beamer label=name lives BEFORE the title in source; re-render it after
    // the line end so it reads like a section's trailing \label
    afterLabelDeco = vscode.window.createTextEditorDecorationType({});
    // inline markup INSIDE heading titles: wrapper hidden, content styled
    inlineItalicDeco = vscode.window.createTextEditorDecorationType({ fontStyle: 'italic' });
    inlineBoldDeco = vscode.window.createTextEditorDecorationType({ fontWeight: 'bold' });
    inlineAlertDeco = vscode.window.createTextEditorDecorationType({
        light: { color: '#b02020' }, dark: { color: '#F48771' }
    });
    glyphDecos = LEVEL_GLYPH.map(g => vscode.window.createTextEditorDecorationType({
        before: { contentText: g, color: new vscode.ThemeColor('descriptionForeground') }
    }));
}

// index of the brace that closes the one at text[open]; -1 if unbalanced
function matchBrace(text, open) {
    let depth = 0;
    for (let i = open; i < text.length; i++) {
        if (text[i] === '{') depth++;
        else if (text[i] === '}' && --depth === 0) return i;
    }
    return -1;
}

const PRETTY_CMD_RE = /\\(part|chapter|section|subsection|subsubsection|paragraph|subparagraph)\*?(\[[^\]]*\])?\{|\\begin\{frame\*?\}(\[[^\]]*\])?\{?|\\only<[^>]*>\{|\\frametitle(<[^>]*>)?\{|\\label\{/g;

function updatePrettyHeadings(editor, st) {
    ensurePrettyDecos();
    const conceal = [];
    const labels = [];
    const afterItems = [];
    const glyphs = LEVEL_GLYPH.map(() => []);
    const italics = [];
    const bolds = [];
    const alerts = [];
    if (prettyOn && editor.document.languageId === 'latex') {
        const activeLines = new Set(editor.selections.map(sel => sel.active.line));
        for (const h of st.headings) {
            if (activeLines.has(h.line)) continue;   // cursor here: raw code
            const text = editor.document.lineAt(h.line).text;
            PRETTY_CMD_RE.lastIndex = 0;
            let m, first = true;
            while ((m = PRETTY_CMD_RE.exec(text))) {
                const tok = m[0];
                if (first && !tok.startsWith('\\label{')) {
                    glyphs[h.level].push(new vscode.Range(h.line, m.index, h.line, m.index));
                    first = false;
                }
                if (tok.startsWith('\\begin{frame') && !tok.endsWith('{')) {
                    // bare \begin{frame} or \begin{frame}[opts] — no title brace.
                    // Conceal it all; a label=name inside the options re-renders
                    // AFTER the line end (in source it precedes the title, where
                    // it would read as a stray word).
                    conceal.push(new vscode.Range(h.line, m.index, h.line, PRETTY_CMD_RE.lastIndex));
                    const lm = /\blabel=([^,\]]+)/.exec(tok);
                    if (lm) {
                        const end = text.length;
                        afterItems.push({
                            range: new vscode.Range(h.line, end, h.line, end),
                            renderOptions: { after: {
                                contentText: lm[1],
                                color: new vscode.ThemeColor('descriptionForeground'),
                                fontStyle: 'italic',
                                margin: '0 0 0 1ch'
                            } }
                        });
                    }
                    continue;
                }
                const close = matchBrace(text, PRETTY_CMD_RE.lastIndex - 1);
                if (close < 0) continue;
                conceal.push(new vscode.Range(h.line, m.index, h.line, PRETTY_CMD_RE.lastIndex));
                conceal.push(new vscode.Range(h.line, close, h.line, close + 1));
                if (tok.startsWith('\\label{')) {
                    labels.push(new vscode.Range(h.line, PRETTY_CMD_RE.lastIndex, h.line, close));
                }
            }
            // inline markup inside the title: hide wrappers, style content
            const INLINE_RE = /\\(emph|textit|textbf|alert[a-z]?)\{|\\_|\\dots\b/g;
            let im;
            while ((im = INLINE_RE.exec(text))) {
                const t = im[0];
                if (t === '\\_') {
                    conceal.push(new vscode.Range(h.line, im.index, h.line, im.index + 1));
                    continue;
                }
                if (t === '\\dots') {
                    conceal.push(new vscode.Range(h.line, im.index, h.line, INLINE_RE.lastIndex));
                    afterItems.push({
                        range: new vscode.Range(h.line, im.index, h.line, im.index),
                        renderOptions: { after: { contentText: '…' } }
                    });
                    continue;
                }
                const iclose = matchBrace(text, INLINE_RE.lastIndex - 1);
                if (iclose < 0) continue;
                conceal.push(new vscode.Range(h.line, im.index, h.line, INLINE_RE.lastIndex));
                conceal.push(new vscode.Range(h.line, iclose, h.line, iclose + 1));
                const content = new vscode.Range(h.line, INLINE_RE.lastIndex, h.line, iclose);
                if (im[1] === 'emph' || im[1] === 'textit') italics.push(content);
                else if (im[1] === 'textbf') bolds.push(content);
                else alerts.push(content);
            }
        }
    }
    editor.setDecorations(concealDeco, conceal);
    editor.setDecorations(labelDeco, labels);
    editor.setDecorations(afterLabelDeco, afterItems);
    editor.setDecorations(inlineItalicDeco, italics);
    editor.setDecorations(inlineBoldDeco, bolds);
    editor.setDecorations(inlineAlertDeco, alerts);
    glyphDecos.forEach((d, i) => editor.setDecorations(d, glyphs[i]));
}

function updateDecorations(editor) {
    if (!editor || editor.document.languageId !== 'latex') {
        return;
    }
    const decos = ensureDecos();
    const st = computeStructure(editor.document);
    const buckets = { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [], 7: [] };
    for (const h of st.headings) {
        const line = editor.document.lineAt(h.line);
        buckets[h.level].push(new vscode.Range(
            h.line, line.firstNonWhitespaceCharacterIndex,
            h.line, line.text.length
        ));
    }
    for (const lvl of ['0', '1', '2', '3', '4', '5', '6', '7']) {
        editor.setDecorations(decos[lvl], buckets[lvl]);
    }
    editor.setDecorations(decos.footnote, footnoteRanges(editor.document));
    updatePrettyHeadings(editor, st);
}

function updateAllVisible() {
    for (const editor of vscode.window.visibleTextEditors) {
        updateDecorations(editor);
    }
}

function countWords(text) {
    const t = text.replace(/\s+/g, ' ').trim();
    if (!t) {
        return 0;
    }
    return t.split(' ').length;
}

function orderedRange(sel) {
    const pts = [sel.start, sel.end, sel.anchor, sel.active];
    let min = pts[0];
    let max = pts[0];
    for (const p of pts) {
        if (p.isBefore(min)) {
            min = p;
        }
        if (p.isAfter(max)) {
            max = p;
        }
    }
    return new vscode.Range(min, max);
}

function selectionWordCount(editor, selections) {
    let n = 0;
    for (const sel of selections || editor.selections) {
        const range = orderedRange(sel);
        if (range.isEmpty) {
            continue;
        }
        n += countWords(editor.document.getText(range));
    }
    return n;
}

function createSelectionWordCountItem() {
    // Left: the right-hand Ln/Col item grows to "N selected" when you
    // drag downward and can shove a Right-aligned count into the overflow.
    const item = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 1);
    item.tooltip = 'Words in the highlight (source text)';
    const refresh = (editor, selections) => {
        editor = editor || vscode.window.activeTextEditor;
        if (!editor) {
            item.hide();
            return;
        }
        const n = selectionWordCount(editor, selections);
        const hasRange = (selections || editor.selections).some(sel => !orderedRange(sel).isEmpty);
        if (!hasRange) {
            item.hide();
            return;
        }
        item.text = n === 1 ? '1 word' : `${n} words`;
        item.show();
    };
    return { item, refresh };
}

// ---- build on save -----------------------------------------------------------
// Cmd+S shows the saved file's result, in this order:
//   1. A file that a justfile's `build` recipe uses (see justbuild.js; the
//      donor report in king-ai-human-reviews) runs `just build` there, whatever
//      its language, and the PDF the build reports is shown in Skim the way a
//      LaTeX build's is. Its LaTeX files are templates, not documents, so
//      LaTeX Workshop is not run on them.
//   2. Otherwise a LaTeX file builds through LaTeX Workshop (ltx).
//   3. Otherwise a Markdown file, which is read as it is, is shown in Typora
//      (see typora.js).
//   4. Any other file is only saved.
const justBuilds = new Map();   // folder -> { again } while `just build` runs there
let buildChannel = null;        // Output panel "Build on save": every build's output
let buildStatus = null;         // status-bar item: building / built / failed

function buildOnSave(doc) {
    if (doc.uri.scheme !== 'file') {
        return;
    }
    const dir = findJustBuildDir(doc.fileName);
    if (dir) {
        void justBuild(dir);
        return;
    }
    if (doc.languageId === 'markdown') {
        void showInTypora(doc.fileName);
        return;
    }
    if (doc.languageId !== 'latex') {
        return;
    }
    // Workshop's own on-save build skips root discovery and silently
    // does nothing if it missed \documentclass at startup (lone file,
    // Google Drive). latex-workshop.build looks again.
    void vscode.commands.executeCommand('latex-workshop.build');
}

async function justBuild(dir) {
    const running = justBuilds.get(dir);
    if (running) {
        running.again = true;   // saved again mid-build: build once more after it
        return;
    }
    const state = { again: false };
    justBuilds.set(dir, state);
    const name = path.basename(dir);
    if (!buildChannel) {
        buildChannel = vscode.window.createOutputChannel('Build on save');
    }
    if (!buildStatus) {
        buildStatus = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 0);
        buildStatus.command = { title: 'Show build output', command: 'gkOutline.showBuildOutput' };
    }
    let ok = true;
    try {
        do {
            state.again = false;
            buildChannel.appendLine(`\n$ just build    (${dir}, ${new Date().toLocaleTimeString()})`);
            buildStatus.text = `$(sync~spin) Building ${name}`;
            buildStatus.tooltip = `just build in ${dir}; click for its output`;
            buildStatus.show();
            const r = await runJustBuild(dir, s => buildChannel.append(s));
            ok = r.code === 0;
            if (ok) {
                buildStatus.text = `$(check) Built ${name}`;
                if (r.pdf) {
                    execFile(path.join(os.homedir(), 'bin', 'skim-ensure'), [r.pdf], () => {});
                }
            } else {
                buildStatus.text = `$(error) Build failed: ${name}`;
                // just's own closing line ("error: recipe `check` failed …") names
                // only the step; the line before it says what went wrong.
                const lines = r.output.trim().split('\n').filter(l => l.trim());
                const last = lines.filter(l => !/^error: [Rr]ecipe `/.test(l)).pop() || lines.pop() || `exit ${r.code}`;
                vscode.window.showErrorMessage(`just build failed in ${name}: ${last}`, 'Show output')
                    .then(pick => { if (pick) buildChannel.show(true); });
            }
        } while (state.again);
    } finally {
        justBuilds.delete(dir);
    }
    setTimeout(() => {
        if (justBuilds.size === 0) {
            buildStatus.hide();
        }
    }, ok ? 4000 : 20000);
}

// ---- smart TeX quotes ----------------------------------------------------
// `` opens a quotation, '' closes it. The choice is positional, the way Emacs
// tex-mode's tex-insert-quote decides it: a quote following whitespace or an
// opening delimiter opens; anything else closes. No state is kept, so the
// behavior is identical on a reopened file or a mid-paragraph edit.
const QUOTE_OPENS_AFTER = /[\s([{~\-`]/;

async function insertQuote() {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
        return;
    }
    const doc = editor.document;
    await editor.edit(e => {
        for (const sel of editor.selections) {
            if (!sel.isEmpty) {
                e.replace(sel, '``' + doc.getText(sel) + "''");
                continue;
            }
            const before = doc.lineAt(sel.start.line).text.slice(0, sel.start.character);
            // An odd run of backslashes means this quote is an accent, not a
            // quotation: \"o is o-umlaut. Leave it as a literal " character.
            const backslashes = (before.match(/\\*$/) || [''])[0].length;
            if (backslashes % 2 === 1) {
                e.insert(sel.start, '"');
                continue;
            }
            const prev = before.slice(-1);
            const opens = prev === '' || QUOTE_OPENS_AFTER.test(prev);
            e.insert(sel.start, opens ? '``' : "''");
        }
    });
}

// ---- smart fold toggle -----------------------------------------------------
// Option+Cmd+T. editor.toggleFold opens only the outermost level, so a nested
// fold VS Code remembered as collapsed (the abstract inside the
// \begin{document} block, a subsection inside a section) stays shut and the
// region looks broken. Opening here unfolds recursively; closing folds just
// the innermost region, like the stock toggle.
async function toggleFoldSmart() {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
        return;
    }
    if (editor.document.languageId !== 'latex') {
        await vscode.commands.executeCommand('editor.toggleFold');
        return;
    }
    const cursor = editor.selection.active.line;
    const nextVisible = editor.visibleRanges.some(r =>
        r.start.line <= cursor + 1 && cursor + 1 <= r.end.line);
    if (!nextVisible) {
        await vscode.commands.executeCommand('editor.unfoldRecursively',
            { selectionLines: [cursor] });
    } else {
        await vscode.commands.executeCommand('editor.fold',
            { levels: 1, selectionLines: [cursor] });
    }
}

// ---- kill to end of visible line -------------------------------------------
// Ctrl+K. The default deleteAllRight works on the LOGICAL line, which in this
// setup is a whole paragraph (paragraphs are joined to one line and soft-
// wrapped). Emacs visual-line-mode semantics instead: delete to the end of
// the wrapped line, saving the text to the clipboard so it can be yanked
// back; at the end of a line, delete forward (joining lines at a physical
// end). Consecutive kills do not append, unlike a real kill ring.
async function killVisibleLine() {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
        return;
    }
    await vscode.commands.executeCommand('cursorEndSelect');
    const sels = editor.selections;
    if (sels.some(s => !s.isEmpty)) {
        const text = sels.map(s => editor.document.getText(s)).join('\n');
        await vscode.env.clipboard.writeText(text);
        await editor.edit(e => sels.forEach(s => { if (!s.isEmpty) e.delete(s); }));
    } else {
        await vscode.commands.executeCommand('deleteRight');
    }
}

// ---- symbol diagnostics ------------------------------------------------------
// Cmd+Shift+P → "GK Outline: Debug document symbols". Prints what the symbol
// provider hands to sticky scroll / breadcrumbs for the active file, plus
// whether any symbol spans the current viewport top (what sticky pins on).
async function debugSymbols() {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
        return;
    }
    const uri = editor.document.uri;
    const syms = await vscode.commands.executeCommand('vscode.executeDocumentSymbolProvider', uri);
    const out = [];
    const top = editor.visibleRanges[0] ? editor.visibleRanges[0].start.line : 0;
    let spanning = 0;
    const walk = (list, depth) => {
        for (const sy of list || []) {
            const r = sy.range;
            if (r.start.line <= top && top <= r.end.line) spanning++;
            if (out.length < 40) {
                out.push('  '.repeat(depth) + `${sy.name} [${r.start.line + 1}-${r.end.line + 1}]`);
            }
            walk(sy.children, depth + 1);
        }
    };
    walk(syms, 0);
    const header = `symbols: ${syms ? syms.length : 'NONE (provider returned nothing)'} top-level; ` +
        `viewport top line ${top + 1}; symbols spanning it: ${spanning}`;
    const doc = await vscode.workspace.openTextDocument({ content: header + '\n\n' + out.join('\n'), language: 'text' });
    await vscode.window.showTextDocument(doc, { preview: true });
}

function activate(context) {
    let timer = null;
    const selWords = createSelectionWordCountItem();
    selWords.refresh();
    context.subscriptions.push(
        selWords.item,
        vscode.window.onDidChangeTextEditorSelection(e => selWords.refresh(e.textEditor, e.selections)),
        vscode.window.onDidChangeTextEditorSelection(e => updateDecorations(e.textEditor)),
        vscode.window.onDidChangeActiveTextEditor(ed => selWords.refresh(ed)),
        vscode.languages.registerFoldingRangeProvider({ language: 'latex' }, provider),
        vscode.commands.registerCommand('gkOutline.foldLevel1', () => applyLevel(0)),
        vscode.commands.registerCommand('gkOutline.foldLevel2', () => applyLevel(HIERARCHY.indexOf('subsection'))),
        vscode.commands.registerCommand('gkOutline.foldLevel3', () => applyLevel(HIERARCHY.indexOf('subsubsection'))),
        vscode.commands.registerCommand('gkOutline.solo', () => soloCurrent()),
        vscode.commands.registerCommand('gkOutline.insertFile', () => insertFile()),
        vscode.commands.registerCommand('gkOutline.joinParagraph', () => joinParagraph()),
        vscode.commands.registerCommand('gkOutline.reflowParagraph', () => reflowParagraph()),
        vscode.commands.registerCommand('gkOutline.sentenceForward', () => moveSentence(1, false)),
        vscode.commands.registerCommand('gkOutline.sentenceBackward', () => moveSentence(-1, false)),
        vscode.commands.registerCommand('gkOutline.sentenceForwardSelect', () => moveSentence(1, true)),
        vscode.commands.registerCommand('gkOutline.sentenceBackwardSelect', () => moveSentence(-1, true)),
        vscode.commands.registerCommand('gkOutline.debugSymbols', () => debugSymbols()),
        vscode.commands.registerCommand('gkOutline.prettyHeadings', () => {
            prettyOn = !prettyOn;
            updateDecorations(vscode.window.activeTextEditor);
            vscode.window.setStatusBarMessage('Pretty headings ' + (prettyOn ? 'on' : 'off'), 2000);
        }),
        vscode.commands.registerCommand('gkOutline.killVisibleLine', () => killVisibleLine()),
        vscode.commands.registerCommand('gkOutline.toggleFold', () => toggleFoldSmart()),
        vscode.commands.registerCommand('gkOutline.insertQuote', () => insertQuote()),
        vscode.commands.registerCommand('gkOutline.syncToSkim', () => syncToSkim()),
        vscode.commands.registerCommand('gkOutline.quitGuard', () => quitGuard()),
        vscode.commands.registerCommand('gkOutline.closeGuard', () => closeGuard()),
        vscode.commands.registerCommand('gkOutline.indentFrame', () => indentFrame()),
        vscode.commands.registerCommand('gkOutline.indentLines', () => indentLines()),
        vscode.workspace.onDidSaveTextDocument(buildOnSave),
        vscode.commands.registerCommand('gkOutline.showBuildOutput', () => buildChannel && buildChannel.show(true)),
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
