#!/bin/bash
# Double-click to open the editing room in the browser. Closing this window stops the room.
export PATH="/usr/local/bin:/opt/homebrew/bin:$PATH"
cd "$(dirname "$0")/.." || exit 1
PORT=4477
lsof -ti tcp:$PORT -sTCP:LISTEN | xargs kill -9 2>/dev/null   # an earlier copy of the room (the listener only, never the browser)
(sleep 1; open "http://127.0.0.1:$PORT") &
echo "חדר העריכה פתוח בדפדפן. כדי לסגור אותו, סגרו את החלון הזה."
exec node editing-room/server.mjs
