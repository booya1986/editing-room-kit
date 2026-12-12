#!/bin/bash
# Installs (or updates) the editing room studio on this Mac. No git needed.
#   curl -fsSL https://raw.githubusercontent.com/booya1986/editing-room-kit/main/install.sh | bash
# Installs to ~/Documents/editing-room (set EDITING_ROOM_DIR for another folder).
# Updating never touches your videos: raw/, projects/ and exports/ stay as they are.
set -e
REPO="booya1986/editing-room-kit"
DEST="${EDITING_ROOM_DIR:-$HOME/Documents/editing-room}"
tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT

echo "Downloading the editing room…"
curl -fsSL "https://codeload.github.com/$REPO/tar.gz/refs/heads/main" | tar -xz -C "$tmp"
src="$(ls -d "$tmp"/*/ | head -1)"

if [ -d "$DEST/editing-room" ]; then
  echo "Updating $DEST (your videos are not touched)"
  rm -rf "$DEST/editing-room" "$DEST/docs" "$DEST/.claude/skills/editing-room" "$DEST/.claude/skills/video-guide"
  mkdir -p "$DEST/.claude/skills"
  cp -R "$src/editing-room" "$src/docs" "$DEST/"
  cp -R "$src/.claude/skills/editing-room" "$src/.claude/skills/video-guide" "$DEST/.claude/skills/"
  cp "$src"/setup.sh "$src"/install.sh "$src"/README.md "$src"/CLAUDE.md "$DEST/"
  mkdir -p "$DEST/raw" "$DEST/projects" "$DEST/exports"
else
  echo "Installing to $DEST"
  mkdir -p "$DEST"
  cp -R "$src". "$DEST/"
  rm -f "$DEST/.gitignore" "$DEST/LICENSE"
fi
chmod +x "$DEST/setup.sh" "$DEST/install.sh" "$DEST"/editing-room/*.command 2>/dev/null || true
xattr -dr com.apple.quarantine "$DEST" 2>/dev/null || true

echo
bash "$DEST/setup.sh" --check || true
echo
echo "The studio is in $DEST"
echo "Next: open that folder in Claude Code and write  בוא נעשה סרטון חדש"
