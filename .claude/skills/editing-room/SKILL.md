---
name: editing-room
description: Runs the whole video workflow of this studio folder, from a recorded take to a finished video, through the editing room (the review page in editing-room/). It transcribes the take, breaks what was said into visual ideas with a live sketch for each (the storyboard), waits for the user to approve or comment on every idea in the room, builds and renders the video, then reads the user's timecoded notes from the room and fixes them version after version. Use it whenever the user wants to make, edit, storyboard, review or fix a video, reel or Short in this folder, mentions the editing room, the storyboard, notes or a new take, or says things like "יש לי טייק חדש", "יש לי צילום חדש", "תעשה סטוריבורד", "תפתח את חדר העריכה", "כתבתי הערות", "תתקן לפי ההערות", "תמשיך מאיפה שעצרנו", "new take", "build the video", "I left notes", even if they never say the word skill. When the user starts a new video from an idea, wants to be guided step by step, or a project has a plan/ folder, the video-guide skill leads and this one supplies the room's mechanics.
---

# Editing room

> A video made with the `video-guide` skill (it has `projects/<p>/plan/brief.md`) follows that skill's stages and stops. Use this skill there for how each step is done, not for the order.

This folder is a small video studio. The user records a take, and you turn it into a finished video in two rounds of review that both happen on one page in the browser, the editing room:

1. **Storyboard**, before anything is built. You break what was said into visual ideas and show each one as a short live sketch. The user approves each idea or writes what to change.
2. **After editing**, once there is a video. The user watches it in the room and leaves notes on exact moments. You fix them and render the next version.

The order matters because a render is slow and a sketch is cheap. Agreeing on the ideas first means the build happens once, in the right direction.

Talk to the user in their own language, in plain words. They are a creator, not a developer: say "הסטוריבורד מוכן בחדר העריכה", not "storyboard.json was written". The room's page is in Hebrew.

## The folder

| Path | What it holds |
|---|---|
| `raw/<project>/` | the recordings. Never edit them in place |
| `projects/<project>/` | the work: `index.html` and `compositions/` (the video's source), `assets/`, `renders/`, `review/` |
| `projects/<project>/review/` | everything the room reads and writes: `storyboard.json`, `sketches/`, `notes.json`, `editor.json`, `timeline.json` |
| `exports/<project>/` | finished files only |
| `editing-room/` | the room itself. Its `README.md` is the reference for every file format below |

`<project>` is the topic of the video in short kebab-case English (`prompt-caching`, `why-backups-fail`), the same name in `raw/`, `projects/` and `exports/`.

`projects/room-demo/` is a finished example of the review files (storyboard with concepts, sketches, editor notes, a note, a composition and its render). Read it when a format is unclear. It was made without a recording, so it has no `raw/` folder and its sketches use one placeholder picture, `review/storyboard/person.svg`, where a real project has a still per sentence (`b01.jpg`, `b02.jpg`…). It is only an example: its open note is there to show what a note looks like, so do not fix it or render a new version of it unless the user asks.

## First, find where the project stands

Every time this skill starts, look at the files before doing anything, because the user often comes back days later with "תמשיך". Ask which project only when more than one is in progress.

| What you find | Where you are | Do next |
|---|---|---|
| `projects/<p>/plan/brief.md` exists | guided video | follow `video-guide` from its `שלב נוכחי` |
| tools missing (see Setup) | not set up | Setup |
| a take in `raw/<project>/`, no `review/storyboard.json` | new take | Step 1 |
| `storyboard.json` with empty `concepts` | sentences only | Step 2 |
| concepts exist, some not in `notes.json` → `storyboard.approved`, or open storyboard notes | waiting for the user, or notes to handle | Step 3 |
| every concept approved, nothing in `renders/` | ready to build | Step 4 |
| a render exists, open notes under `versions.<latest>.notes` | notes to fix | Step 6 |
| a render exists, no open notes | waiting for the user, or done | ask if it is approved, then Step 7 |

## Setup (once per computer)

Run `bash setup.sh --check`. It only reports what is missing: Node, ffmpeg, whisper.cpp and its model, and whether the HyperFrames skills are installed.

If something is missing, tell the user what will be installed and how big it is (the transcription model is a 1.6 GB download), and run `bash setup.sh` only after they agree. It installs through Homebrew and needs Node 22.19 or newer (for HyperFrames). On a Mac without Homebrew the script changes nothing and prints the steps to install it: that one needs the user's password, so walk them through it. On Apple Silicon the script may add one line to `~/.zprofile` so the Mac finds Homebrew's tools; say so before they agree. When the output says to restart Claude, ask the user to quit Claude completely (Cmd+Q) and open it again, then write "תמשיך": until then Claude does not see the new tools.

The check also says whether the double-click launcher is blocked. A folder that arrived as a zip from another Mac is flagged by macOS, and the launcher will not open until that flag is cleared. If the check reports it as blocked, run `bash setup.sh` with the user's OK even when no tool is missing. It clears the flag and restores the launcher's run permission, and touches only this folder.

**On Windows** (new, not yet tested on a real PC) use `powershell -ExecutionPolicy Bypass -File setup.ps1 -Check` and, on the user's yes, the same without `-Check`. It installs Node and ffmpeg with winget and puts whisper.cpp in the user's AppData. There is no Homebrew, no `~/.zprofile` and no launcher flag. If winget is missing it prints how to get it from the Microsoft Store. Restarting Claude means quitting it completely and opening it again. Tell the user the Windows version is new, and if a step fails, show them the error in plain words instead of guessing.

The video itself is built with HyperFrames (HTML rendered to video). Its skills are not part of this folder. If `/hyperframes` is not among your skills, ask the user to approve installing them, run `npx --yes hyperframes skills update` (it installs the core skills without questions), and ask them to restart the session so the skills load. The user can also install them by hand with `npx skills add heygen-com/hyperframes` and pick "Core Skills" in the list it shows.

## Step 1 · From take to sentences

Put the take in `raw/<project>/` (copy it there if the user gave another path). A voice-over (audio only) works the same way: the storyboard then has no stills, and every concept is `takeover` or `screen`. Then:

```bash
node editing-room/transcribe.mjs raw/<project>/take.mp4 raw/<project>/words.json he
node editing-room/storyboard.mjs <project> raw/<project>/take.mp4 raw/<project>/words.json
```

The third argument of `transcribe.mjs` is the spoken language (`he`, `en`, `auto`). `storyboard.mjs` writes `projects/<project>/review/storyboard.json` with one beat per spoken sentence and a still from the take for each. Add `--format 16:9` for a wide video. `--force` starts over and drops everything filled in, so use it only when the user re-recorded.

Each beat in `storyboard.json` is `{ id, start, end, said, image }`: the sentence's id (`b01`…), its start and end in seconds, the words as transcribed, and its still. Read the `said` texts once for mistakes in names and terms and correct them right there in `storyboard.json`. The transcription gets those wrong, and they would end up on screen. Leave `words.json` as it is.

## Step 2 · From sentences to ideas

This is the heart of the method. Do not give every sentence its own camera move. Group the sentences into **visual ideas**: for each stretch of speech, decide what the viewer should understand and which picture or metaphor makes it land (a plan cut into three parts, a slot machine shuffling them, a train leaving without you). An idea is one sentence or a whole passage, whichever tells one thing.

Fill `concepts` in `storyboard.json`, in order, every beat in exactly one concept. The fields, the layouts (`face`, `pip`, `takeover`, `split`, `screen`) and the sketch kit are documented in `editing-room/README.md` under "בשביל Claude". Read that section now.

For each concept write a **live sketch** in `review/sketches/<id>.html`: a 4 to 6 second loop that shows the motion of the idea, built from the kit (`/kit/sketch.css`, `/kit/sketch.js`). A sketch is a promise about the idea, not the finished scene, so a few lines of HTML are enough. Use the stills in `review/storyboard/` for the speaker's face.

Judge each idea honestly for whether the speaker's face, a graphic, a screen recording or footage carries it best. If an idea needs material you would have to generate with a paid AI tool or the user would have to supply, write that in the concept and do not generate anything yet.

## Step 3 · The user approves in the room

Open the room (see "Running the room") and tell the user the storyboard is waiting under the first tab. They press approve on each idea or write a note.

When they say they are done, read `review/notes.json` → `storyboard`: `approved` lists the approved concept ids, `notes` holds their comments. For each open note, change the concept and its sketch, then set that note's `status` to `"done"`. Never delete a note the user wrote. Tell them what changed and ask them to look again.

Build only when every concept is approved or its note was handled and they said go. This is the one gate that saves a wasted render, so do not slide past it because the notes looked small.

## Step 4 · Build

Build the video in `projects/<project>/` as a HyperFrames composition (`index.html`, with one file per scene in `compositions/` when it is long). Follow the HyperFrames skills for how to write, check and render it; this skill only adds what the room needs:

- One scene per approved concept, in the storyboard's order, and each scene does what its sketch promised.
- Give each scene `data-room-label="<the concept's title>"` so the room's timeline reads in the user's words.
- The room builds its layered timeline from the composition by itself. The optional hints that make it read well (`data-room-track`, `// room: zoom "label"` on a tween line, caption naming) are listed at the end of `editing-room/README.md`.
- The composition can only use files inside its own project folder. Copy the part of the take you use into `projects/<project>/assets/` (cut the silences and mistakes there, never in the original in `raw/`) and point the `<video>` at `assets/<file>`.

Anything that costs the user money (AI video or image generation, paid voices, cloud rendering) needs their yes first, with the price or credit estimate.

## Step 5 · Render and hand over

Check the composition the way the HyperFrames skills say, then render to `projects/<project>/renders/<project>_v1.mp4`. Each new render gets the next number. Never overwrite an earlier version, because the user's notes are tied to the version they watched.

With every render, write `review/editor.json` for that version: a one or two sentence summary, a few stat chips, and your own notes with a `kind` of `changed`, `kept`, `check` or `fixed` (format in `editing-room/README.md`). Be honest in `check` notes about what you are unsure of. That is where the user looks first.

Watch the render yourself before handing it over (extract a few frames with ffmpeg and look at them). Then open the room and tell the user the version is waiting under the second tab.

## Step 6 · Fix the notes

Read `review/notes.json` → `versions.<version>.notes`. Each note has the time, the scene, and when the room could tell, the element and the `file` and `line` in the source. Fix every open note, set its `status` to `"done"`, render the next version, and write its `editor.json` entry with a `fixed` note per fix so the user can jump to each one.

If a note is unclear or two notes contradict, ask before rendering. Repeat until the user approves a version.

## Step 7 · Finish

Copy the approved render to `exports/<project>/<project>_9x16.mp4` (or `_16x9`). Publishing is the user's step.

## Running the room

```bash
node editing-room/server.mjs
```

Run it in the background from the studio folder, then give the user http://127.0.0.1:4477. They can also double-click `editing-room/פתח חדר עריכה.command` (on Windows, `editing-room/Open editing room (Windows).bat`). The server has no dependencies and answers only on this computer.

- The port is 4477. If it is busy with an older copy of this room, stop that one with `lsof -ti tcp:4477 -sTCP:LISTEN | xargs kill -9`. Keep `-sTCP:LISTEN`, without it the command also kills the browser tab that is open on the room. On Windows find the listener with `netstat -ano | findstr :4477 | findstr LISTENING` and stop that PID with `taskkill /F /PID <pid>`.
- Tell the user the port, and stop the server when the session's work is done.
- The room prepares what it needs when the page loads (the timeline after the composition changed, a still per scene after a new render), so there is normally nothing to run by hand.

## When the video is edited somewhere else

The storyboard half works for any editor. If the user cuts the video in another tool, they drop the exported file into `projects/<project>/renders/` and the room still gives the player, timecoded notes, your editor notes and a beat map made from the storyboard's ideas. Only the layered timeline needs a HyperFrames composition. In that case your part in step 6 is to turn their notes into a clear fix list they can follow in their editor.

## Keep the room as it is

The room is deliberately one page with two tabs. Do not add panels, settings or features to it unless the user asks. When something in a file format is unclear, `editing-room/README.md` and `projects/room-demo/` are the reference.
