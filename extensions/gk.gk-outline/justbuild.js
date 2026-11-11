// Build-on-save for files that a justfile builds (no VS Code API here, so
// tests can load this file with plain node).
//
// A file belongs to a just build when the nearest justfile at or above its
// folder, within its git repository, has a recipe named `build` and uses the
// file: its path relative to the justfile's folder appears in a command (not
// in a comment or an echo/printf message), or it is the justfile itself. The
// rapidPeer donor report (king-ai-human-reviews/donor-report) is Markdown that
// Pandoc and XeLaTeX turn into a PDF, so saving its report.md, template.tex,
// SVG, or JSON runs `just build`; its README.md, which the justfile mentions
// only in an error message, is Markdown read as it is, like any other.

const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const JUSTFILE_NAMES = ['justfile', 'Justfile', '.justfile'];
// A recipe header starts in column 0: `build:` or `build: dep1 dep2` or
// `build arg:`; `build := ...` is a variable, not a recipe.
const BUILD_RECIPE_RE = /^@?build\b[^\n:=]*:(?!=)/m;

const escapeRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Does the justfile `text`, in folder `dir`, use `file`? Comments and the
// quoted text of echo/printf are dropped first, so a message such as "See
// README.md for setup." does not make README.md a build input.
function justfileUses(dir, text, file) {
    const rel = path.relative(dir, path.resolve(file)).split(path.sep).join('/');
    if (JUSTFILE_NAMES.includes(rel)) {
        return true;
    }
    const code = text.split('\n')
        .filter(line => !/^\s*#/.test(line))
        .map(line => line.replace(/\b(echo|printf)\s+("[^"]*"|'[^']*')/g, '$1'))
        .join('\n');
    return new RegExp('(^|[\\s"\'=/(])' + escapeRe(rel) + '($|[\\s"\';)])', 'm').test(code);
}

// The folder whose justfile has a `build` recipe that uses `file`, or null.
// The nearest justfile decides: one without `build`, or one that does not use
// the file, means no just build. The search stops at the repository root (a
// folder holding .git) and at $HOME.
function findJustBuildDir(file) {
    const home = os.homedir();
    let dir = path.dirname(path.resolve(file));
    for (;;) {
        for (const name of JUSTFILE_NAMES) {
            const jf = path.join(dir, name);
            let text;
            try {
                text = fs.readFileSync(jf, 'utf8');
            } catch (e) {
                continue;
            }
            return BUILD_RECIPE_RE.test(text) && justfileUses(dir, text, file) ? dir : null;
        }
        const parent = path.dirname(dir);
        if (dir === home || parent === dir || fs.existsSync(path.join(dir, '.git'))) {
            return null;
        }
        dir = parent;
    }
}

// The PDF a finished build produced: the last existing *.pdf path named in its
// output that was written after `startMs` (the donor report prints "Built:
// final/rapidpeer-donor-report.pdf (7 pages)"); failing that, the newest PDF
// in the folder or its subfolders, two levels down, written after `startMs`.
function builtPdf(dir, output, startMs) {
    const fresh = p => {
        try {
            return fs.statSync(p).mtimeMs >= startMs - 1000;
        } catch (e) {
            return false;
        }
    };
    const named = (output.match(/[^\s'"()]+\.pdf\b/g) || [])
        .map(p => path.resolve(dir, p))
        .filter(fresh);
    if (named.length) {
        return named[named.length - 1];
    }
    let best = null;
    let bestMs = startMs - 1000;
    const scan = (d, depth) => {
        let entries;
        try {
            entries = fs.readdirSync(d, { withFileTypes: true });
        } catch (e) {
            return;
        }
        for (const ent of entries) {
            const p = path.join(d, ent.name);
            if (ent.isDirectory()) {
                if (depth > 0 && ent.name !== '.git' && ent.name !== 'node_modules') {
                    scan(p, depth - 1);
                }
            } else if (ent.name.endsWith('.pdf')) {
                const ms = fs.statSync(p).mtimeMs;
                if (ms >= bestMs) {
                    best = p;
                    bestMs = ms;
                }
            }
        }
    };
    scan(dir, 2);
    return best;
}

// Run `just build` in `dir`; `onData` receives output as it arrives. Resolves
// to { code, output, pdf } once the build exits; pdf is null on failure. The
// PATH puts Homebrew and TeX ahead of whatever VS Code inherited, since an app
// started from the Dock does not read the shell's PATH.
function runJustBuild(dir, onData) {
    const startMs = Date.now();
    const env = Object.assign({}, process.env);
    env.PATH = [path.join(os.homedir(), 'bin'), '/opt/homebrew/bin', '/usr/local/bin',
        '/Library/TeX/texbin', process.env.PATH || '/usr/bin:/bin'].join(':');
    return new Promise(resolve => {
        let output = '';
        const take = chunk => {
            const s = chunk.toString();
            output += s;
            if (onData) {
                onData(s);
            }
        };
        let child;
        try {
            child = spawn('just', ['build'], { cwd: dir, env });
        } catch (e) {
            resolve({ code: -1, output: String(e), pdf: null });
            return;
        }
        child.stdout.on('data', take);
        child.stderr.on('data', take);
        child.on('error', e => resolve({ code: -1, output: output + String(e), pdf: null }));
        child.on('close', code => resolve({
            code,
            output,
            pdf: code === 0 ? builtPdf(dir, output, startMs) : null,
        }));
    });
}

module.exports = { findJustBuildDir, justfileUses, builtPdf, runJustBuild, BUILD_RECIPE_RE };
