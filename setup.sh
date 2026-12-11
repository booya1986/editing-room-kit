#!/bin/bash
# Checks what the studio needs on this Mac and installs what is missing.
#   bash setup.sh --check   only report, change nothing
#   bash setup.sh           install missing tools with Homebrew, the HyperFrames skills, and the transcription model (1.6 GB)
ORIG_PATH="$PATH"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
cd "$(dirname "$0")" || exit 1
CHECK=0; [ "$1" = "--check" ] && CHECK=1
NODE_MIN="22.19"   # HyperFrames, which builds the video, needs Node 22.19 or newer
MODEL="${WHISPER_MODEL:-$HOME/.cache/whisper-cpp/ggml-large-v3-turbo.bin}"
MODEL_URL="https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-large-v3-turbo.bin"
missing=0
ok()   { echo "  ok       $1"; }
miss() { echo "  MISSING  $1"; missing=$((missing + 1)); }

# True when the node on PATH is NODE_MIN or newer. Works with any old node, so it never crashes on one.
node_ok() {
  command -v node >/dev/null || return 1
  node -e 'const [a,b]=process.versions.node.split(".").map(Number),[x,y]=process.argv[1].split(".").map(Number);process.exit(a>x||(a===x&&b>=y)?0:1)' "$NODE_MIN" 2>/dev/null
}
# The directory a tool lives in, as the shell that runs Claude would see it (without the folders this script adds).
seen_by_claude() { ( PATH="$ORIG_PATH"; hash -r; command -v "$1" ) >/dev/null; }
# Same for Node, which must also be new enough as Claude sees it.
node_ok_for_claude() { ( PATH="$ORIG_PATH"; hash -r; node_ok ); }

report() {
  missing=0
  echo "The room and building the video (Node $NODE_MIN or newer):"
  if node_ok; then ok "Node $(node -v)"
  elif command -v node >/dev/null; then miss "Node $(node -v) is too old, $NODE_MIN or newer is needed   brew upgrade node"
  else miss "Node $NODE_MIN or newer       brew install node"; fi
  echo "Stills from the take and from each render:"
  if command -v ffmpeg >/dev/null && command -v ffprobe >/dev/null; then ok "ffmpeg and ffprobe"; else miss "ffmpeg                      brew install ffmpeg"; fi
  echo "Transcribing a take on this computer:"
  if command -v whisper-cli >/dev/null; then ok "whisper.cpp"; else miss "whisper.cpp                 brew install whisper-cpp"; fi
  if [ -f "$MODEL" ]; then ok "transcription model"; else miss "transcription model, 1.6 GB  $MODEL"; fi
  echo "Double-click launcher:"
  L="$(ls editing-room/*.command 2>/dev/null | head -1)"
  if [ -n "$L" ] && [ -x "$L" ] && ! xattr -p com.apple.quarantine "$L" >/dev/null 2>&1; then ok "ready"; else miss "blocked by macOS             bash setup.sh clears it"; fi
  echo "Building the video (HyperFrames skills for Claude Code):"
  if ls "$HOME/.claude/skills" .claude/skills "$HOME/.claude/plugins" 2>/dev/null | grep -qi hyperframes; then ok "HyperFrames skills"; else echo "  not found  HyperFrames skills        npx --yes hyperframes skills update   (only needed to build videos with Claude)"; fi
  if command -v brew >/dev/null; then
    seen_by_claude brew || echo "  note     Homebrew is installed but Claude does not see it yet. Quit Claude completely and open it again."
  elif [ "$missing" != 0 ]; then
    echo "  note     Homebrew is not installed. It is needed to install what is missing (bash setup.sh explains how)."
  fi
}

no_homebrew() {
  cat <<'EOF'

Homebrew is not on this Mac yet. It is the free, standard installer for tools like these,
and it needs your Mac password, so this one step is yours:

  1. Open the Terminal app (Cmd+Space, type Terminal, Enter).
  2. Paste this line and press Enter:
       /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
  3. Type your Mac password when it asks. Nothing shows while you type, that is normal.
     It may also ask to install Apple's "Command Line Tools": agree and wait, it can take 10 to 15 minutes.
  4. When it says "Installation successful", quit Claude completely (Cmd+Q) and open it again,
     so Claude finds Homebrew. Then ask Claude to continue the setup.

Nothing was installed. (The launcher in this folder was unblocked.)
EOF
}

report
if [ "$CHECK" = 1 ]; then
  echo; [ "$missing" = 0 ] && echo "Everything the room needs is installed." || echo "$missing missing. Run  bash setup.sh  to install."
  exit 0
fi

# A zip that was downloaded or sent can lose the launcher's run permission and get macOS's quarantine flag.
chmod +x editing-room/*.command 2>/dev/null
xattr -dr com.apple.quarantine . 2>/dev/null
report >/dev/null

installed=""
if [ "$missing" != 0 ]; then
  needs_brew=0
  { node_ok && command -v ffmpeg >/dev/null && command -v ffprobe >/dev/null && command -v whisper-cli >/dev/null; } || needs_brew=1
  if [ "$needs_brew" = 1 ] && ! command -v brew >/dev/null; then no_homebrew; exit 1; fi
  [ "$needs_brew" = 1 ] && eval "$(brew shellenv)"
  if ! node_ok; then
    if brew list node >/dev/null 2>&1; then brew upgrade node; else brew install node; fi
    installed="$installed node"
    hash -r
    if ! node_ok; then
      echo; echo "Homebrew installed Node $(brew list --versions node | awk '{print $2}'), but an older Node ($(node -v)) comes first on this Mac."
      echo "It was probably installed another way (nodejs.org or nvm). Quit Claude, open it again, and run the check once more."
    fi
  fi
  { command -v ffmpeg >/dev/null && command -v ffprobe >/dev/null; } || { brew install ffmpeg && installed="$installed ffmpeg"; }
  command -v whisper-cli >/dev/null || { brew install whisper-cpp && installed="$installed whisper-cpp"; }
  if [ ! -f "$MODEL" ]; then
    echo; echo "Downloading the transcription model (1.6 GB, one time)…"
    mkdir -p "$(dirname "$MODEL")"
    curl -L --fail --progress-bar -o "$MODEL.part" "$MODEL_URL" && mv "$MODEL.part" "$MODEL" || { rm -f "$MODEL.part"; echo "The download failed. Run this again."; exit 1; }
  fi
  echo; report
fi

# The HyperFrames skills teach Claude to build the video. They are free and install in a few seconds.
hf_new=0
if node_ok && ! ls "$HOME/.claude/skills" .claude/skills "$HOME/.claude/plugins" 2>/dev/null | grep -qi hyperframes; then
  echo; echo "Installing the HyperFrames skills for Claude…"
  npx --yes hyperframes skills update && hf_new=1 || echo "The HyperFrames skills did not install. Ask Claude to try again later."
fi

# Tools that were just installed are often not visible to an app that was already open.
restart=$hf_new
node_ok && ! node_ok_for_claude && restart=1
for t in ffmpeg whisper-cli; do command -v "$t" >/dev/null && ! seen_by_claude "$t" && restart=1; done
# On Apple Silicon Homebrew lives in /opt/homebrew, which a new Mac does not search until ~/.zprofile says so.
if [ -x /opt/homebrew/bin/brew ] && ! seen_by_claude brew && ! grep -qs 'brew shellenv' "$HOME/.zprofile"; then
  echo 'eval "$(/opt/homebrew/bin/brew shellenv)"' >> "$HOME/.zprofile"
  echo; echo "Added one line to ~/.zprofile (the file macOS reads at login) so Claude and Terminal find Homebrew's tools."
  restart=1
fi

echo
if [ "$missing" = 0 ]; then
  echo "Ready. Open the room with a double-click on  editing-room/פתח חדר עריכה.command"
else
  echo "$missing still missing, see above."
fi
if [ "$restart" = 1 ]; then
  echo
  echo "One more thing: quit Claude completely (Cmd+Q) and open it again, so it finds what was just installed."
  echo "Without a restart Claude may still say they are missing."
fi
