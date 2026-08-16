# Porting IQSS.emacs features to VS Code

Your Emacs setup (IQSS.emacs plus `~/.emacs.d/custom.el`) has a number of
features worth carrying over. This is the working list — as each item is
ported, the settings land in `vscode/settings.json` / `keybindings.json` and
get committed, so all Macs pick them up.

## Status: what already has an equivalent in this repo

| Emacs feature | VS Code status |
|---|---|
| **outline-mode** (headings visible, bodies folded) | **Ported.** The `gk-outline` extension in this repo provides Emacs-style fold regions for LaTeX; `Option+Cmd+1/2/3` for overviews, `Option+Cmd+T` toggle, `Option+Cmd+0` (or `O`) solo, `Option+Cmd+A` open all |
| AUCTeX build via latexmk | **Ported.** Default recipe is `latexmk -auxdir=build -emulate-aux-dir`, same as Emacs/`ltx` |
| Spell checking (jinx) | Code Spell Checker + your custom dictionary. LTeX/Grammarly stay off `.tex` (they mark whole wrapped paragraphs) |
| Markdown preview via pandoc | Built-in `Cmd+Shift+V` preview; `Shift+Option+Cmd+T` opens the file in Typora |
| R editing (ESS) | R extension + R Debugger installed |

## To port (in rough priority order)

1. **latexmk into `build/` with aux-dir emulation.** **Done.** Same flags as
   Emacs/`ltx`. VS Code, Emacs, and `ltx` share `build/*.aux` and the PDF
   beside the `.tex`. For `\externaldocument` pairs, run `ltx` when the
   partner file itself changed.

2. **Skim as the PDF viewer with SyncTeX.** **Done** for forward search
   (`Option+Cmd+J` / view). Inverse search (Shift+Cmd+click in Skim → VS
   Code) still needs Skim → Sync → Preset: Custom, Command: `code`,
   Arguments: `--goto %file:%line`.

3. **Scroll without moving the cursor** (`Ctrl+Up` / `Ctrl+Down` in Emacs).
   Port: keybindings for `scrollLineUp` / `scrollLineDown`.

4. **Word-level diffs** (magit's refined diffs — much easier to read for
   prose and LaTeX). Port: `diffEditor.wordWrap` + `git.diffEditor` word-diff
   settings, or GitLens.

5. **Cmd+Q guard.** Emacs ignores `Cmd+Q` so a slip doesn't quit with unsaved
   work. VS Code: hot exit is on by default (unsaved work survives quit), so
   this may need nothing; alternatively rebind `Cmd+Q` to require a double
   press (`workbench.action.quit` tweak).

6. **Window size/placement on launch** (Emacs opens at a comfortable size,
   top-right, shrinking on the laptop screen). VS Code:
   `window.newWindowDimensions` and `window.restoreWindows` get most of the
   way there.

7. **`ltx` wrapper integration.** Your terminal `ltx` command (xr
   auto-discovery, warning summaries) can be exposed inside VS Code as a
   Task (`Cmd+Shift+B`) so you can run it without leaving the editor.

## How we'll work

Change one thing at a time in VS Code on this Mac, test it, run
`./capture.sh`, commit, push. Ask the agent to do any item above and it will
implement, test, and commit it.
