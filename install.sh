#!/bin/bash
# install.sh — apply this repo's VS Code configuration to this Mac.
#
# What it does:
#   1. Backs up your current VS Code user config (timestamped, in ~/.gk-vscode-backups)
#   2. Links settings.json, keybindings.json, tasks.json, and snippets from VS Code's
#      user folder to this repo (links, not copies: what VS Code writes there syncs)
#   3. Links the cSpell custom dictionary at ~/.cspell/ to this repo the same way
#   4. Installs the local gk-outline extension
#   5. Points Skim inverse search at VS Code and binds Option+Cmd+J
#      (Scripts → Go to Source; Shift-Cmd-click still works)
#   6. Installs every extension listed in vscode/extensions.txt
#   7. Re-enables those extensions if they were left disabled in VS Code
#      (install alone does not undo "Disable All Installed Extensions")
#
# Safe to re-run any time; it always backs up before overwriting.
# Quit VS Code before running so step 7 is not overwritten on exit.

set -euo pipefail

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CODE_USER="$HOME/Library/Application Support/Code/User"
BACKUP_DIR="$HOME/.gk-vscode-backups/$(date +%Y%m%d-%H%M%S)"

# Find the `code` CLI (installed with VS Code; enable via Cmd+Shift+P >
# "Shell Command: Install 'code' command in PATH" if missing).
if ! command -v code >/dev/null 2>&1; then
  if [ -x "/Applications/Visual Studio Code.app/Contents/Resources/app/bin/code" ]; then
    export PATH="/Applications/Visual Studio Code.app/Contents/Resources/app/bin:$PATH"
  else
    echo "ERROR: 'code' CLI not found. Install VS Code first (brew install --cask visual-studio-code)." >&2
    exit 1
  fi
fi

# --settings-only: copy settings, keybindings, tasks, and snippets, and stop.
# Safe while VS Code runs (it reloads these files from disk on change), so
# gk-sync applies a pulled settings change at once instead of waiting for the
# next quit (Gary, 2026-10-03: the minimap setting from his other Mac sat
# pulled but uninstalled for a day). The rest — the gk-outline extension,
# which VS Code marks obsolete if replaced underneath it — still waits.
SETTINGS_ONLY=0; [ "${1:-}" = "--settings-only" ] && SETTINGS_ONLY=1

echo "==> Backing up current config to $BACKUP_DIR"
mkdir -p "$BACKUP_DIR"
for f in settings.json keybindings.json tasks.json; do   # copies only; a link is the repo file
  [ -f "$CODE_USER/$f" ] && [ ! -L "$CODE_USER/$f" ] && cp "$CODE_USER/$f" "$BACKUP_DIR/"
done
[ -d "$CODE_USER/snippets" ] && [ ! -L "$CODE_USER/snippets" ] && cp -R "$CODE_USER/snippets" "$BACKUP_DIR/"

# Settings, keybindings, tasks, snippets, and the cSpell dictionary are LINKS
# into this repo, not copies (2026-10-03). VS Code writes to these paths when
# Gary flips a setting in its UI, accepts a word a spell checker flagged, or
# records a keybinding; as copies those edits lived on one Mac until the next
# install overwrote them (claudeCode.hideOnboarding was lost on every install
# since September, dictionary words the same way, and gk-sync now runs this
# installer after every pull). As links they land in the repo, gk-sync commits
# them to main, and the other Mac's VS Code sees them. VS Code writes these
# files in place, not by rename, so a save keeps the link.
link_live() { # link_live <repo path> <live path>: replace a copy with a link
  local src=$1 dst=$2
  [ -L "$dst" ] && [ "$(readlink "$dst")" = "$src" ] && return 0
  [ -e "$dst" ] && [ ! -L "$dst" ] && rm -rf "$dst"   # backed up or merged above
  ln -sfn "$src" "$dst"
  echo "    $dst → $src"
}
echo "==> Linking settings, keybindings, tasks, and snippets to the repo"
mkdir -p "$CODE_USER"
if [ -f "$CODE_USER/settings.json" ] && [ ! -L "$CODE_USER/settings.json" ] \
   && ! cmp -s "$CODE_USER/settings.json" "$REPO_DIR/vscode/settings.json"; then
  echo "    note: the settings.json copy differed from the repo (VS Code wrote to it); the copy is in $BACKUP_DIR"
fi
for f in settings.json keybindings.json tasks.json; do link_live "$REPO_DIR/vscode/$f" "$CODE_USER/$f"; done
if [ -d "$CODE_USER/snippets" ] && [ ! -L "$CODE_USER/snippets" ]; then
  for s in "$CODE_USER"/snippets/*; do   # snippets VS Code wrote into the copy come along
    [ -f "$s" ] && [ ! -e "$REPO_DIR/vscode/snippets/$(basename "$s")" ] && cp "$s" "$REPO_DIR/vscode/snippets/" && echo "    kept snippet: $(basename "$s")"
  done
fi
link_live "$REPO_DIR/vscode/snippets" "$CODE_USER/snippets"

echo "==> Linking the cSpell custom dictionary to the repo"
mkdir -p "$HOME/.cspell"
DICT="$HOME/.cspell/custom-dictionary-user.txt"; DICT_REPO="$REPO_DIR/cspell/custom-dictionary-user.txt"
if [ -f "$DICT" ] && [ ! -L "$DICT" ]; then
  { grep -v '^#' "$DICT" || true; } | grep -v '^[[:space:]]*$' | while IFS= read -r w; do   # words added on this Mac stay
    grep -qxF "$w" "$DICT_REPO" || { echo "$w" >> "$DICT_REPO"; echo "    kept dictionary word: $w"; }
  done
fi
link_live "$DICT_REPO" "$DICT"
if [ "$SETTINGS_ONLY" = 1 ]; then echo "settings only: done (VS Code reads the links live)"; exit 0; fi

echo "==> Installing skim-ensure (build opens Skim only when the PDF is not shown)"
mkdir -p "$HOME/bin"
install -m 0755 "$REPO_DIR/bin/skim-ensure" "$HOME/bin/skim-ensure"

# VS Code marks a locally-replaced extension folder "obsolete" and then skips
# it at startup (every gkOutline command dies with "not found"). Unmark it.
OBSOLETE="$HOME/.vscode/extensions/.obsolete"
if [ -f "$OBSOLETE" ]; then
  python3 -I - "$OBSOLETE" <<'PYOB'
import json, sys
p = sys.argv[1]
try:
    d = json.load(open(p))
except Exception:
    d = {}
if d.pop('gk.gk-outline-0.1.0', None) is not None:
    open(p, 'w').write(json.dumps(d))
    print("    removed gk-outline from .obsolete")
PYOB
fi

echo "==> Installing local gk-outline extension (Emacs outline-mode folding)"
rm -rf "$HOME/.vscode/extensions/gk.gk-outline-0.1.0"
mkdir -p "$HOME/.vscode/extensions"
cp -R "$REPO_DIR/extensions/gk.gk-outline" "$HOME/.vscode/extensions/gk.gk-outline-0.1.0"

# VS Code ignores extension folders that aren't listed in its manifest
# (~/.vscode/extensions/extensions.json), so register it there. If the
# manifest doesn't exist yet (fresh VS Code), the first launch scans the
# folder and picks it up on its own.
python3 -I - <<'PYEOF'
import json, os, time
p = os.path.expanduser('~/.vscode/extensions/extensions.json')
if os.path.exists(p):
    try:
        d = json.load(open(p))
    except Exception:
        d = []
    d = [e for e in d if e.get('identifier', {}).get('id') != 'gk.gk-outline']
    d.append({
        "identifier": {"id": "gk.gk-outline"},
        "version": "0.1.0",
        "location": {"$mid": 1,
                     "path": os.path.expanduser('~/.vscode/extensions/gk.gk-outline-0.1.0'),
                     "scheme": "file"},
        "relativeLocation": "gk.gk-outline-0.1.0",
        "metadata": {"installedTimestamp": int(time.time() * 1000),
                     "pinned": True, "source": "resource"}
    })
    json.dump(d, open(p, 'w'))
    print("    registered gk-outline in extensions.json")
else:
    print("    extensions.json not present yet; VS Code will pick up the folder on first launch")
PYEOF

echo "==> Pointing Skim inverse search at VS Code (Option+Cmd+J or Shift-Cmd-click)"
CODE_BIN="/Applications/Visual Studio Code.app/Contents/Resources/app/bin/code"
if [ ! -x "$CODE_BIN" ]; then
  CODE_BIN="$(command -v code 2>/dev/null || true)"
fi
if [ -x "$CODE_BIN" ] && [ -d /Applications/Skim.app ]; then
  defaults write net.sourceforge.skim-app.skim SKTeXEditorPreset -string "Custom"
  defaults write net.sourceforge.skim-app.skim SKTeXEditorCommand -string "$CODE_BIN"
  defaults write net.sourceforge.skim-app.skim SKTeXEditorArguments -string '-r -g %file:%line'
  SKIM_SCRIPTS="$HOME/Library/Application Support/Skim/Scripts"
  mkdir -p "$SKIM_SCRIPTS"
  osacompile -o "$SKIM_SCRIPTS/Go to Source.scpt" \
    "$REPO_DIR/skim/Go to Source.applescript"
  # Same chord as VS Code → Skim. Skim has no built-in Sync menu item;
  # this binds the Scripts-menu command we just installed.
  defaults write net.sourceforge.skim-app.skim NSUserKeyEquivalents \
    -dict-add "Go to Source" "@~j"
  echo "    Skim → $CODE_BIN  (restart Skim if it is already open)"
  echo "    Option+Cmd+J in Skim → Go to Source (VS Code)"
else
  echo "    skipped (need Skim.app and the VS Code 'code' CLI)"
fi

echo "==> Installing extensions"
while IFS= read -r ext; do
  [ -z "$ext" ] && continue
  if code --install-extension "$ext" --force >/dev/null 2>&1; then
    echo "    $ext"
  else
    echo "    FAILED: $ext (not on the Marketplace? check vscode/extensions.txt)"
  fi
done < "$REPO_DIR/vscode/extensions.txt"

# --install-extension does not re-enable an extension that is already
# installed-but-disabled (e.g. after "Disable All Installed Extensions").
# Clear those entries so ./install.sh restores a working setup. Leave
# GitHub Copilot disabled; this repo hides built-in Copilot/Chat instead.
# VS Code must be quit for this to stick; install.sh already tells you to reopen.
echo "==> Ensuring listed extensions are enabled"
python3 -I - "$REPO_DIR/vscode/extensions.txt" <<'PYEOF'
import json, sqlite3, sys
from pathlib import Path

wanted_path = Path(sys.argv[1])
wanted = {
    l.strip()
    for l in wanted_path.read_text().splitlines()
    if l.strip() and not l.strip().startswith("#")
}
wanted.add("gk.gk-outline")

db = Path.home() / "Library/Application Support/Code/User/globalStorage/state.vscdb"
if not db.exists():
    print("    (no state.vscdb yet; nothing to re-enable)")
    raise SystemExit(0)

con = sqlite3.connect(str(db))
cur = con.cursor()
row = cur.execute(
    "select value from ItemTable where key=?",
    ("extensionsIdentifiers/disabled",),
).fetchone()
if not row:
    print("    (no disabled list; ok)")
    con.close()
    raise SystemExit(0)

disabled = json.loads(row[0])
keep, revived = [], []
for d in disabled:
    eid = d.get("id", "")
    if eid in wanted:
        revived.append(eid)
    else:
        keep.append(d)
if revived:
    cur.execute(
        "insert or replace into ItemTable(key, value) values (?, ?)",
        ("extensionsIdentifiers/disabled", json.dumps(keep)),
    )
    con.commit()
    for eid in sorted(revived):
        print(f"    re-enabled {eid}")
else:
    print("    already enabled")
con.close()
PYEOF

# Extensions this repo used to install that are gone from the Marketplace.
# Remove them so every Mac ends up the same. Grammarly's editor SDK shut
# down in Jan 2024 (the extension cannot work); LTeX became LTeX+.
echo "==> Removing retired extensions"
# tomoki1207.pdf (in-editor PDF viewer): competes with LaTeX Workshop's
# preview and PDFs belong to Skim here anyway; it reappears via ad hoc
# installs, so retire it on every run.
for ext in valentjn.vscode-ltex znck.grammarly GitHub.copilot tomoki1207.pdf; do
  if code --list-extensions 2>/dev/null | grep -qx "$ext"; then
    code --uninstall-extension "$ext" >/dev/null 2>&1 && echo "    removed $ext"
  fi
done
# GitHub.copilot-chat is built into current VS Code and cannot be
# uninstalled. chat.disableAIFeatures (in settings.json) hides it.
# Keep GitHub.copilot uninstalled/disabled so Claude Code stays the AI.

echo "==> Narrowing LaTeX Workshop error underlines (cite/ref key, not whole paragraph)"
python3 "$REPO_DIR/scripts/patch-lw-diagnostics.py"

echo "==> Ref hover only inside \\ref{...} (prose words matching label names popped previews)"
python3 "$REPO_DIR/scripts/patch-lw-hover.py"

echo
echo "Done. Quit VS Code fully and reopen it so extensions and settings reload."
echo "Backup of previous config: $BACKUP_DIR"
