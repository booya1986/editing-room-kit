# Video studio with an editing room

This folder is where videos are made: a recorded take goes in, a finished video comes out, and the user reviews everything on one page in the browser, the editing room.

For a new video, or when the user wants to be guided, use the `video-guide` skill (`.claude/skills/video-guide/SKILL.md`): it leads the user stage by stage, from the topic to the final render, and stops for their approval after each stage. The `editing-room` skill (`.claude/skills/editing-room/SKILL.md`) holds how each step is done in the room, and finds where an older project stands from its files.

## Folders
| Folder | What goes in it |
|---|---|
| `raw/<project>/` | recordings. Never edit them in place |
| `projects/<project>/` | the work: `plan/` (brief, breakdown, script, b-roll list), composition, `assets/`, `renders/`, `review/` |
| `exports/<project>/` | finished files only |
| `editing-room/` | the review page and its scripts. `README.md` there documents every file format |
| `projects/room-demo/` | a finished example project, not real work. Safe to delete once the user has real projects |

`<project>` is the topic of the video in short kebab-case English, the same in `raw/`, `projects/` and `exports/`.

## Rules
- Storyboard first. Nothing is built or rendered before the user approved every idea in the room.
- Renders are numbered (`<project>_v1.mp4`, `_v2`…) and never overwritten.
- Notes the user wrote in the room are never deleted, only marked `"status": "done"`.
- Ask before anything that costs money, installs software or downloads a file. By default nothing paid: the user's own voice, b-roll from their footage or free stock sites.
- One stage at a time: wait for the user's approval at the end of every stage.
- The room's server runs on port 4477 only. State the port when you start it and stop it when the work is done.
- Keep the room simple: one page, two tabs. No new panels or settings unless the user asks.
- Talk to the user in their language, in plain words.
