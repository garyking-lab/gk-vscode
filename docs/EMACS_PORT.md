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
| Skim SyncTeX (forward + click-back) | **Ported.** `Option+Cmd+J` both ways: VS Code → that spot in Skim, or Skim → that line in VS Code (Scripts menu “Go to Source”; Skim has no built-in Sync item). Shift-Cmd-click in Skim still works. `install.sh` writes Skim’s Sync editor and the shortcut. Restart Skim after install. Replaces Emacs click-back (Skim stores one target). |
| Cmd+Q guard | **Ported.** Press `Cmd+Q` twice within 1.5s to quit. |
| Scroll without moving the cursor | **Ported.** `Ctrl+Up` / `Ctrl+Down` (`scrollLineUp` / `scrollLineDown`). If a new Mac steals the keys, turn off Mission Control’s Ctrl+Up/Down shortcuts. |
| Word-level diffs (magit refined) | **Ported.** `diffEditor.diffAlgorithm` is `advanced`; the diff editor wraps. |
| Join / unfill paragraph | **Ported.** `Ctrl+J` joins the blank-line paragraph (or a multi-line selection) into one wrapping line. Heading lines are never included. |
| Fill / reflow paragraph | **Ported.** `Ctrl+Shift+J` hard-wraps that paragraph where the current view wraps (editor width), not a fixed column. Same heading rules as join. |
| Spell checking (jinx) | Code Spell Checker + your custom dictionary. LTeX/Grammarly stay off `.tex` (they mark whole wrapped paragraphs) |
| Markdown preview via pandoc | Built-in `Cmd+Shift+V` preview; `Shift+Option+Cmd+T` opens the file in Typora |
| R editing (ESS) | R extension + R Debugger installed |

## Still open (in rough priority order)

1. **`ltx` as a VS Code task.** Workshop’s recipe toast is generic; `ltx`
   already does xr partners, a warning summary, and aux recovery. A task
   (e.g. `Cmd+Shift+B`) would run it without leaving the editor. For
   `\externaldocument` pairs, use `ltx` in the terminal until this exists.

2. **Window size/placement on launch.** Emacs opens at a comfortable size,
   top-right, shrinking on the laptop screen. VS Code:
   `window.newWindowDimensions` and `window.restoreWindows` get most of
   the way there.

## How we'll work

Change one thing at a time in VS Code on this Mac, test it, run
`./capture.sh`, commit, push. Ask the agent to do any item above and it will
implement, test, and commit it.
