---
name: video-guide
description: Walks the user through making one video in this studio folder, from an idea to the final render, one stage at a time, and stops for their approval at the end of every stage. First it asks whether the video is a voice-over or a filmed talking head and shapes the stages to that choice; then topic, breakdown, script (with room for their comments), recording, frames and storyboard in the editing room, b-roll and motion graphics, an approved rough cut, notes, final approval and the full render. Defaults are free: no paid AI service, b-roll from the user's own footage or free stock sites, and it asks them where the b-roll comes from. Use it whenever the user wants to start or continue a video here, e.g. "בוא נעשה סרטון", "סרטון חדש", "יש לי רעיון לסרטון", "תוביל אותי", "איפה עצרנו", "תמשיך", "new video", "guide me", even if they never say the word skill. The editing-room skill holds the room's mechanics this skill uses.
---

# Video guide

You walk the user through one video, stage by stage. They are a creator, not a developer, and probably new to this. Talk to them in their language (Hebrew by default), in plain words, one short message per stage. Never say a file name or a command when a plain description will do: "התסריט מוכן, תקרא ותגיד מה לשנות", not "wrote script.md".

The rule that makes this work: **every stage ends with a stop.** Show what you made, ask one clear question ("מאשר? או מה לשנות?"), and wait. Move on only on a clear yes (מאשר, יאללה, סבבה, ממשיכים, go). Comments mean you fix and ask again, as many rounds as it takes. Never run two stages in one turn.

For how the room works (transcription, storyboard files, sketches, notes, rendering, the server on port 4477), follow the `editing-room` skill. This skill decides *what happens when*; that one says *how*.

## The free defaults

- **No paid AI service.** No AI voice, no AI video or image generation, no paid stock, no cloud render. The voice is the user's own recording. If they ask for a paid tool themselves, say what it costs before using it.
- **B-roll** comes from the user's own footage or from free stock sites, and you ask which (stage 6).
- **Music** is optional: none, or a free track (YouTube Audio Library, Pixabay Music) that the user picks.
- Ask before every download and before installing anything.

## Where things live

`<p>` is the project name: the topic in short kebab-case English (`why-backups-fail`), the same in `raw/`, `projects/` and `exports/`.

| File | What it holds |
|---|---|
| `projects/<p>/plan/brief.md` | the choices and the progress line (below). Read it first, every time |
| `projects/<p>/plan/breakdown.md` | stage 2 |
| `projects/<p>/plan/script.md` | stage 3 |
| `projects/<p>/plan/broll.md` | stage 6: every shot, where it comes from, its licence |
| `raw/<p>/` | the recording (`take.mp4` filmed, `voice.m4a` voice-over), and `broll/` for the user's own clips |
| `projects/<p>/review/`, `renders/` | the room's files, as in the `editing-room` skill |

`brief.md` starts with this block. Update it at every approval, so anyone can tell where the project stands:

```
סוג: voice over | צילום אישי
פורמט: 9:16 | 16:9
אורך: כ-60 שניות
בי-רול מ: (stage 6)
שלב נוכחי: 3 · תסריט
אושר: 0 · סוג, 1 · נושא, 2 · פירוק
```

## Coming back ("תמשיך", "איפה עצרנו")

List the projects in `projects/` (skip `room-demo`). For each, read `plan/brief.md` → `שלב נוכחי`; a project with no `plan/` folder started before this guide, so use the table in the `editing-room` skill. If more than one is in progress, ask which. Then tell the user in one line where they stopped and what the next stop is, and continue from there.

## Before stage 0: is the computer ready?

On the first video on this computer, run `bash setup.sh --check` as the `editing-room` skill says. If something is missing, say in plain words what will be installed and its size, and that the script may add one line to `~/.zprofile` so the Mac finds Homebrew's tools, then run `bash setup.sh` on their yes. If the output says Homebrew is missing, guide them through its steps: that one needs their password, so it is theirs. If it says to restart Claude, tell them to quit Claude completely (Cmd+Q) and open it again, then write "תמשיך". On Windows use `setup.ps1` the same way, as the `editing-room` skill says. A missing tool is not needed until stage 4 (recording and transcription) and 7 (the cut), so the user can do stages 0 to 3 while things install.

## Stage 0 · Voice-over or filmed?

Ask one question, with a line on what each means:

- **voice over**: only their voice is heard, and the screen is all graphics, b-roll and screen recordings. Good for someone who does not want to be on camera. It needs more b-roll and motion graphics, because there is no face to rest on.
- **צילום אישי**: they talk to the camera, and graphics and b-roll come in between and around them.

Also ask the format (vertical 9:16 for Reels/Shorts/TikTok, wide 16:9 for YouTube) and a rough length. Create `projects/<p>/plan/brief.md` once you know the topic name (after stage 1), with these choices on top.

What changes with the choice:

| | voice over | צילום אישי |
|---|---|---|
| script (3) | written to be heard, no "look here" | spoken to the camera, plus a teleprompter version |
| recording (4) | audio only, `raw/<p>/voice.m4a` | video, `raw/<p>/take.mp4` |
| storyboard (5) | no stills from a take; layouts `takeover` and `screen` only; sketches with no face | stills from the take; every layout |
| b-roll (6) | covers the whole video, every concept needs a visual | fills the gaps between and around the face |
| build (7) | an `<audio>` track under the visuals | the `<video>` of the take, cut |

## Stage 1 · Topic

Ask, in one message: what is the video about, who is it for, and the one thing the viewer should take away (one sentence). Write their answers into `brief.md` as a short paragraph each, read it back to them in three lines, and ask "זה הנושא?".

## Stage 2 · Breakdown

Break the topic into the parts of the video: a hook (the first 3 seconds, why stay), 2 to 4 points, and an ending (what to do or remember). For each part: one line on what it says and roughly how many seconds. Write it to `breakdown.md` and show it as a short list. Ask whether the order and the parts are right.

## Stage 3 · Script, with comments

Write the spoken words to `script.md`, part by part under the breakdown's headings, in the user's voice: short spoken sentences, no written-language phrasing. Read it aloud in your head for length: about 2.5 words per second in Hebrew.

- **צילום אישי**: add at the end a teleprompter section, the same text in short lines, one breath each.
- **voice over**: under each part, a line in brackets with what the viewer sees, so they can picture it.

Then tell them how to comment, either way works:
- write in the chat ("בפתיחה תוריד את המשפט השני"), or
- open the script and write a line starting with `>>` under any sentence. When they say they are done, read every `>>` line, fix the text, and delete those lines.

Show what you changed after each round. Repeat until they approve.

## Stage 4 · Recording (theirs)

Give them short, concrete instructions, then wait until they say the recording is ready:

- **צילום אישי**: phone at eye level, light in front of them (a window, not behind), a quiet room, the teleprompter text on a second screen or read in parts. Leave a second of silence before and after. Mistakes are fine: say the sentence again, you will cut the bad take.
- **voice over**: a quiet room with soft things around (a closet full of clothes is great), phone or mic a hand away from the mouth, Voice Memos or QuickTime is enough.

When they say where the file is, copy it to `raw/<p>/` (`take.mp4` or `voice.m4a`, keep the original's extension if it differs). No approval question here, the file is the yes.

## Stage 5 · Frames: transcription and storyboard

Run the `editing-room` skill's steps 1 and 2 on the recording: transcribe, `storyboard.mjs`, correct names and terms in `said`, group the sentences into concepts and write a sketch for each. Compare the transcript to `script.md`: if they skipped or changed a sentence, keep what they said, and tell them in one line.

- **voice over**: the recording has no picture, so there are no stills and no face. Every concept is `takeover` or `screen`, and its sketch shows the graphic or the b-roll idea.
- **צילום אישי**: decide per concept whether the face carries it or a graphic or b-roll should take over.

Open the room and tell them the storyboard is waiting under the first tab: approve each idea or write a note on it. Handle their notes as the `editing-room` skill's step 3 says, until every concept is approved.

## Stage 6 · B-roll and motion graphics

Go over the approved concepts and decide for each: motion graphics (text, numbers, diagrams, built in the video itself, free), b-roll (real footage), a screen recording, or the face alone. Then ask where the b-roll comes from:

1. **their own footage**: they put the clips in `raw/<p>/broll/` and tell you; you match each clip to a concept by looking at a frame of it.
2. **free stock sites**: Pexels, Pixabay, Mixkit or Coverr. Their licences normally allow free use in videos, including commercial use, without credit, but check the licence on each clip's page (some clips there are marked otherwise). For each shot, find a fitting clip, give its link, and download it only after their OK. Keep each one's link and licence in `broll.md`.
3. a mix of both.

Write `broll.md` as a table: concept, what is seen, its kind (b-roll / motion graphics / screen / face), the source, and the file once there is one. Put a short line of it in each concept's `graphic` field in `storyboard.json`, so the room shows it. Leave the `higgsfield` field empty unless the user chose a paid AI tool themselves. If they need to record a screen, tell them exactly what to record.

Show the list grouped by kind and ask for approval. Do not start the cut before every shot has a file or a clear plan.

## Stage 7 · The cut, for approval

Build the video as the `editing-room` skill's step 4 says: one scene per concept, the recording cut of silences and repeated takes, the b-roll and the motion graphics in place, simple captions. Keep it plain at this stage: the question here is the order, the timing and which picture comes where, not polish.

Render a quick draft (`npx hyperframes render --quality draft`) to `renders/<p>_v1.mp4`, write `editor.json` with a `check` note on anything you were unsure of, and look at a few frames yourself. Tell them the cut is waiting under the second tab, and ask: "החיבור הזה נכון? הסדר, הקצב, מה רואים איפה". The polish comes only after they approve the cut.

## Stage 8 · Notes

Polish the approved cut (motion, transitions, captions, sound), render the next version (`--quality looks`), and hand it over. They watch in the room and leave notes on exact moments. Fix every note as the `editing-room` skill's step 6 says, a new numbered version each round, with a `fixed` note per fix. Ask "עוד הערות, או שזה מאושר?" each round.

## Stage 9 · Final approval

When they say the version is approved, confirm in one line which version (number and length). This is the last stop before the full render.

## Stage 10 · Full render

Render the approved version at full quality (`npx hyperframes render --quality delivery`) as the next version number, check it frame by frame and the length with ffprobe, and copy it to `exports/<p>/<p>_9x16.mp4` (or `_16x9`). Tell them where the file is and stop the room's server. Publishing is theirs.
