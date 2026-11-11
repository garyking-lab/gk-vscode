// Show a saved Markdown file in Typora, the way a LaTeX build shows its PDF
// in Skim (no VS Code API here, so tests can load this file with plain node).
//
// Typora reloads a file it already shows when the file changes on disk, and
// stays behind VS Code while doing so. So when a visible Typora window already
// has the file's name, nothing more is done; otherwise the file is opened in
// Typora, which brings Typora to the front so the first view is seen. Asking
// Typora to open a file it already shows would raise it over VS Code on every
// save, even with `open -g` (tested 2026-11-11, Typora 1.14). Typora's
// AppleScript gives window names, not paths, and keeps closed windows in its
// list with `visible` false, hence the test on visible names. The first use
// asks once for permission for VS Code to control Typora; if it is refused,
// every save opens the file in front.

const { execFile } = require('child_process');
const path = require('path');

const VISIBLE_NAMES = [
    'if application "Typora" is running then',
    '  tell application "Typora" to set ns to name of (every window whose visible is true)',
    '  set AppleScript\'s text item delimiters to linefeed',
    '  return ns as text',
    'end if',
    'return ""',
].join('\n');

// Names of Typora's visible windows (empty when Typora is not running or the
// question cannot be asked).
function typoraWindowNames() {
    return new Promise(resolve => {
        execFile('/usr/bin/osascript', ['-e', VISIBLE_NAMES], (err, stdout) => {
            resolve(err ? [] : stdout.split('\n').map(s => s.trim()).filter(Boolean));
        });
    });
}

// Show `file` in Typora; resolves to 'shown' (a visible Typora window already
// has it, and Typora reloads it by itself) or 'opened' (opened and brought
// forward).
async function showInTypora(file) {
    if ((await typoraWindowNames()).includes(path.basename(file))) {
        return 'shown';
    }
    await new Promise(resolve => execFile('/usr/bin/open', ['-a', 'Typora', file], () => resolve()));
    return 'opened';
}

module.exports = { showInTypora, typoraWindowNames };
