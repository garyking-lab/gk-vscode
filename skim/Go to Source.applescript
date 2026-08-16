-- Inverse SyncTeX: jump from the current PDF location to the matching
-- .tex line in VS Code. install.sh binds this to Option+Cmd+J in Skim
-- (same chord as VS Code → Skim).
tell application "Skim"
	if (count of documents) is 0 then return
	tell front document
		edit it from (get current point) at (get current page)
	end tell
end tell
