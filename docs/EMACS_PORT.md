# Porting IQSS.emacs features to VS Code

Working list. Changes land in `vscode/settings.json` / `keybindings.json`,
and sometimes in `extensions/gk.gk-outline/`, `install.sh`, or `skim/`.

## Already here

| Emacs feature | VS Code status |
|---|---|
| **outline-mode** | **Ported.** `gk-outline`; `Option+Cmd+1/2/3` (preamble stays folded), `T` toggle, `0`/`O` solo the heading that contains the cursor, `A` open all. Headings are `\part` through `\subparagraph`, plus `\begin{frame}` in Beamer. |
| AUCTeX / latexmk | **Ported.** Default recipe `latexmk` is `ltx --noskim` (engine from `% !TEX program` / fontspec, aux in `build/`). `Cmd+S` auto-builds; `Option+Cmd+B` saves all then builds. Magic `% !TEX program` is **not** a one-shot engine run. One-shot `pdflatex` / `xelatex` from the recipe picker still use `build/` and copy the PDF back. |
| Skim SyncTeX | **Ported.** `Option+Cmd+J` is Workshop SyncTeX (project PDF, works from `\input` files). In Skim, the same chord or Shift-Cmd-click. `install.sh` writes Skim’s editor and shortcut. Restart Skim after install. |
| Cmd+Q guard | **Ported.** Twice within 1.5s. |
| Cmd+W guard | **Ported.** Closes the file; twice within 1.5s to close the window if nothing is open. |
| Scroll without moving cursor | **Ported.** `Ctrl+Up` / `Ctrl+Down`. |
| Move: file / line / word | **Stock VS Code.** `Cmd+Up` / `Down` file; `Cmd+Left` / `Right` (or `Ctrl+A` / `E`) wrapped line; `Option+Left` / `Right` word. |
| Sentence (`M-a` / `M-e`) | **Ported.** `Ctrl+,` / `Ctrl+.` (Magnet already owns `Ctrl+Option+E`). Shift selects. |
| Word-level diffs | **Ported.** `diffEditor.diffAlgorithm` = `advanced`; wraps. |
| Word count in region (`M-=`) | **Ported.** Highlight text; the left side of the status bar shows *N words*. |
| Insert file (`C-x i`) | **Ported.** `Ctrl+X` then `I`. Picks a file and inserts its text at the cursor (replaces a highlight). |
| Unfill / fill | **Ported.** `Ctrl+J` join; `Ctrl+Shift+J` reflow to the current view. In `.tex`, headings, `\begin`/`\end`, display math, comments, and `\item` are boundaries; equation/align/verbatim/tabular bodies are not joined. In markdown, headings, rules, fences, tables, HTML, link defs, and list items are the matching boundaries. |
| Spell checking (jinx) | Code Spell Checker + dictionary. LTeX+ on markdown/html/text, off `.tex`. |
| Markdown preview | `Cmd+Shift+V` is VS Code’s preview (not pandoc). Typora: `Option+Cmd+V` (same key as “view PDF” in LaTeX). |
| R (ESS) | R extension + debugger. |

## Still open

1. **`ltx` as a VS Code task** (on demand, with Skim raise). On-save already
   runs `ltx --noskim`. Use the terminal `ltx` when you want Skim in front.

2. **Window size/placement on launch.**
