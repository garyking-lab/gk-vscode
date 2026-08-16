# gk-vscode

Gary's VS Code configuration, kept in version control so every Mac gets the
same setup and every change is recorded. Private repo:
`git@github.com:iqss-research/gk-vscode.git`.

This is the VS Code counterpart to
[gk-mac-setup](https://github.com/iqss-research/gk-mac-setup) (machine-level
setup) — that repo installs the machine; this repo configures VS Code.

## How to use this repo

**Set up VS Code on a new Mac (or apply updates on an existing one):**

```bash
cd ~/Documents/github/gk-vscode   # clone first if it isn't there yet
git pull
./install.sh
```

`install.sh` backs up whatever is currently on the machine (to
`~/.gk-vscode-backups/`), then installs the settings, keybindings, snippets,
spell-check dictionary, and all extensions listed in
`vscode/extensions.txt`. It is safe to run repeatedly.

**Save changes you made inside VS Code back to the repo:**

```bash
cd ~/Documents/github/gk-vscode
./capture.sh          # copies live config into the repo
git diff              # review what changed
git add -A && git commit -m "Update VS Code config" && git push
```

Or just tell the agent: *"capture my VS Code config and push it"*.

## What's in here

| Path | What it is |
|---|---|
| `vscode/settings.json` | All user settings (editor behavior, LaTeX Workshop recipes and tools, Grammarly, spell checker, theme) |
| `vscode/keybindings.json` | Custom keyboard shortcuts (see table below) |
| `vscode/tasks.json` | User tasks (open current file in Typora) |
| `vscode/snippets/` | Snippets — currently `q` → LaTeX ``\`\`...''`` quotes in .tex files |
| `vscode/extensions.txt` | The full extension list, one ID per line |
| `cspell/custom-dictionary-user.txt` | Personal spell-check dictionary (covariate, ignorability, Kosuke, ...) |
| `extensions/gk.gk-outline/` | Our extension: Emacs-style LaTeX folding, heading/footnote styling, join/reflow, Skim forward sync, Cmd+Q guard |
| `skim/Go to Source.applescript` | Skim Scripts-menu command for inverse SyncTeX (PDF → VS Code) |
| `install.sh` | Apply repo → this Mac (Skim inverse search + Option+Cmd+J in Skim) |
| `capture.sh` | Snapshot this Mac → repo |
| `scripts/patch-lw-diagnostics.py` | Narrow LaTeX Workshop squiggles to the cite/ref key |
| `docs/EMACS_PORT.md` | Roadmap for porting IQSS.emacs features to VS Code |

## Your custom keybindings

| Key | What it does |
|---|---|
| `Option+Cmd+Y` | Choose a LaTeX build recipe (pdflatex, xelatex, latexmk, ...) |
| `Shift+Option+B` | Open the compiled PDF in the external viewer |
| `Option+Cmd+F` | Toggle Copilot / inline suggestions on and off |
| `Option+Cmd+Q` | Toggle the dropdown suggestion popup on and off |
| `Option+Cmd+H` | Toggle highlighting of other occurrences of the word under the cursor |
| `Option+'` | Insert LaTeX quotation marks (`` `` ... '' ``) in .tex files |
| `Cmd+Delete` | Delete to the beginning of the visual (wrapped) line, like Emacs — not the physical line |
| `Ctrl+J` | Join the paragraph under the cursor into one wrapping line |
| `Ctrl+Shift+J` | Reflow: hard-wrap that paragraph where it currently wraps on screen |
| `Ctrl+Up` / `Ctrl+Down` | Scroll the view without moving the cursor (Emacs) |
| `Cmd+Q` | Quit only if pressed twice within 1.5s (status bar prompt) |
| `Option+Cmd+J` | SyncTeX both ways: VS Code → that spot in Skim, or Skim → that line in VS Code |
| `Shift+Option+Cmd+T` | Open the current markdown/text file in Typora |

**Outline-mode style folding.** In `.tex` files this works exactly like
Emacs outline-mode, via the small `gk-outline` extension that lives in this
repo: every heading folds only its own body text, so all
section/subsection/paragraph headings stay visible no matter what is
collapsed.

| Key | What it does |
|---|---|
| `Option+Cmd+1` | Overview: every heading visible, all body text hidden (the Emacs outline view) |
| `Option+Cmd+2` | Same, but section intro text (before the first subsection) stays open |
| `Option+Cmd+3` | Same, but section and subsection intro text stays open |
| `Option+Cmd+A` | Open everything |
| `Option+Cmd+T` | Toggle the body under the cursor open/closed |
| `Option+Cmd+0` (or `O`) | Solo: fold every other section; keep the one under the cursor open |

The everyday workflow: `Option+Cmd+1` for the skeleton, arrow to (or click)
a heading, then `Option+Cmd+T` to open just that body — or `Option+Cmd+0`
from anywhere to solo the part you're editing.

In markdown and code files the same keys use VS Code's native fold levels
(headings/blocks), which are hierarchical: folding a level hides what's
beneath it.

How the LaTeX part works: VS Code's stock folding (from LaTeX Workshop)
makes a section's fold region span the whole section including its
subsections, so collapsing anything hides the child headings — nothing like
Emacs. The `gk-outline` extension supplies Emacs-style regions instead
(heading to next heading of any level) and is set as the default folding
provider for LaTeX in `settings.json`. `install.sh` installs it
automatically.

The extension also styles heading lines like Emacs's `font-latex` faces so
they stand out from body text: sections are larger, bold, and bright blue;
subsections slightly smaller in a lighter blue; `\paragraph` headings bold
italic purple. `\footnote{...}` (and `\footnotetext`) get a light warm wash
over the whole command so the note is visible as a unit without dimming the
text or hiding inner `\cite` / `\emph`. Colors adapt to light and dark
themes. To tune them, edit `ensureDecos()` in
`extensions/gk.gk-outline/extension.js` and re-run `install.sh`.

**Join and reflow.** Both operate on the blank-line paragraph under the
cursor (or a multi-line selection). They never include a heading line
(`\part` / `\chapter` / `\section` / `\subsection` / `\subsubsection` /
`\paragraph` / `\subparagraph`, starred or not). Text that still sits on
the heading line — no newline after the closing `}` — stays with the
heading. `Ctrl+J` makes one long line (visual wrap does the rest).
`Ctrl+Shift+J` inserts real newlines at the current on-screen wrap
(editor width), so widen or narrow the window and reflow again to match.
`.tex` files wrap to the viewport (`editor.wordWrap` is `on`), same as
other languages.

**Skim line sync (both directions).** `Option+Cmd+J` is the same chord
both ways: in VS Code it jumps from the cursor to that spot in the PDF;
in Skim it jumps from the current PDF location back to that `.tex` line
(Scripts → Go to Source — Skim has no built-in Sync menu item).
Shift-Cmd-click in Skim still does the same inverse search. `install.sh`
points Skim’s Sync editor at the `code` CLI, installs that script, and
binds the shortcut; **quit and reopen Skim** after install or the
click-back still goes to Emacs. Skim stores only one inverse-search
target. The PDF must already be built (latexmk is run with SyncTeX).

## Basic commands cheat sheet

The one to remember: `Cmd+Shift+P` opens the Command Palette — type what you
want ("wrap", "theme", "recipe") and it finds the command, showing its
shortcut if it has one.

**Files and navigation**

| Key | What it does |
|---|---|
| `Cmd+P` | Open a file by typing part of its name |
| `Cmd+Shift+P` | Command Palette (run any command by name) |
| `Ctrl+G` | Go to line number |
| `Cmd+Shift+O` | Jump to a section/symbol in this file (LaTeX sections too) |
| `Ctrl+Tab` | Switch between open files |
| `Cmd+W` / `Cmd+S` | Close / save file |
| `Cmd+B` | Show/hide the sidebar |
| `Cmd+\` | Split the editor side by side |

**Editing**

| Key | What it does |
|---|---|
| `Cmd+Z` / `Cmd+Shift+Z` | Undo / redo |
| `Cmd+D` | Select next occurrence of current word (repeat to multi-edit) |
| `Option+Up/Down` | Move current line up/down |
| `Option+Shift+Up/Down` | Duplicate current line up/down |
| `Cmd+/` | Comment/uncomment line (uses `%` in .tex) |
| `Cmd+X` (no selection) | Cut whole line |
| `F2` | Rename symbol everywhere |

**Search**

| Key | What it does |
|---|---|
| `Cmd+F` | Find in this file |
| `Cmd+Option+F` | Find and replace in this file |
| `Cmd+Shift+F` | Search across all files in the folder (`build/` is excluded) |

**LaTeX (LaTeX Workshop)**

| Key | What it does |
|---|---|
| `Option+Cmd+B` | Build the document (default recipe) |
| `Option+Cmd+Y` | Pick a build recipe (yours, see above) |
| `Option+Cmd+V` | View the PDF (Skim) |
| `Shift+Option+B` | Open the PDF in Skim |
| `Option+Cmd+J` | SyncTeX both ways: VS Code → that spot in Skim, or Skim → that line in VS Code |
| Shift-Cmd-click in Skim | Same inverse search as `Option+Cmd+J` in Skim |
| `Option+Cmd+C` | Clean auxiliary files |

**Terminal and git**

| Key | What it does |
|---|---|
| ``Ctrl+` `` | Show/hide the built-in terminal |
| `Ctrl+Shift+G` | Open the Source Control (git) panel |

## Notable settings already configured

- **LaTeX**: Default build is `latexmk` with aux/log in `build/` and the PDF
  next to the `.tex` — the same layout as Emacs and `ltx`, so you can build
  in VS Code, the terminal, or Emacs and they share one PDF/Skim window.
  For papers with `\externaldocument` (a separate appendix), use `ltx` in
  the terminal when you need the partner document rebuilt; VS Code will
  then pick up those `.aux` files. `.tex` files wrap to the viewport
  (same as other languages). Bad-box warnings are hidden. Undefined
  citations/labels underline the key only, not the whole paragraph.
  LTeX/Grammarly stay off `.tex` (they treat a wrapped paragraph as one
  sentence). `build/` is excluded from search. `Option+Cmd+J` in Skim
  (or Shift-Cmd-click) jumps to that line in VS Code (`install.sh` sets
  Skim’s Sync editor and the shortcut; restart Skim after install).
- **Sticky scroll**: the current section heading stays pinned at the top
  (at most 3 lines, so a deep LaTeX nest does not eat the window).
- **Diffs**: the built-in diff editor wraps and uses the advanced
  (word-level) algorithm, so a changed word in a long paragraph is visible.
- **Typora**: `Shift+Option+Cmd+T` opens the current markdown or plain-text
  file in Typora (same file on disk; save first). VS Code’s `Cmd+Shift+V`
  is a read-only preview, not WYSIWYG. Typora itself is installed by
  [gk-mac-setup](https://github.com/iqss-research/gk-mac-setup).
- **Bibliography:** shared refs live in
  [gkbibtex](https://github.com/iqss-research/gkbibtex) — see that README
  (`\input{gkbib}`, `refs.bib`, Overleaf). Not configured here.
- **Writing**: Grammarly on `.txt` and README files (American English,
  most style/bias nags turned off) — **not** on `.tex`, where it underlines
  whole paragraphs. LTeX is markdown/html only. Code Spell Checker uses
  your personal dictionary on all of these.
- **Suggestions**: quick-suggestions off by default, with the keybindings
  above to flip Copilot and dropdown suggestions on when wanted.
- **R**: R language support and debugger extensions installed.

## Emacs → VS Code porting

You currently work in Emacs with the IQSS.emacs configuration. The plan for
bringing its key features over — latexmk builds into `build/` with Skim
SyncTeX, fast spell checking, pandoc markdown preview, word-level diffs, and
so on — lives in [`docs/EMACS_PORT.md`](docs/EMACS_PORT.md). We'll port
these incrementally; each change gets committed here so it propagates to all
your Macs via `git pull && ./install.sh`.
