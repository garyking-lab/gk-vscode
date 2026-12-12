# gk-vscode

VS Code, set up for writing LaTeX (plus markdown and R) the way Gary’s
Emacs works. Repository: `https://github.com/garyking-lab/gk-vscode.git` (public, MIT licence).
The machine itself (Skim, MacTeX, fonts, Cursor) is
[gk-mac-setup](https://github.com/thegaryking/gk-mac-setup); this repo
is only the editor.

**Lost?** `Cmd+Shift+P` opens the Command Palette — type what you want to
do. `Esc` closes any popup. Everything below is grouped by what you are
trying to do; open a fold for the keys and details. 

## 1 · Start here

<details>
<summary><strong>The idea</strong> — open a folder, edit, save; the PDF appears next to the <code>.tex</code></summary>
<p>You open a folder (<code>File → Open Folder…</code>), edit, and save.</p>
<ul>
<li><strong><code>Cmd+S</code></strong> saves. In a <code>.tex</code> file it also <strong>builds</strong> the PDF.</li>
<li>The PDF sits <strong>next to</strong> the <code>.tex</code>. Aux/log files go in <code>build/</code>.</li>
<li><strong>Skim</strong> shows the PDF. <strong><code>Option+Cmd+J</code></strong> jumps source ↔ PDF.</li>
<li><strong><code>Option+Cmd+1</code></strong> is the outline (headings on, bodies hidden).</li>
</ul>
<p>Emacs, the terminal (<code>ltx</code>), and VS Code share that PDF/<code>build/</code> layout, so any of them can update the same Skim window.</p>
</details>

<details>
<summary><strong>The window</strong> — activity bar, sidebar, editor, status bar</summary>
<pre><code>Activity bar │  Sidebar (files, search, git)  │  Editor  │
             │                                │          │
             └────────────────────────────────┴──────────┘
             Status bar (errors, words, line, LaTeX, …)</code></pre>
<p><code>Cmd+B</code> shows or hides the sidebar. Far-left icons: files, search, git, extensions, LaTeX Workshop, R. <code>Cmd+=</code> / <code>Cmd+-</code> zoom the whole window; <code>Cmd+,</code> opens Settings; <code>Cmd+K Cmd+S</code> lists every shortcut. The window follows the Mac: Light in daylight, Dark in the evening (<code>appearance light</code> / <code>dark</code> / <code>auto</code>, or System Settings → Appearance). To pick different colors, change <code>preferredLightColorTheme</code> and <code>preferredDarkColorTheme</code> in Settings.</p>
<details>
<summary>Status bar (bottom strip)</summary>
<table>
<thead><tr><th>Item</th><th>What it is</th></tr></thead>
<tbody><tr><td><code>0</code> / warnings / info</td><td>Problems. Click or <code>Cmd+Shift+M</code>. Many LaTeX warnings are noise.</td></tr>
<tr><td>Word count</td><td>Whole file in markdown (status bar, left). Highlight any text: <strong>N words</strong> appears on the left of the status bar (source, so <code>\cite{...}</code> counts).</td></tr>
<tr><td><code>Ln …, Col …</code></td><td>Cursor. Click or <code>Ctrl+G</code>. A large column means a long wrapped line.</td></tr>
<tr><td><code>UTF-8</code> / <code>LF</code></td><td>Leave these on a Mac.</td></tr>
<tr><td><code>LaTeX</code></td><td>Language mode. Must say LaTeX for <code>.tex</code> or the LaTeX keys do not apply.</td></tr>
<tr><td>Bell</td><td>Notifications (build toasts, updates).</td></tr></tbody>
</table>
</details>
</details>

<details>
<summary><strong>Ten keys for most days</strong> — open, save, find, sidebar, Skim jump, outline, join</summary>
<table>
<thead><tr><th>Key</th><th>What it does</th></tr></thead>
<tbody><tr><td><code>Cmd+P</code></td><td>Open a file by typing part of its name</td></tr>
<tr><td><code>Cmd+Shift+P</code></td><td>Command Palette — run any command by name</td></tr>
<tr><td><code>Cmd+S</code></td><td>Save (and build the PDF in <code>.tex</code>)</td></tr>
<tr><td><code>Cmd+F</code></td><td>Find in this file</td></tr>
<tr><td><code>Cmd+Z</code></td><td>Undo</td></tr>
<tr><td><code>Cmd+B</code></td><td>Show/hide the sidebar</td></tr>
<tr><td><code>Cmd+W</code></td><td>Close the file (twice if that would close the window)</td></tr>
<tr><td><code>Option+Cmd+J</code></td><td>Jump between this line and the PDF in Skim (both directions)</td></tr>
<tr><td><code>Option+Cmd+1</code></td><td>Outline: every heading visible, all bodies hidden</td></tr>
<tr><td><code>Ctrl+J</code></td><td>Join this paragraph into one wrapping line</td></tr></tbody>
</table>
</details>

<details>
<summary><strong>Claude</strong> — orange spark · <code>Cmd+Shift+Esc</code> new tab · not GitHub Copilot</summary>
<p>This setup uses the <strong>Claude Code</strong> extension (<code>anthropic.claude-code</code>), not GitHub Copilot. Copilot is built into VS Code and cannot be uninstalled; this repo hides it (<code>chat.disableAIFeatures</code>) so the sparkles, Chat menu, and “sign in to GitHub Copilot” prompts go away. Reload the window after install if they are still there.</p>
<p>First time: click the orange spark in the <strong>top-right of the editor</strong> (a file must be open), or <code>Cmd+Shift+P</code> and run <code>Claude Code: Open</code>. Sign in with your Anthropic account when asked. After that:</p>
<table>
<thead><tr><th>Key or click</th><th>What it does</th></tr></thead>
<tbody>
<tr><td>Orange spark, top-right of the editor</td><td>Open Claude (the usual way)</td></tr>
<tr><td><code>Cmd+Shift+Esc</code></td><td>Open Claude in a new editor tab (often to the side of the file)</td></tr>
<tr><td>Spark in the left activity bar</td><td>List past conversations; click one to open it</td></tr>
<tr><td><code>Option+K</code></td><td>Attach the current file or selection (<code>@</code>-mention)</td></tr>
<tr><td><code>Cmd+Esc</code></td><td>Jump between the file and Claude’s input — <em>only after</em> you free the key (below)</td></tr>
<tr><td><code>Ctrl+Option+F</code></td><td>Focus view on or off. On (this repo's setting, <code>claudeCode.focusView</code>), each command Claude runs and its output fold into one row you can expand, as in the Claude desktop app</td></tr>
</tbody>
</table>
<p>Type a request and press <code>Enter</code>. Ask it to edit the open <code>.tex</code>, explain a compile error, or draft a paragraph. It can change files; read the diff it proposes and accept or reject.</p>
<p><code>Cmd+Esc</code> doing nothing is not a broken install. Current macOS binds that combo to <strong>Game Overlay</strong> (under Keyboard Shortcuts → Mission Control, not Game Controllers) and swallows the key before VS Code sees it. On this Mac that shortcut is turned off so Claude can use <code>Cmd+Esc</code>: it focuses Claude’s input, and <code>Cmd+Esc</code> again returns to the file. You do not need that key; the orange spark and <code>Cmd+Shift+Esc</code> are enough.</p>
<p>If Claude is missing, run <code>./install.sh</code> (it installs <code>anthropic.claude-code</code>) and reload VS Code.</p>
</details>

## 2 · Everyday editing (any file)

<details>
<summary><strong>Files, panes, terminal, git</strong> — <code>Cmd+P</code> <code>S</code> <code>W</code> <code>B</code> <code>\</code> · <code>Ctrl+X I</code> · <code>Ctrl+`</code> · <code>Ctrl+Shift+G</code></summary>
<table>
<thead><tr><th>Key</th><th>What it does</th></tr></thead>
<tbody><tr><td><code>Cmd+P</code></td><td>Open a file by typing part of its name</td></tr>
<tr><td><code>Ctrl+X</code> then <code>I</code></td><td>Insert another file’s text at the cursor (does not open it)</td></tr>
<tr><td><code>Cmd+Shift+P</code></td><td>Command Palette — run any command by name</td></tr>
<tr><td><code>Cmd+S</code></td><td>Save (in <code>.tex</code>: also builds the PDF)</td></tr>
<tr><td><code>Cmd+W</code></td><td>Close the file (twice if that would close the window)</td></tr>
<tr><td><code>Ctrl+Tab</code></td><td>Switch between open files</td></tr>
<tr><td><code>Cmd+B</code></td><td>Show/hide the sidebar</td></tr>
<tr><td><code>Cmd+Shift+E</code></td><td>Sidebar: files (Explorer)</td></tr>
<tr><td><code>Cmd+\</code></td><td>Split the editor</td></tr>
<tr><td><code>Cmd+1</code> / <code>Cmd+2</code></td><td>Move to the left / right split</td></tr>
<tr><td><code>Ctrl+`</code></td><td>Show/hide the terminal</td></tr>
<tr><td><code>Ctrl+Shift+G</code></td><td>Git (source control)</td></tr>
<tr><td><code>Cmd+Q</code></td><td>Quit — only if pressed twice within 1.5s</td></tr></tbody>
</table>
</details>

<details>
<summary><strong>Move around</strong> — file · line · word · sentence · heading</summary>
<p>Word wrap is on, so a “line” here is the <strong>wrapped</strong> line you see, not the whole physical line (that can be a whole paragraph). Hold <code>Shift</code> with any of these to select.</p>
<table>
<thead><tr><th>Key</th><th>What it does</th></tr></thead>
<tbody>
<tr><td><code>Cmd+Up</code> / <code>Cmd+Down</code></td><td>Start / end of the file</td></tr>
<tr><td><code>Cmd+Left</code> / <code>Cmd+Right</code></td><td>Start / end of this wrapped line</td></tr>
<tr><td><code>Ctrl+A</code> / <code>Ctrl+E</code></td><td>Same as <code>Cmd+Left</code> / <code>Cmd+Right</code> (Emacs)</td></tr>
<tr><td><code>Option+Left</code> / <code>Option+Right</code></td><td>Previous / next word</td></tr>
<tr><td><code>Ctrl+,</code> / <code>Ctrl+.</code></td><td>Previous / next sentence (Emacs <code>M-a</code> / <code>M-e</code>)</td></tr>
<tr><td><code>Ctrl+G</code></td><td>Go to a line number</td></tr>
<tr><td><code>Cmd+Shift+O</code></td><td>Jump to a heading or symbol in this file</td></tr>
<tr><td>Page Up / Page Down</td><td>One screen (on a MacBook: <code>Fn+Up</code> / <code>Fn+Down</code>)</td></tr>
<tr><td><code>Ctrl+Up</code> / <code>Ctrl+Down</code></td><td>Scroll without moving the cursor</td></tr>
</tbody>
</table>
<p>File, line, and word are stock VS Code. Sentence is this repo. (Not <code>Ctrl+Option+E</code>: Magnet uses that to resize the window. Option+A / Option+E type å and é.) Click the status bar <code>Ln …, Col …</code> for the same go-to-line box as <code>Ctrl+G</code>.</p>
</details>

<details>
<summary><strong>Find and replace</strong> — <code>Cmd+F</code> · <code>Option+Cmd+F</code> replace · <code>Cmd+Shift+F</code> folder</summary>
<table>
<thead><tr><th>Key</th><th>What it does</th></tr></thead>
<tbody><tr><td><code>Cmd+F</code></td><td>Find in this file (<code>Enter</code> / <code>Shift+Enter</code> next / previous)</td></tr>
<tr><td><code>Option+Cmd+F</code></td><td>Find and replace in this file</td></tr>
<tr><td><code>Cmd+Shift+F</code></td><td>Search the whole folder (<code>build/</code> is excluded)</td></tr>
<tr><td><code>Cmd+D</code></td><td>Select the next occurrence of this word (repeat to add more cursors)</td></tr></tbody>
</table>
</details>

<details>
<summary><strong>Editing text</strong> — undo, comment, lines, insert file, rename, delete, scroll, suggestions</summary>
<table>
<thead><tr><th>Key</th><th>What it does</th></tr></thead>
<tbody><tr><td><code>Cmd+Z</code> / <code>Cmd+Shift+Z</code></td><td>Undo / redo</td></tr>
<tr><td><code>Cmd+/</code></td><td>Comment/uncomment (<code>%</code> in <code>.tex</code>)</td></tr>
<tr><td><code>Cmd+X</code></td><td>Cut the line (if nothing is selected)</td></tr>
<tr><td><code>Option+Up/Down</code></td><td>Move the current line</td></tr>
<tr><td><code>Option+Shift+Up/Down</code></td><td>Duplicate the current line</td></tr>
<tr><td><code>F2</code></td><td>Rename this symbol everywhere</td></tr>
<tr><td><code>Ctrl+X</code> then <code>I</code></td><td>Insert another file’s text at the cursor (Emacs <code>C-x i</code>)</td></tr>
<tr><td><code>Cmd+Delete</code></td><td>Delete to the start of the <strong>wrapped</strong> line (not the whole physical line)</td></tr>
<tr><td><code>Ctrl+Up</code> / <code>Ctrl+Down</code></td><td>Scroll without moving the cursor</td></tr>
<tr><td><code>Option+Cmd+Q</code></td><td>Toggle the dropdown suggestion popup (off by default)</td></tr>
<tr><td><code>Option+Cmd+H</code></td><td>Toggle highlight of other occurrences of the word</td></tr></tbody>
</table>
<p>Word wrap is on for every language. Dropdown suggestions stay off until you press <code>Option+Cmd+Q</code>. Built-in Copilot / Chat is hidden (see Claude above).</p>
</details>

<details>
<details>
<summary><strong>Sticky scroll</strong> — heading chain pinned at the top; blanks under heavy folding</summary>
<p>Sticky scroll pins the section chain (outline model; floats excluded so <code>\begin{figure}</code> never pins). Known VS Code bug, diagnosed 2026-08: <strong>large collapsed folds above the viewport make sticky scroll silently render nothing</strong> — in a folded Overview (<kbd>Option+Cmd+1</kbd>) it disappears; unfold (<kbd>Option+Cmd+0</kbd>) and it returns. Not a symbol problem: to check the provider side, run “GK Outline: Debug document symbols”, which reports what sticky/breadcrumbs receive and whether any symbol spans the viewport top.</p>
</details>

<details>
<summary><strong>Pretty headings</strong> — LaTeX scaffolding hidden on heading lines</summary>
<p>Heading lines render as a level glyph (<code>§</code> section, <code>§§</code> subsection, <code>§§§</code> subsubsection, <code>¶</code> paragraph, <code>▸</code> Beamer frame), the bold colored title, and the label dimmed in italics — <code>\section{…}\label{…}</code> syntax shrinks to near-invisible. Put the cursor on a heading line and it shows the raw LaTeX for editing; move off and it re-renders. Toggle with <kbd>Cmd+Shift+P</kbd> → “GK Outline: Toggle pretty headings”. The hidden text is still real: search, selection, and copy see the actual source. Font size cannot vary (a VS Code decoration limit), so hierarchy shows as glyph + weight + color.</p>
</details>

<details>
<summary><strong>Format</strong> — <code>Cmd+K Cmd+F</code> selection · <code>Cmd+K Shift+Cmd+F</code> frame · <code>Cmd+K Option+Cmd+F</code> line · <code>Option+Shift+F</code> file</summary>
<table>
<thead><tr><th>Key</th><th>What it does</th></tr></thead>
<tbody><tr><td><code>Cmd+K Cmd+F</code></td><td>Re-indent the selection with <code>latexindent</code>, relative to itself (select a whole Beamer frame or section first; one line selected alone lands at column 0)</td></tr>
<tr><td><code>Cmd+K Shift+Cmd+F</code></td><td>Re-indent the whole Beamer frame around the cursor, no selection needed (outside Beamer: the enclosing top-level environment)</td></tr>
<tr><td><code>Cmd+K Option+Cmd+F</code></td><td>Re-indent only this line (or the selected lines) to where <code>latexindent</code> would put it within its frame; every other line stays as it is</td></tr>
<tr><td><code>Option+Shift+F</code></td><td>Re-indent the whole file</td></tr></tbody>
</table>
<p>Structure only: <code>latexindent</code> indents nested <code>frame</code> / <code>block</code> / <code>itemize</code> / <code>columns</code> environments and leaves your line breaks and wording alone (its line-rewrapping <code>-m</code> mode stays off — reflow prose with <code>Ctrl+Shift+J</code> instead). The selection and file keys run LaTeX Workshop's formatter, enabled by <code>latex-workshop.formatting.latex: "latexindent"</code> in <code>vscode/settings.json</code>; that formatter hands <code>latexindent</code> only the selected text, which is why a lone line comes back flush left. The frame and line keys (<code>gkOutline.indentFrame</code>, <code>gkOutline.indentLines</code>) run <code>latexindent</code> on the surrounding frame themselves and keep only the lines asked for, changing leading whitespace alone so the cursor stays put. The <code>latexindent</code> binary comes from gk-mac-setup's Brewfile.</p>
</details>

<details>
<summary><strong>Paragraphs</strong> — <code>Ctrl+J</code> join · <code>Ctrl+Shift+J</code> reflow</summary>
<table>
<thead><tr><th>Key</th><th>What it does</th></tr></thead>
<tbody><tr><td><code>Ctrl+J</code></td><td>Join this paragraph into one wrapping line</td></tr>
<tr><td><code>Ctrl+Shift+J</code></td><td>Reflow: hard-wrap that paragraph where it wraps on screen</td></tr></tbody>
</table>
<p>Both use the blank-line paragraph under the cursor, or a multi-line selection. In <code>.tex</code>, headings, <code>\begin</code> / <code>\end</code>, display math (<code>\[</code> <code>\]</code> <code>$$</code>), and comments are boundaries; equation / align / verbatim / tabular bodies are left alone; <code>\item</code> starts a new paragraph. In markdown, the same idea: ATX / setext headings, <code>---</code> rules, fenced code, tables, HTML, and link definitions are boundaries; list items stay separate; fences, front matter, and <code>$$</code> display math are not joined. Inline <code>$...$</code> joins with the surrounding sentence. In other languages, only blank lines are boundaries.</p>
</details>

## 3 · LaTeX

<details>
<summary><strong>Build</strong> — <code>Cmd+S</code> daily · <code>Option+Cmd+B</code> now · <code>R</code> recipe · <code>C</code> clean</summary>
<p>A <code>.tex</code> file must show <strong>LaTeX</strong> on the status bar. Default recipe is <strong>latexmk</strong>, which runs <code>ltx --noskim</code>: same engine detection, aux-in-<code>build/</code>, and “only as many passes as needed” as the terminal <code>ltx</code>, without raising Skim. <code>% !TEX program = xelatex</code> is still used by <code>ltx</code> to pick the engine; it is <em>not</em> used as a one-shot <code>xelatex</code> on save (that left Beamer page counters as <code>4&nbsp;/&nbsp;1</code>). This works for a single <code>.tex</code> opened on its own (no folder), including files on Google Drive. After a successful build, if Skim is not already showing the PDF it is opened there (<code>skim-ensure</code>); when Skim has it, nothing is raised — Skim just auto-reloads.</p>
<p><code>Cmd+S</code> shows each saved file's result, chosen by what the file is for. First, a file that a build uses runs that build: the nearest justfile (the list of named commands read by the <code>just</code> tool) at or above the file, within its git repository, must have a <code>build</code> recipe and must name the file's path in a command, not only in a comment or an <code>echo</code> message. The rapidPeer donor report in king-ai-human-reviews is built this way: saving its <code>report.md</code>, its Pandoc template <code>template.tex</code> (which LaTeX Workshop could not build on its own), its SVG diagram, or its JSON data runs <code>just build</code>; the status bar shows the build running, then built or failed (click it for the build's output, the Output panel's <strong>Build on save</strong>); a failure also shows the build's own error, and a success shows the PDF the build names in Skim, the same way a LaTeX build's PDF is shown. Second, any other <code>.tex</code> file builds through LaTeX Workshop as before. Third, any other Markdown file, which is read as it is, is shown in Typora: opened and brought forward when no Typora window shows it, and otherwise left to Typora, which reloads it without coming forward. Finally, every other file is only saved. The rules are in <code>extensions/gk.gk-outline/justbuild.js</code> and <code>typora.js</code>; the first Markdown save asks once for permission for VS Code to control Typora.</p>
<table>
<thead><tr><th>Key</th><th>What it does</th></tr></thead>
<tbody><tr><td><code>Cmd+S</code></td><td>Save and build (<code>ltx --noskim</code>)</td></tr>
<tr><td><code>Option+Cmd+B</code></td><td>Build now (saves every dirty file, then the same)</td></tr>
<tr><td><code>Option+Cmd+R</code></td><td>Pick a different recipe (pdflatex once, xelatex, …)</td></tr>
<tr><td><code>Option+Cmd+C</code></td><td>Clean aux files</td></tr></tbody>
</table>
<p>The default is named <code>latexmk</code>, not the first item in the picker (that is still <code>pdflatex</code>). One-shot <code>pdflatex</code> / <code>xelatex</code> from the picker run that engine only — not <code>ltx</code> — and still put aux in <code>build/</code> and copy the PDF next to the <code>.tex</code>. (In a non-<code>.tex</code> file, <code>Option+Cmd+B</code> is VS Code’s own key: it toggles the secondary sidebar.)</p>
<p>Use <strong><code>ltx</code></strong> in the terminal when you want Skim brought forward, or the warning summary in the terminal. On save, skip the terminal: <code>Cmd+S</code> already runs the same compile.</p>
<p>Shared refs: <a href="https://github.com/iqss-research/gkbibtex">gkbibtex</a> — not configured here.</p>
<p><strong>Warnings.</strong> Undefined cite/ref keys underline the key only (not the whole wrapped paragraph). Bad-box warnings are hidden. The rest show in Problems (<code>Cmd+Shift+M</code>).</p>
</details>

<details>
<summary><strong>PDF and Skim</strong> — <code>Option+Cmd+V</code> open · <code>Option+Cmd+J</code> jump · Shift-Cmd-click back</summary>
<table>
<thead><tr><th>Key</th><th>What it does</th></tr></thead>
<tbody><tr><td><code>Option+Cmd+V</code></td><td>Open the PDF in Skim (first page, not this line)</td></tr>
<tr><td><code>Option+Cmd+J</code></td><td>Jump to this line in Skim, or from Skim back here</td></tr>
<tr><td>Shift-Cmd-click in Skim</td><td>Same jump back to this line</td></tr></tbody>
</table>
<p><code>Option+Cmd+J</code> in the <code>.tex</code> shows the matching spot in the <strong>project</strong> PDF (the root file’s PDF, even if you are in an <code>\input</code> / <code>\include</code> file) and brings Skim to the front. In Skim, the same chord or Shift-Cmd-click jumps to that source line in VS Code.</p>
<p><code>install.sh</code> points Skim at the <code>code</code> CLI and binds the Skim shortcut. <strong>Quit and reopen Skim</strong> after install or click-back may still go to Emacs. Skim stores only one inverse-search target.</p>
</details>

<details>
<summary><strong>Outline</strong> — <code>Option+Cmd+1</code> <code>2</code> <code>3</code> · <code>A</code> all · <code>T</code> toggle · <code>0</code>/<code>O</code> solo</summary>
<p>Each heading folds only its own body, so child headings stay visible (Emacs outline-mode, not LaTeX Workshop’s hierarchical folds).</p>
<table>
<thead><tr><th>Key</th><th>What it does</th></tr></thead>
<tbody><tr><td><code>Option+Cmd+1</code></td><td>Every heading visible; all bodies hidden</td></tr>
<tr><td><code>Option+Cmd+2</code></td><td>Also open section intros (before the first subsection)</td></tr>
<tr><td><code>Option+Cmd+3</code></td><td>Also open subsection intros</td></tr>
<tr><td><code>Option+Cmd+A</code></td><td>Open everything</td></tr>
<tr><td><code>Option+Cmd+T</code></td><td>Toggle the body under the cursor (opening also opens folds nested inside it, e.g. the abstract)</td></tr>
<tr><td><code>Option+Cmd+0</code> or <code>O</code></td><td>Solo: only the heading that contains the cursor stays open</td></tr>
<tr><td><code>Option+Cmd+[</code> / <code>]</code></td><td>Promote / demote the heading under the cursor (<code>\subsection</code> ↔ <code>\section</code>)</td></tr></tbody>
</table>
<p>Daily: <code>1</code> for the skeleton, move to a heading, <code>T</code> to open it — or <code>0</code> to solo wherever you are.</p>
<p><code>1</code>/<code>2</code>/<code>3</code> also fold the preamble and the <code>\begin{document}</code> block. On a book, <code>2</code> leaves <code>\part</code> / <code>\chapter</code> intros open as well (anything shallower than <code>\subsection</code>). Headings are <code>\part</code> through <code>\subparagraph</code>, plus <code>\begin{frame}</code> in Beamer talks (put <code>\frametitle</code> on the same line so <code>1</code> lists slide titles).</p>
<p>In markdown and code, the same keys use VS Code’s native fold levels (those <strong>are</strong> hierarchical: folding a level hides what is under it).</p>
<p>Headings are colored like Emacs <code>font-latex</code>: <code>\part</code> / <code>\chapter</code> / <code>\section</code> larger bold blue; <code>\subsection</code> smaller lighter blue; <code>\subsubsection</code> that blue at body size; <code>\paragraph</code> / <code>\subparagraph</code> italic purple. <code>\footnote{...}</code> gets a light wash so the note reads as a unit. Sticky scroll pins up to 3 enclosing heading lines at the top of the editor. Tune <code>ensureDecos()</code> in <code>extensions/gk.gk-outline/extension.js</code> and re-run <code>install.sh</code>.</p>
</details>

<details>
<summary><strong>Quotes and text style</strong> — <code>Option+'</code> · <code>Cmd+L</code> then <code>Cmd+B</code> / <code>I</code> / <code>E</code></summary>
<table>
<thead><tr><th>Key</th><th>What it does</th></tr></thead>
<tbody><tr><td><code>Option+'</code></td><td>Insert LaTeX quotation marks (double backtick … two apostrophes)</td></tr>
<tr><td><code>Cmd+L</code> then <code>Cmd+B</code> / <code>Cmd+I</code> / <code>Cmd+E</code></td><td>Wrap the selection in <code>\textbf</code> / <code>\textit</code> / <code>\emph</code></td></tr>
<tr><td><code>Option+Cmd+M</code></td><td>Preview the math under the cursor</td></tr></tbody>
</table>
<p>The snippet prefix <code>q</code> inserts the same marks in <code>.tex</code>.</p>
</details>

## 4 · Markdown, R, spelling

<details>
<summary><strong>Markdown</strong> — <code>Cmd+Shift+V</code> preview · <code>Option+Cmd+V</code> Typora</summary>
<table>
<thead><tr><th>Key</th><th>What it does</th></tr></thead>
<tbody><tr><td><code>Cmd+Shift+V</code></td><td>Built-in markdown preview (read-only, not pandoc)</td></tr>
<tr><td><code>Option+Cmd+V</code></td><td>Open this markdown or plain-text file in Typora (save first) — the same key that opens the PDF from a <code>.tex</code></td></tr></tbody>
</table>
<p>Typora is installed by gk-mac-setup. In markdown, <code>Option+Cmd+1/2/3</code>, <code>A</code>, <code>T</code>, <code>0</code> fold by heading level (see Outline).</p>
</details>

<details>
<summary><strong>R</strong> — R extension and debugger</summary>
<p>R files use the R extension and debugger (sidebar <strong>R</strong> icon).</p>
</details>

<details>
<summary><strong>Spelling and grammar</strong> — Code Spell Checker · LTeX+</summary>
<p>Code Spell Checker uses <code>~/.cspell/custom-dictionary-user.txt</code> on everything (<code>Cmd+.</code> on a flagged word adds it); that path is a link to <code>cspell/custom-dictionary-user.txt</code> in this repo, so a word added on one Mac reaches the others through gk-sync. LTeX+'s dictionary, disabled rules, and hidden false positives go to the user settings (<code>ltex.configurationTarget</code>), which are likewise a link into this repo, not into the paper's <code>.vscode/</code>. LTeX+ (LanguageTool grammar) runs on markdown, html, and plain text only — not on <code>.tex</code>. (Grammarly’s VS Code extension died with its SDK in January 2024 and is gone.)</p>
</details>

## 5 · This repo

<details>
<summary><strong>Install and capture</strong> — <code>install.sh</code> Mac ← repo · <code>capture.sh</code> repo ← Mac</summary>
<pre><code>cd ~/Documents/github/gk-vscode
git pull
./install.sh          # this Mac ← repo</code></pre>
<pre><code>./capture.sh          # repo ← this Mac’s live settings
git diff</code></pre>
<p><code>install.sh</code> backs up to <code>~/.gk-vscode-backups/</code>, then links VS Code's settings, keybindings, tasks, and snippets, and the cSpell dictionary, to this repo (links, not copies, since 2026-10-03: what VS Code writes to them is in the repo at once, and gk-sync commits it); installs <code>gk-outline</code>; points Skim at VS Code and binds <code>Option+Cmd+J</code> in Skim; installs <code>vscode/extensions.txt</code>; <strong>re-enables</strong> those extensions if they were disabled; patches LaTeX Workshop underlines. <strong>Quit VS Code before</strong> <code>./install.sh</code>, then reopen (and Skim if it was open).</p>
<p><code>capture.sh</code> now only refreshes <code>vscode/extensions.txt</code> on a Mac whose config is linked (and still copies settings on one that holds copies). It does <strong>not</strong> copy <code>gk-outline</code> or <code>skim/Go to Source.applescript</code>. Edit those in this repo; gk-sync pulls and installs on each Mac.</p>
</details>

<details>
<summary><strong>What is where</strong> — settings, keybindings, extension, Skim script, docs</summary>
<table>
<thead><tr><th>Path</th><th>What it is</th></tr></thead>
<tbody><tr><td><code>vscode/settings.json</code></td><td>Editor, LaTeX Workshop recipes, LTeX+, spell checker, theme</td></tr>
<tr><td><code>vscode/keybindings.json</code></td><td>The shortcuts this repo adds or changes</td></tr>
<tr><td><code>vscode/tasks.json</code></td><td>Open current file in Typora</td></tr>
<tr><td><code>vscode/snippets/</code></td><td><code>q</code> → LaTeX quotation marks in <code>.tex</code></td></tr>
<tr><td><code>vscode/extensions.txt</code></td><td>Extensions to install, including Claude Code — not GitHub Copilot</td></tr>
<tr><td><code>cspell/custom-dictionary-user.txt</code></td><td>Personal dictionary</td></tr>
<tr><td><code>extensions/gk.gk-outline/</code></td><td>Outline folding, heading/footnote style, join/reflow, sentence movement, insert file, selection word count, Cmd+Q / Cmd+W guards</td></tr>
<tr><td><code>skim/Go to Source.applescript</code></td><td>Skim → VS Code (Scripts menu)</td></tr>
<tr><td><code>install.sh</code> / <code>capture.sh</code></td><td>Repo → Mac / Mac → repo</td></tr>
<tr><td><code>scripts/patch-lw-diagnostics.py</code></td><td>Cite/ref underline = the key only</td></tr>
<tr><td><code>docs/EMACS_PORT.md</code></td><td>Emacs features still to port</td></tr></tbody>
</table>
</details>

<details>
<summary><strong>What this repo changes in stock VS Code</strong> — for when something behaves differently than the docs say</summary>
<p>Keys added or changed (all in <code>vscode/keybindings.json</code>): <code>Cmd+S</code> builds in <code>.tex</code>; <code>Cmd+Q</code> twice; <code>Cmd+W</code> closes the file (twice to close the window); <code>Cmd+Delete</code> to the wrapped-line start; <code>Ctrl+X</code> then <code>I</code> insert file; <code>Ctrl+J</code> / <code>Ctrl+Shift+J</code> paragraph join/reflow; <code>Ctrl+K</code> kill to end of the wrapped line (clipboard); <code>Cmd+C</code>/<code>X</code> with no selection do nothing (they would copy/cut a whole joined paragraph) and <code>Cmd+Shift+K</code> is unbound for the same reason; <code>Cmd+K Cmd+F</code> / <code>Option+Shift+F</code> format selection/file (latexindent), <code>Cmd+K Shift+Cmd+F</code> the frame around the cursor, <code>Cmd+K Option+Cmd+F</code> this line within its frame; <code>Ctrl+,</code> / <code>Ctrl+.</code> previous / next sentence; <code>Ctrl+Up/Down</code> scroll; <code>Option+Cmd+Q</code> / <code>H</code> toggles; <code>Option+Cmd+1 2 3 0 O A T</code> outline; <code>Option+Cmd+R</code> recipes; <code>Option+Cmd+V</code> Typora (markdown/text); <code>Option+'</code> quotes. <code>Option+Cmd+B</code>, <code>V</code>, <code>J</code>, <code>C</code>, <code>M</code>, <code>[</code>, <code>]</code> and the <code>Cmd+L</code> chords are LaTeX Workshop’s own. File / line / word movement is stock VS Code (<code>Cmd+Up</code> / <code>Down</code>, <code>Cmd+Left</code> / <code>Right</code>, <code>Option+Left</code> / <code>Right</code>). Word deletion is stock too: <code>Option+Delete</code> deletes the word behind the cursor, <code>Option+Fn+Delete</code> the word ahead, and <code>Shift+Option+Fn+Delete</code> deletes through to the end of the next word — the one to use when the cursor sits a space before it.</p>
<p>Settings (all in <code>vscode/settings.json</code>): word wrap on everywhere; quick suggestions, inline suggestions, and occurrence highlight off; built-in Copilot / Chat hidden (<code>chat.disableAIFeatures</code>); Claude Code prefers a new editor tab (<code>claudeCode.preferredLocation</code>); sticky scroll (max 3 lines); word-level diffs; <code>build/</code> excluded from search; the Source Control icon does not flash a progress spinner; untrusted files open without asking; theme follows the Mac (Visual Studio Light / Dark); in every theme the current search match is solid orange with black text and the other matches are outlined in yellow; zoom 2. LaTeX Workshop: latexmk default, <code>build/</code> aux dir, PDF beside the <code>.tex</code>, Skim as viewer, bad-box warnings hidden.</p>
<p>Porting from IQSS.emacs: <a href="docs/EMACS_PORT.md"><code>docs/EMACS_PORT.md</code></a>.</p>
</details>
