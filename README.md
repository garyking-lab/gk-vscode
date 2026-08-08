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
| `vscode/snippets/` | Snippets — currently `q` → LaTeX ``\`\`...''`` quotes in .tex files |
| `vscode/extensions.txt` | The full extension list, one ID per line |
| `cspell/custom-dictionary-user.txt` | Personal spell-check dictionary (covariate, ignorability, Kosuke, ...) |
| `install.sh` | Apply repo → this Mac |
| `capture.sh` | Snapshot this Mac → repo |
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

## Notable settings already configured

- **LaTeX**: 12 build recipes via LaTeX Workshop, including `latexmk`,
  `xelatex`, `pdflatex+biber`, and knitr (`.Rnw`) compilation. `.tex` files
  use bounded word wrap; bad-box warnings are hidden.
- **Writing**: Grammarly on `.tex`, `.txt`, and README files (American
  English, most style/bias nags turned off); Code Spell Checker with your
  personal dictionary.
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
