<div dir="rtl">

<p align="center">
  <img src="docs/banner.jpg" alt="חדר עריכה: סטודיו לסרטונים ל-Claude Code" width="100%">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/macOS-only-0a0918?style=flat-square&logo=apple&logoColor=white" alt="macOS">
  <img src="https://img.shields.io/badge/Claude_Code-required-8b5cf6?style=flat-square" alt="Claude Code">
  <img src="https://img.shields.io/badge/cost-free-4ade80?style=flat-square" alt="Free">
  <img src="https://img.shields.io/badge/license-MIT-22d3ee?style=flat-square" alt="MIT">
</p>

<h3 align="center">אתם מצלמים או מקליטים. Claude עורך. אתם מאשרים כל שלב בדף אחד בדפדפן.</h3>

סטודיו קטן לסרטונים קצרים, שעובד בתוך Claude Code על המק שלכם. Claude מוביל אתכם מהרעיון ועד הקובץ הגמור, ועוצר לאישור שלכם בסוף כל שלב. הכול קורה במחשב שלכם, בכלים חינמיים.

## התקנה

פותחים את Claude Code ומדביקים לו את השורה הזו

```
תתקין לי את זה https://github.com/booya1986/editing-room-kit
```

זהו. Claude מוריד את הסטודיו לתיקייה `editing-room` במסמכים, בודק מה חסר במחשב, אומר מה הוא עומד להתקין ומחכה לאישור. אחד הכלים הופך דיבור לטקסט. הוא שוקל 1.6 ג׳יגה ויורד פעם אחת.

> **מה צריך.** מחשב Mac ו-Claude Code, באפליקציה של Claude בלשונית Code או בטרמינל. בצ׳אט הרגיל של Claude זה לא יעבוד, כי אין לו גישה למחשב.
>
> **מה אולי תעשו בעצמכם.** אם Homebrew לא מותקן במק, Claude יסביר איך מתקינים אותו. זה צעד אחד שלכם, כי הוא מבקש את הסיסמה של המק. ואחרי ההתקנה סוגרים את Claude לגמרי (Cmd+Q) ופותחים שוב, כדי שימצא את מה שהותקן.

## חדר העריכה

כל מה שצריך לראות ולאשר נמצא בדף אחד, עם שתי לשוניות.

<table>
<tr>
<td width="50%" valign="top">
<img src="docs/room-sb.jpg" alt="לשונית הסטוריבורד">
<p><b>סטוריבורד.</b> Claude מחלק את מה שאמרתם לקטעים, ולכל קטע מציע רעיון למה שיראו על המסך, עם סקיצה קטנה שזזה. אתם מאשרים כל רעיון או כותבים מה לשנות. שום דבר לא נבנה לפני שהכול מאושר.</p>
</td>
<td width="50%" valign="top">
<img src="docs/room-ed.jpg" alt="לשונית אחרי עריכה">
<p><b>אחרי עריכה.</b> צופים בסרטון, עוצרים ברגע שמשהו לא מתאים וכותבים הערה על הפריים הזה. Claude קורא את ההערות, מתקן ומוציא גרסה חדשה. כל גרסה נשמרת, ושום הערה לא נמחקת.</p>
</td>
</tr>
</table>

רוצים לראות לפני שמתחילים? כתבו ל-Claude ״תראה לי את חדר העריכה עם פרויקט הדוגמה״.

## סרטון חדש

כותבים ל-Claude

```
בוא נעשה סרטון חדש
```

קודם הוא שואל אם בסרטון ישמעו רק את הקול שלכם (voice over) או שאתם מצטלמים, ומתאים את השלבים לבחירה. אחר כך עוברים שלב אחרי שלב, ובסוף כל שלב הוא עוצר ומחכה לאישור.

| | שלב | מה קורה |
|:-:|---|---|
| 1 | נושא | על מה הסרטון, למי, ומה הצופה צריך לזכור ממנו |
| 2 | חלקים | פתיחה שתופסת, הנקודות, וסיום |
| 3 | תסריט | Claude כותב, ואתם מעירים בצ׳אט או בשורה שמתחילה ב-`>>` בתוך התסריט |
| 4 | הקלטה | את זה עושים אתם, ו-Claude נותן טיפים |
| 5 | סטוריבורד | Claude הופך את ההקלטה לטקסט ומציע רעיון לכל קטע, בחדר העריכה |
| 6 | צילומי אווירה וגרפיקה | Claude שואל מאיפה לקחת את הצילומים, מהטלפון שלכם או מאתרים חינמיים |
| 7 | חיבור ראשון | גרסה מהירה, כדי לאשר את הסדר, את הקצב ומה רואים בכל רגע |
| 8 | הערות | מעירים על רגעים בסרטון עד שהוא נראה כמו שרציתם |
| 9 | אישור סופי | מבט אחרון לפני הגרסה הסופית |
| 10 | גרסה סופית | באיכות מלאה, מחכה לכם בתיקייה `exports` |

חזרתם אחרי כמה ימים? כתבו ״תמשיך מאיפה שעצרנו״. Claude רואה לפי הקבצים איפה עצרתם.

כבר צילמתם? אפשר לדלג ישר לסטוריבורד

```
יש לי צילום חדש בהורדות, קוראים לו take.mp4. הנושא הוא גיבויים. תעשה לו סטוריבורד
```

## בלי כסף

Claude לא משתמש בשום שירות בתשלום, אלא אם תבקשו. הקול הוא הקול שלכם. צילומי האווירה באים מהטלפון שלכם או מאתרים חינמיים כמו Pexels ו-Pixabay, ו-Claude שואל לפני כל הורדה. מאחורי הקלעים עובדים כלים חינמיים בקוד פתוח

- [whisper.cpp](https://github.com/ggml-org/whisper.cpp) הופך את הדיבור לטקסט, במחשב שלכם
- [HyperFrames](https://github.com/heygen-com/hyperframes) בונה את הסרטון כדף אינטרנט ומוציא ממנו קובץ וידאו
- [ffmpeg](https://ffmpeg.org) חותך ומחבר וידאו וסאונד

<details>
<summary><b>איפה הדברים נמצאים</b></summary>

| תיקייה | מה יש בה |
|---|---|
| `raw` | הצילומים שלכם, תיקייה לכל סרטון. Claude לא משנה אותם |
| `projects` | העבודה על כל סרטון, הנושא, התסריט, כל הגרסאות וההערות |
| `exports` | הקבצים הגמורים |
| `editing-room` | החדר עצמו. לא צריך לגעת |

ההערות שלכם נשמרות לבד בתיקייה `review` של כל סרטון, גם כקובץ טקסט רגיל בשם `notes.md`.

</details>

<details>
<summary><b>לפתוח את החדר בלי Claude</b></summary>

לחיצה כפולה על **פתח חדר עריכה** שבתיקייה `editing-room`. הדפדפן נפתח לבד. כשמסיימים, סוגרים את החלון השחור שנפתח איתו.

אם המק מסרב לפתוח את הקובץ, בקשו מ-Claude ״תפתח את חדר העריכה״ והוא יסדר את זה פעם אחת.

</details>

<details>
<summary><b>עורכים בתוכנה אחרת?</b></summary>

הסטוריבורד עובד בכל מקרה. את הסרטון שייצאתם מהתוכנה שלכם שמים בתיקייה `renders` של הפרויקט, והחדר יציג אותו עם נגן והערות. ציר הזמן המפורט, עם שורה נפרדת לכתוביות, לגרפיקה ולמוזיקה, מופיע רק כש-Claude בונה את הסרטון בעצמו.

</details>

<details>
<summary><b>עדכון והסרה</b></summary>

**עדכון.** מדביקים ל-Claude שוב את שורת ההתקנה. הצילומים, הפרויקטים והסרטונים שלכם נשארים במקום.

**הסרה.** מוחקים את התיקייה `editing-room` מהמסמכים, ואת המודל שהופך דיבור לטקסט (1.6 ג׳יגה) בתיקייה `~/.cache/whisper-cpp`. הכלים שהותקנו עם Homebrew נשארים, ואפשר להסיר אותם בפקודה `brew uninstall whisper-cpp ffmpeg`.

</details>

<details>
<summary><b>פרויקט הדוגמה</b></summary>

`projects/room-demo` הוא סרטון קצר שמסביר את החדר, עם סטוריבורד מאושר, גרסה אחת והערה לדוגמה. אפשר למחוק אותו כשיש לכם פרויקט משלכם.

</details>

</div>

---

## In English

A small video studio that runs on your Mac with Claude Code. You record, on camera or voice only, Claude cuts and builds the video, and you approve every stage on one page in the browser: first a storyboard with a moving sketch for each idea, then the video itself, with notes pinned to exact frames. Everything runs locally with free, open-source tools. The guide is written in Hebrew, and Claude talks to you in whatever language you write in.

To install, paste this into Claude Code: `Install this for me https://github.com/booya1986/editing-room-kit`. You need macOS and Claude Code.

## Installing (instructions for Claude)

The user gave you this link to install the studio on their Mac. Talk to them in their language (usually Hebrew) and in plain words. Do these steps in order:

1. **Download.** With the user's OK, run
   ```bash
   curl -fsSL https://raw.githubusercontent.com/booya1986/editing-room-kit/main/install.sh | bash
   ```
   It needs no git. It installs to `~/Documents/editing-room` (running it again updates the studio and never touches `raw/`, `projects/` or `exports/`), then prints what is missing on this Mac.
2. **Tools.** If something is missing, tell the user in one message what will be installed and its size (the transcription model is 1.6 GB), and that `setup.sh` may add one line to `~/.zprofile` so the Mac finds Homebrew. On their yes run `bash ~/Documents/editing-room/setup.sh`. It installs with Homebrew: Node 22.19 or newer, ffmpeg, whisper.cpp and its model, and the HyperFrames skills.
   - If it says Homebrew is missing, walk the user through the steps it prints. That step needs their Mac password, so it is theirs.
   - If it says to restart Claude, ask them to quit Claude completely (Cmd+Q), open it again in the folder `~/Documents/editing-room`, and write "תמשיך".
3. **Start.** Tell the user that from now on they open the folder `~/Documents/editing-room` in Claude Code and write "בוא נעשה סרטון חדש". If you continue in this session, `cd` into that folder and read `.claude/skills/video-guide/SKILL.md` and `CLAUDE.md` there, and follow them. Their skills load by themselves only in a session opened in that folder.
