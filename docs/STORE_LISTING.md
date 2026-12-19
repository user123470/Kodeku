# Google Play listing kit

Copy-paste values for the Play Console. Pocket Code is not published yet; this tracks the listing copy and the assets in `docs/screenshots/`.

## Store listing text

**App name** (max 30 characters)

```
Pocket Code: Code Editor
```

**Short description** (max 80 characters)

```
A real code editor for Android with an IntelliJ IDEA look.
```

**Full description** (max 4000 characters)

```
Pocket Code turns your phone or tablet into a small IDE. Open any folder from device storage and you get a project tree, tabs, breadcrumbs, syntax highlighting, project-wide search and replace, and starter templates for 18 languages — with no account, no cloud and no import step. Your files stay exactly where they are.

The interface follows IntelliJ IDEA's New UI: Darcula dark by default, IntelliJ Light when you want it, a full-width toolbar, flat accent tabs, breadcrumbs, and a segmented status bar. On tablets and landscape screens a tool window rail opens the project tree, search, run, settings and the theme switch. On phones the layout stays thumb-friendly, with a symbol key bar above the keyboard and full-screen dialogs.

FEATURES

• Your folders, your files — open any folder through Android's Storage Access Framework. Files are edited in place with autosave. Create, rename, move and delete files or folders; import files and export whole projects as zip.

• 18 languages — HTML, CSS, JavaScript (and TypeScript/JSX), Python, PHP, Java, Kotlin, C, C++, C#, Rust, Go, SQL, Markdown, JSON, YAML, XML and plain text.

• IntelliJ IDEA interface — Darcula and Light themes, toolbar, accent tabs, breadcrumbs, status bar, and a tool window rail on tablets.

• Project templates — start with HTML, Node.js, TypeScript, Python, PHP, Java (Maven), Kotlin (Gradle), C, C++, C#, Rust (Cargo), Go, SQL, Markdown, JSON, YAML, XML or plain text. Each project includes starter code, dependency/build files and a README with run commands.

• Finding your way — Go to file, Go to line, Search Everywhere command palette, Find in file, and Find & Replace across the whole project.

• Run and preview — run JavaScript in a built-in Run panel and preview HTML pages in the app.

• Coding helpers — code folding, bracket matching, auto-close brackets, inline suggestions, and IntelliJ/Eclipse-style shortcuts like sout, psvm, fori and clg.

• Phones and tablets — slide-out project drawer on phones; fixed tool window rail and side panel from 720 px; large-text mode and screen-reader labels.

• Hardware keyboards — Ctrl+S, Ctrl+P, Ctrl+Shift+P, Ctrl+F, Ctrl+Shift+F/H, Ctrl+B, Ctrl+W, Ctrl+G, Ctrl+/ and line-move/duplicate shortcuts.

• No accounts, no ads, no analytics. Files are never uploaded anywhere; anything leaving the app is only what you explicitly share or export.

Pocket Code edits real projects but does not bundle compilers or download packages. It creates and edits the build files; build on a computer when you are ready.
```

**Category:** Tools (suggested)
**Tags:** code editor, programming, developer tools, IDE, text editor

## Graphic assets

| Play Console slot | File | Size |
|---|---|---|
| App icon | `docs/screenshots/icon.png` | 512 × 512 |
| Feature graphic | `docs/screenshots/feature-graphic.png` | 1024 × 500 |
| Phone screenshot 1 | `docs/screenshots/01-editor-dark.png` | 780 × 1688 |
| Phone screenshot 2 | `docs/screenshots/02-editor-light.png` | 780 × 1688 |
| Phone screenshot 3 | `docs/screenshots/03-search-everywhere.png` | 780 × 1688 |
| Phone screenshot 4 | `docs/screenshots/04-new-project.png` | 780 × 1688 |
| Phone screenshot 5 | `docs/screenshots/05-find-in-files.png` | 780 × 1688 |
| Phone screenshot 6 | `docs/screenshots/07-output.png` | 780 × 1688 |
| Phone screenshot 7 | `docs/screenshots/08-problems.png` | 780 × 1688 |
| Phone screenshot 8 | `docs/screenshots/09-live-preview.png` | 780 × 1688 |
| Tablet screenshot | `docs/screenshots/06-tablet.png` | 1680 × 1260 |

**Suggested screenshot captions** (Play Console optional captions, max 140 characters each):
1. Darcula editor with tabs and the symbol key bar
2. IntelliJ Light theme
3. Search Everywhere: every action in one place
4. New project templates
5. Find and replace across the whole project
6. Run JavaScript output in the console panel
7. Lint errors and warnings in the Problems panel
8. Live Preview with console capture

The graphics are also displayed in the project `README.md`.

## Data safety notes

Suggested answers, based on the app's current behavior:

- **Does your app collect or share user data?** No.
- **Data types collected/shared:** none.
- **Data encrypted in transit:** not applicable (no data collected).
- **Data deletion request:** not applicable (no accounts or server-side data).
- **Ads / analytics SDKs:** none.

Before you submit, verify:

1. **Fonts:** Inter and JetBrains Mono are bundled locally in `www/fonts/` and the UI makes no network requests of its own.
2. **Internet permission:** declared for the embedded WebView and for HTML/JS previews that can load remote resources. This is documented in `docs/PRIVACY.md`.

## Privacy policy

**URL:** https://almarezit.github.io/PocketIDE/privacy.html (hosted via GitHub Pages; source at `docs/PRIVACY.md`)

Add this URL to the Play Console listing and to the app's in-app "About" / settings before submitting.

## Release checklist

- [ ] Configure release signing (`android/app/release-keystore.jks`, gitignored) in `android/app/build.gradle` and add the keystore secrets to CI. The current workflow builds a debug APK, not a signed release AAB.
- [x] Bump `targetSdkVersion` (and `compileSdkVersion`) to **35 / Android 15** in `android/variables.gradle`.
- [x] Publish a privacy policy (`docs/PRIVACY.md`, URL above) and add it to the Play Console listing.
- [ ] Complete the Data safety form, content rating questionnaire, and app access declaration in Play Console. (Draft answers are in `docs/PRIVACY.md`.)
- [x] Bundle Inter and JetBrains Mono under `www/fonts/` and remove the Google Fonts `<link>` from `www/index.html` so the UI makes no network requests of its own.
