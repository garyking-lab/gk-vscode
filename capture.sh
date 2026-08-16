#!/bin/bash
# capture.sh — snapshot this Mac's live VS Code configuration back into the repo.
#
# Run this after changing settings, keybindings, snippets, or extensions in
# VS Code, then review with `git diff`, commit, and push. On your other Macs,
# `git pull && ./install.sh` applies the update.
#
# This does not copy the gk-outline extension source or skim/Go to Source.applescript
# (those live only in the repo; edit them here, not under ~/.vscode).

set -euo pipefail

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CODE_USER="$HOME/Library/Application Support/Code/User"

if ! command -v code >/dev/null 2>&1; then
  if [ -x "/Applications/Visual Studio Code.app/Contents/Resources/app/bin/code" ]; then
    export PATH="/Applications/Visual Studio Code.app/Contents/Resources/app/bin:$PATH"
  else
    echo "ERROR: 'code' CLI not found." >&2
    exit 1
  fi
fi

echo "==> Capturing settings, keybindings, and snippets"
cp "$CODE_USER/settings.json"    "$REPO_DIR/vscode/settings.json"
cp "$CODE_USER/keybindings.json" "$REPO_DIR/vscode/keybindings.json"
[ -f "$CODE_USER/tasks.json" ] && cp "$CODE_USER/tasks.json" "$REPO_DIR/vscode/tasks.json"
mkdir -p "$REPO_DIR/vscode/snippets"
cp "$CODE_USER"/snippets/*        "$REPO_DIR/vscode/snippets/" 2>/dev/null || true

echo "==> Capturing extension list"
code --list-extensions > "$REPO_DIR/vscode/extensions.txt"

echo "==> Capturing cSpell custom dictionary"
if [ -f "$HOME/.cspell/custom-dictionary-user.txt" ]; then
  cp "$HOME/.cspell/custom-dictionary-user.txt" "$REPO_DIR/cspell/"
fi

echo
echo "Done. Review and commit:"
echo "  cd $REPO_DIR && git diff"
echo "  git add -A && git commit -m 'Update VS Code config' && git push"
