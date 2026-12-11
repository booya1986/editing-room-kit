<div dir="rtl">

# חדר עריכה

סטודיו קטן לסרטונים שעובד עם Claude Code. אתם מצלמים או מקליטים את הקול, Claude עורך, ואתם רואים ומעירים על הכול בדף אחד בדפדפן.

## התקנה

פותחים את Claude Code ומדביקים לו

```
תתקין לי את זה https://github.com/booya1986/editing-room-kit
```

זהו. Claude מוריד את הסטודיו לתיקייה `editing-room` במסמכים, בודק מה חסר במחשב ומבקש אישור לפני שהוא מתקין משהו. כל הכלים חינמיים. אחד מהם הופך דיבור לטקסט, שוקל 1.6 ג׳יגה ויורד פעם אחת.

שני דברים שאולי תתבקשו לעשות בעצמכם

- **Homebrew.** אם אין אותו במק, Claude יסביר איך מתקינים. זה צעד אחד שלכם, כי הוא מבקש את הסיסמה של המק.
- **הפעלה מחדש של Claude.** אחרי שמשהו חדש הותקן, סוגרים את Claude לגמרי (Cmd+Q) ופותחים אותו שוב, אחרת הוא לא יראה את מה שהותקן.

צריך רק Mac ו-Claude Code, באפליקציה של Claude בלשונית Code או בטרמינל.

## איך זה עובד

**סטוריבורד.** Claude הופך את מה שאמרתם לטקסט ומחלק אותו לקטעים. לכל קטע הוא מציע רעיון למה שיראו על המסך, עם סקיצה קטנה שזזה. ככה רואים את הכיוון עוד לפני שיש סרטון. אתם מאשרים כל רעיון או כותבים מה לשנות.

**אחרי עריכה.** כשיש סרטון, אתם צופים בו בחדר, עוצרים ברגע שמשהו לא מתאים וכותבים הערה. Claude קורא את ההערות, מתקן ומוציא גרסה חדשה.

רוצים לראות איך זה נראה לפני שמתחילים? כתבו ל-Claude "תראה לי את חדר העריכה עם פרויקט הדוגמה".

## סרטון חדש

כותבים ל-Claude

```
בוא נעשה סרטון חדש
```

Claude מוביל אתכם שלב אחרי שלב. בסוף כל שלב הוא עוצר ומחכה שתאשרו. קודם הוא שואל אם בסרטון ישמעו רק את הקול שלכם (voice over) או שאתם מצטלמים, ומתאים את השלבים לבחירה.

1. הנושא. על מה הסרטון, למי, ומה הצופה צריך לזכור ממנו
2. החלקים. פתיחה שתופסת, הנקודות, וסיום
3. התסריט. אפשר להעיר בצ׳אט, או לכתוב בתוך התסריט שורה שמתחילה ב-`>>`
4. ההקלטה. את זה עושים אתם, ו-Claude נותן טיפים
5. סטוריבורד בחדר העריכה. רעיון לכל קטע, עם סקיצה קטנה שזזה
6. צילומי אווירה (בי-רול) וגרפיקה בתנועה. Claude שואל מאיפה לקחת את הצילומים, מהטלפון שלכם או מאתרים חינמיים
7. חיבור ראשון, כדי לאשר את הסדר, את הקצב ומה רואים בכל רגע
8. הערות על רגעים בסרטון, עד שהוא נראה כמו שרציתם
9. אישור סופי
10. הגרסה הסופית באיכות מלאה, שמחכה לכם בתיקייה `exports`

הכול חינם. Claude לא משתמש בכלי בינה מלאכותית בתשלום, אלא אם תבקשו.

חזרתם אחרי כמה ימים? כתבו "תמשיך מאיפה שעצרנו".

אם כבר צילמתם, אפשר לדלג ישר לסטוריבורד

```
יש לי צילום חדש בהורדות, קוראים לו take.mp4. הנושא הוא גיבויים. תעשה לו סטוריבורד
```

## איך פותחים את החדר לבד

לחיצה כפולה על **פתח חדר עריכה** שבתיקייה `editing-room`. הדפדפן נפתח לבד. כשמסיימים, סוגרים את החלון השחור שנפתח.

אם המק מסרב לפתוח את הקובץ, זה כי התיקייה הגיעה ממחשב אחר. בקשו מ-Claude "תפתח את חדר העריכה" והוא יסדר את זה פעם אחת.

## איפה הדברים נמצאים

| תיקייה | מה יש בה |
|---|---|
| `raw` | הצילומים שלכם, תיקייה לכל סרטון |
| `projects` | העבודה על כל סרטון: הנושא, התסריט, כל הגרסאות וההערות |
| `exports` | הקבצים הגמורים |
| `editing-room` | החדר עצמו. לא צריך לגעת |

ההערות שלכם נשמרות לבד בתיקייה `review` של כל סרטון, גם כקובץ טקסט רגיל בשם `notes.md`.

## אם אתם עורכים בתוכנה אחרת

הסטוריבורד עובד בכל מקרה. את הסרטון שייצאתם מהתוכנה שלכם שמים בתיקייה `renders` של הפרויקט, והחדר יציג אותו עם נגן והערות. ציר הזמן המפורט, עם שורה נפרדת לכתוביות, לגרפיקה ולמוזיקה, מופיע רק כש-Claude בונה את הסרטון בעצמו.

## פרויקט הדוגמה

`projects/room-demo` הוא סרטון קצר שמסביר את החדר, עם סטוריבורד מאושר, גרסה אחת והערה לדוגמה. אפשר למחוק אותו כשיש לכם פרויקט משלכם.

</div>

---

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
