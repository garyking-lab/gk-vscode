# Porting IQSS.emacs features to VS Code

Working list. Changes land in `vscode/settings.json` / `keybindings.json`,
and sometimes in `extensions/gk.gk-outline/`, `install.sh`, or `skim/`.

## Already here

| Emacs feature | VS Code status |
|---|---|
| **outline-mode** | **Ported.** `gk-outline`; `Option+Cmd+1/2/3` (preamble stays folded), `T` toggle, `0`/`O` solo the heading that contains the cursor, `A` open all. Headings are `\part` through `\subparagraph`, plus `\begin{frame}` in Beamer. |
| AUCTeX / latexmk | **Ported.** Default recipe `latexmk` (`-auxdir=build -emulate-aux-dir`). `Cmd+S` auto-builds; `Option+Cmd+B` saves all then builds. One-shot `pdflatex` / `xelatex` also use `build/` and copy the PDF back — they are not `ltx`. |
| Skim SyncTeX | **Ported.** `Option+Cmd+J` is Workshop SyncTeX (project PDF, works from `\input` files). In Skim, the same chord or Shift-Cmd-click. `install.sh` writes Skim’s editor and shortcut. Restart Skim after install. |
| Cmd+Q guard | **Ported.** Twice within 1.5s. |
| Cmd+W guard | **Ported.** Closes the file; twice within 1.5s to close the window if nothing is open. |
| Scroll without moving cursor | **Ported.** `Ctrl+Up` / `Ctrl+Down`. |
| Word-level diffs | **Ported.** `diffEditor.diffAlgorithm` = `advanced`; wraps. |
| Unfill / fill | **Ported.** `Ctrl+J` join; `Ctrl+Shift+J` reflow to the current view. LaTeX heading lines are never included. |
| Spell checking (jinx) | Code Spell Checker + dictionary. LTeX+ on markdown/html/text, off `.tex`. |
| Markdown preview | `Cmd+Shift+V` is VS Code’s preview (not pandoc). Typora: `Option+Cmd+V` (same key as “view PDF” in LaTeX). |
| R (ESS) | R extension + debugger. |

## Still open

1. **`ltx` as a VS Code task** (on demand, not on save). Until then, run
   `ltx` in the terminal for `\externaldocument` pairs.

2. **Window size/placement on launch.**
