<p align="center">
  <img src="docs/screenshots/icon.png" width="104" height="104" alt="Kodeku app icon">
</p>

<h1 align="center">Kodeku</h1>

<p align="center"><b>A real code editor for Android — with an IntelliJ IDEA–style interface.</b></p>

<p align="center">
  <img alt="Android 5.1+" src="https://img.shields.io/badge/Android-5.1%2B-3DDC84?style=flat-square&logo=android&logoColor=white">
  <img alt="Version 1.4.0" src="https://img.shields.io/badge/version-1.4.0-3574F0?style=flat-square">
  <img alt="APK 12.8 MB" src="https://img.shields.io/badge/APK-12.8%20MB-6AAB73?style=flat-square">
  <img alt="No account needed" src="https://img.shields.io/badge/account-not%20required-9DA0A8?style=flat-square">
</p>

<p align="center"><i>Open a folder. Write code. Run it. Everything stays on your phone.</i></p>

<p align="center">
  <img src="docs/screenshots/feature-graphic.png" alt="Kodeku — code anywhere" width="100%">
</p>

---

## Screenshots

| Dark (default) | Light | Search Everywhere |
|:--:|:--:|:--:|
| <img src="docs/screenshots/01-editor-dark.png" width="220" alt="Editor with Darcula dark theme"> | <img src="docs/screenshots/02-editor-light.png" width="220" alt="Editor with IntelliJ Light theme"> | <img src="docs/screenshots/03-search-everywhere.png" width="220" alt="Search Everywhere command palette"> |
| **Darcula, with tabs and symbol key bar** | **IntelliJ Light** | **Every action, one search** |

| New project | Find in files | Tablet layout |
|:--:|:--:|:--:|
| <img src="docs/screenshots/04-new-project.png" width="220" alt="New project template picker"> | <img src="docs/screenshots/05-find-in-files.png" width="220" alt="Find in files results"> | <img src="docs/screenshots/06-tablet.png" width="220" alt="Tablet layout with tool window rail"> |
| **19 project templates** | **Search and replace across the folder** | **Tool window rail from 720 px** |

| Run output | Problems | Live Preview |
|:--:|:--:|:--:|
| <img src="docs/screenshots/07-output.png" width="220" alt="Run output panel"> | <img src="docs/screenshots/08-problems.png" width="220" alt="Problems panel with lint errors and warnings"> | <img src="docs/screenshots/09-live-preview.png" width="220" alt="Live Preview of an HTML page"> |
| **Run JavaScript in the console** | **Lint errors and warnings** | **Live Preview with console capture** |

> Screenshots show the current UI on a phone (390 × 844) and a 1024 × 768 tablet, using the sample `weather-app` project.

---

## About this app

Kodeku turns your phone or tablet into a small IDE. Open any folder from device storage and you get a project tree, tabs, breadcrumbs, syntax highlighting, project-wide search and replace, and starter projects for 19 templates — with no account, no cloud and no import step. Your files stay exactly where they are.

The interface follows IntelliJ IDEA's New UI: **Darcula** dark by default, **IntelliJ Light** when you want it, a compact header with project switcher and save/language status, accent tabs, breadcrumbs, a symbol key bar and a segmented status bar. The Inter and JetBrains Mono fonts are bundled locally in `www/fonts/`, so the interface loads no remote resources and works fully offline.

On tablets and landscape screens (720 px and wider) a tool window rail opens the project tree, search, run, settings and the theme switch beside a docked project sidebar. On phones the layout is thumb-first: a slide-out project drawer, a six-item bottom bar whose panels open as bottom sheets, a floating Run button for HTML files, and full-screen dialogs. When the soft keyboard opens, the bottom bar and floating button hide and the symbol key bar stays above the keyboard.

Kodeku is made for editing real projects on Android. It does not bundle a compiler or download packages: it creates and edits the dependency and build files, and you build on your computer when you are ready.

## Features

- **Your folders, your files** — Open any folder through Android's Storage Access Framework. Files are edited in place with autosave and external-change detection. Create, rename, move and delete files or folders; import files, import or export zip archives, share the current file, and convert existing Swing `.java` files into editable forms.
- **18 languages** — HTML, CSS, JavaScript, TypeScript/JSX, Python, PHP, Java, Kotlin, C, C++, C#, Rust, Go, SQL, Markdown, JSON, YAML, XML and plain text, each with syntax highlighting and a language-specific symbol key bar.
- **IntelliJ IDEA interface** — Darcula and Light themes, header, accent tabs, breadcrumbs, status bar, and a tool window rail on tablets. Theme, editor settings and key-bar layout are remembered across launches.
- **19 project templates** — Create a project from the header project switcher, the Project drawer or Search Everywhere: HTML website, Node.js, TypeScript, Python, PHP, Java with Maven (`pom.xml`, `src/main/java`, JUnit test), Java Swing GUI with form designer, Kotlin with Gradle, C, C++, C#, Rust with Cargo, Go, SQL, Markdown, JSON, YAML, XML and plain text. Every project gets starter files and a README with its build/run commands.
- **Swing GUI designer** — WindowBuilder-style drag-and-drop designer for Java Swing. Add labels, buttons, text fields, lists, sliders, panels and more, drag or resize with alignment guides, edit properties, wire declarative button/field/list/slider actions, then try the form in an interactive in-app Preview. The form model (`<Name>.form.json`) is the source of truth and generates a standard, dependency-free `<Name>.java` with a `main` method.
- **Find your way fast** — Go to file, Go to line, Search Everywhere command palette, Find in file (with match case and regular expressions), and Find & Replace across the whole project with a previewed Replace all.
- **Live Preview** — Polls for changes every 800 ms and reloads when HTML or linked JavaScript changes; CSS is hot-swapped without a full reload. Console output (log/info/warn/error) is captured next to the preview, and **Stop** ends the session. On phones, HTML files also get a floating Run button with **Run app**, **Run current file** and **Open in browser**.
- **Run and preview** — Run JavaScript files in a built-in console panel, open HTML pages in Live Preview, as an inlined snapshot, or in an external browser, and play Swing forms in the interactive form Preview. Other file types show a reminder to compile on a computer.
- **Real-time linting** — Error, warning and info markers while typing for every bundled language: JavaScript/TypeScript/JSX/TSX, Python, Java, C/C++, C#, Rust, Go, PHP, Kotlin, HTML, CSS, JSON, SQL, Markdown, YAML and XML. The header Problems badge updates live, and tapping a problem jumps to its line.
- **Structure panel** — Classes and functions/methods extracted from CodeMirror's syntax tree; tap an entry to jump to it.
- **Problems panel** — All lint diagnostics for the active file, sorted by severity, with tap-to-jump.
- **Recent projects** — Reopen recently opened folders from the welcome screen, the header project switcher or the Recent bottom-bar item.
- **Coding helpers** — Code folding, bracket matching, auto-close brackets, inline suggestions for half-typed code, and IntelliJ/Eclipse-style abbreviations (`sout`, `psvm`, `fori`, `clg`, `ifmain`, …). The ⚡ key opens shortcuts for the active language.
- **Phones and tablets** — Bottom bar with six panels on phones; tool window rail and docked sidebar from 720 px; centered dialogs on wide screens. Touch targets are at least 44 px (including on touch tablets), with a keyboard-aware layout, large-text mode, visible focus and screen-reader labels throughout.
- **Hardware keyboards** — Ctrl+S, Ctrl+P, Ctrl+Shift+P, Ctrl+F, Ctrl+Shift+F/H, Ctrl+B, Ctrl+W, Ctrl+G, Ctrl+/, Alt+Up/Down to move a line, Shift+Alt+Down to duplicate it.
- **No accounts, no telemetry** — No sign-up, no analytics, no ads. Files are never uploaded anywhere; anything leaving the app is only what you explicitly share or export.

## AI assistant and GitHub (new)

Both are opt-in. Open **AI & GitHub settings…** from the Project drawer or Search Everywhere, add your keys, and everything stays on the device.

- **AI Assistant** (chat icon in the header): asks about your project. It sees the file list, the active file and your selection. Code in answers gets **Replace file / Insert / Copy** buttons.
- **Fix with AI**: in the Problems panel or Search Everywhere. Sends the file plus lint problems, shows a red/green diff, and applies only after you tap **Apply fix** (undo still works).
- **Inline AI suggestions**: pause typing and a ghost suggestion appears; press **Tab** (key bar or hardware keyboard) to accept. Turn it off in settings.
- **GitHub** (home screen card, Project drawer, Search Everywhere): when GitHub is not connected, tapping it walks you through connecting (opens the GitHub token page, paste the token, it is verified). After that you can pick or create a repository and push.
- **Push to GitHub**: commits only changed text files in one commit through the Git Data API. Never deletes remote files, never pushes `.env`, keystores, `key.properties`, binaries or files over 1 MB. Empty repos and missing branches are handled, and settings can create a new private repo. If the repo is connected to Vercel or GitHub Pages, it deploys automatically.
- Providers: any OpenAI-compatible API, or Anthropic. Requests go through Capacitor's native HTTP, so there are no browser CORS limits.
- Hardware **Tab** now accepts a suggestion, then expands Emmet, then accepts a completion, then indents. Before, it called a method that does not exist on the editor view.

Source: `src/assistant.js`. Tests of the pure helpers and a mocked GitHub push pass locally.

## Download

Kodeku is not on Google Play yet. [**Download the latest APK**](https://github.com/KazIt64/PocketIDE/releases/latest) from GitHub Releases and install it on an Android 5.1+ device (you may need to allow installs from unknown sources).

Every push to `main` automatically bumps the version, builds `kodeku-v<version>.apk`, commits the updated version files and README, and publishes a GitHub Release with the APK and generated release notes. Older builds and per-commit artifacts are available under the [Build & Release APK workflow](https://github.com/KazIt64/PocketIDE/actions/workflows/build-apk.yml).

Current version: **1.4.0** (versionCode 18) · APK ~12.8 MB · Android 5.1+ (built against Android 15).

## Permissions and privacy

- **Files:** Kodeku asks Android for access to the folder you pick with the system folder picker. It can only read and edit inside folders you have chosen. Files are not copied into a private app sandbox.
- **Internet:** declared for the embedded WebView and for HTML/JavaScript previews that load remote resources. The interface itself makes no network requests: Inter and JetBrains Mono are bundled locally in `www/fonts/`. Kodeku collects and sends no data.
- **No ads, analytics or crash-reporting SDKs.**
- The privacy policy is in [`docs/PRIVACY.md`](docs/PRIVACY.md), and a Play Store listing kit (copy, asset list and release checklist) lives in [`docs/STORE_LISTING.md`](docs/STORE_LISTING.md).
- Screenshots use a sample project (`weather-app`) to show the editor.

---

<details>
<summary><b>User guide</b></summary>

### Opening a folder
On first launch there is no folder open: tap **Open folder…** on the welcome screen (or in the Project drawer, or in Search Everywhere) and pick any folder in phone storage (Downloads, Documents, SD card) with the Android folder picker. Access is kept across launches, so the last folder and its tabs reopen.

- Files are read and written in place, with autosave and a dot on tabs that have unsaved changes.
- Nested folders: use the row's **Actions** button (⋮) to create, rename, move or delete files and folders.
- Import files, import a `.zip`, export the whole project as a `.zip`, or share the current file from the Project drawer.
- External changes are detected when the app returns to the foreground, with a Reload / Dismiss banner.
- **Close folder** leaves the workspace empty; open a folder again whenever you want.

Folder access needs the native plugin in `android/app/src/main/java/com/pocketcode/app/FolderPlugin.java` (Storage Access Framework), so it works in the Android app. The UI can still be loaded in a desktop browser for development, but folder actions show a message that the Android app is required.

### Starting a project
With a folder open, tap the project name in the header and choose **New project**, or use **New project…** in the Project drawer or Search Everywhere. Enter a name, pick a template and tap **Create …**: Kodeku creates the project folder, its starter files and the dependency/build files for that ecosystem, then opens the entry file:

- **Web:** HTML website with linked CSS and JavaScript.
- **Scripts:** Node.js, TypeScript, Python and PHP, with `package.json`, `tsconfig.json`, `requirements.txt` or `composer.json`.
- **JVM:** Java with Maven (`pom.xml`, `src/main/java`, JUnit test), Java Swing GUI (`Main.form.json` + `Main.java`) and Kotlin with Gradle.
- **Compiled:** C, C++, C#, Rust and Go, with Makefiles, `Cargo.toml`, `go.mod` or a `.csproj`.
- **Data:** SQL schema and queries, Markdown notes, JSON, YAML, XML and plain text.

Dependencies are declared in the project files, but the phone editor does not download packages or run builds — install dependencies and build on a computer when you are ready.

### Editor essentials
- **Find & replace** from the header's magnifier or Ctrl+F: match case, regular expressions, next/previous, replace one, replace all.
- **Code folding and line numbers**, toggleable.
- **Editor settings…** in the drawer, the tablet rail or Search Everywhere: font size 12–24, tab size 2/4/8, word wrap, line numbers & folding, **Large text** for bigger controls and labels, and **Open HTML in browser** (run HTML files in the browser instead of the in-app Live Preview). Settings are saved across launches.
- **Go to line…** in the drawer or Ctrl+G with a hardware keyboard.
- The key bar's `//` key toggles a line comment; Ctrl+/ also works with a hardware keyboard.
- Ctrl+F opens find, Alt+Up/Down moves a line, Shift+Alt+Down duplicates it.

### Phone interface
Kodeku uses a touch-first layout below 720 px and a tablet/desktop layout from 720 px. Both expose the same commands.

- **Header** — project badge and name with a switcher arrow, save status and language (`Saved · JavaScript`, `Unsaved · HTML`), Problems badge (tap to open Problems), Find, Run, and all actions (⋯).
- **Tabs** — a file-type color badge, accent underline on the active tab, and a close button.
- **Project switcher** — tap the project name in the header to open it: a **New project** button, recent folders, and a **Show recent folders** toggle. When no folder is open, the welcome screen also lists recent projects with a remove (×) button.
- **Bottom bar** — six destinations:
  - **Files** opens the slide-out Project drawer.
  - **Recent** opens the Recent projects panel.
  - **Search** opens Find in files across the folder.
  - **Structure** lists classes and functions/methods in the active file; tap to jump.
  - **Output** runs the active file and opens the Run/Live Preview panel; tap Output again to close it.
  - **Problems** lists lint diagnostics for the active file; tap one to jump to its line.
- **Panels and sheets** — on phones, panels open as bottom sheets or full-screen dialogs; on tablets and wide screens they are centered dialogs. Close them by tapping the scrim, tapping the active bottom-bar item again, or pressing Escape with a hardware keyboard.
- **Floating Run button** — with an HTML file active on a phone, the Run button floats above the key bar. Its dropdown offers **Run app** (Live Preview), **Run current file** (an inlined snapshot preview) and **Open in browser**. It hides while the Run panel is open and when the soft keyboard is on screen.
- **Keyboard handling** — when the soft keyboard opens on a phone, the bottom bar and floating Run button hide, the viewport tracks the keyboard height, and the symbol key bar stays above the keyboard.
- **Live Preview** — the preview header shows the LIVE badge with **Stop** and **Console** buttons; console messages from the page appear in the console drawer.

### Swing GUI designer
Open a `.form.json` form file, tap **Design UI** on a `.java` file, or create a **Java Swing GUI** project to build a window visually:

- **Design tab:** tap a component in the palette to add it, or drag its grip onto the form. Drag components on the canvas to move them; use the eight handles to resize, with alignment guides snapping to edges, centers and the form bounds. The Properties panel edits the variable name, text, position and size, font, colors, enabled/visible state, tooltip, and type-specific options (items, range, selected, editable, line wrap). Delete, Duplicate, Forward and Back are one tap away; a hardware keyboard can also use arrows, Delete, Ctrl+D and Escape.
- **Actions:** buttons, check boxes, radio buttons, text fields (Enter), combo boxes, lists and sliders can run declarative actions in order: show a message dialog, set another component's text, append a line to a text area, show/hide, enable/disable, or exit the window. Actions map directly to Swing listeners in the generated Java.
- **Preview tab:** play the form interactively with real input, toggles, selection, slider movement, message dialogs and exit/restart. Preview and generated code are driven by the same form model.
- **Generated code:** `<Name>.form.json` is the source of truth and `<Name>.java` is regenerated with every edit. The Java is plain Swing with no external dependencies and runs on a computer with `javac <Name>.java` then `java <Name>`. Form width/height describe the content area; the generated `JFrame` adds space for the title bar and borders.
- **Import:** use **Import Swing .java…** in the Project drawer to convert an existing Swing window's layout into an editable `.form.json`.
- **Limits:** the in-app preview covers the declarative actions above, not hand-written Java code. Kodeku does not run Java on the phone; edit custom logic in the `.java` file and run it on a PC. If the form JSON is invalid, use **Edit as text** to repair it.

### Finding your way around
- **Go to file…** (Ctrl+P) lists every file in the workspace, filtered by name or path, with nested paths shown.
- **Find in files…** (Ctrl+Shift+F, or Replace in files with Ctrl+Shift+H) searches text across all files. Results are grouped by file; tap one to open it at the matching line. Match case and regular-expression toggles are available.
- **Replace all** in the find-in-files panel replaces every match after a confirmation showing how many matches and files will change. Unsaved edits are included, and files are saved immediately.
- **Search Everywhere** (Ctrl+Shift+P, the ⋯ button, or **Search Everywhere…** in the drawer) lists every action that applies right now — create files and projects, search, import/export, settings, theme — with keyboard hints. Type to filter, use ↑/↓ and Enter, Escape to close.
- Tooling folders (`.git`, `node_modules`, `.gradle`, `.idea`, virtualenvs, `__pycache__`) are skipped, and the walk stops at 4000 files. Files over 600 KB are not searched, and the file index is cached for 20 seconds.

### Hardware keyboards and commands
- Ctrl+S saves now, Ctrl+P opens Go to file, Ctrl+Shift+P opens Search Everywhere, Ctrl+B toggles the sidebar (or the drawer on phones), Ctrl+W closes the tab.
- Ctrl+F opens Find in file; Ctrl+Shift+F and Ctrl+Shift+H open Find and Replace in files.
- Ctrl+G opens Go to line, Ctrl+/ toggles a line comment, Alt+Up/Down moves a line and Shift+Alt+Down duplicates it.
- Escape closes the topmost panel, sheet, palette, dialog or prompt.

### Layout, key bar and accessibility
- **Phones (under 720 px):** slide-out Project drawer, bottom bar with six destinations, bottom sheets, floating Run button for HTML files, full-screen dialogs, and keyboard-aware bottom chrome. The status bar and breadcrumbs are desktop/tablet features; the header shows save status and language instead.
- **Tablets and landscape (720 px and wider):** a fixed tool window rail (Project, Find in files, Run, Design UI when available, Settings, Theme), a 250 px docked Project sidebar, breadcrumb bar and segmented status bar with cursor position, line endings, indentation, encoding and language. The header menu button or Ctrl+B hides and shows the sidebar. Touch tablets get a wider rail and 44 px touch targets; fine-pointer desktops keep the compact IDE density.
- **Key bar:** a persistent symbol key bar with language-aware punctuation, Tab, `//` comment, undo/redo and the ⚡ shortcuts key. "Editor settings… > Key bar > Customize…" lets you choose which keys appear for each language; choices are saved per language.
- **Accessibility:** screen-reader labels for the tree, tabs, key bar, dialogs and status messages, ARIA roles on sheets and dialogs, visible keyboard focus, and a **Large text** option.
- **Performance:** typing does not rebuild the whole document string on every keypress, autosave waits longer for documents over 200 KB, and workspace searches reuse a briefly cached file index.

### Inline suggestions
Half-typed code (e.g. `for (`, `def add(a, b`, `fn main(`, `<div>`, `SELECT *`) shows a faded suggestion. Tap it or press Tab (also the Tab key on the key bar) to accept. Rules live in `src/sug.mjs`, one list per language, easy to extend.

### Shortcuts (abbreviations)
Type an abbreviation (`sout`, `psvm`, `fori`, `clg`, `ifmain`, `cw`, `iferr`, `div.card`...) and the full code shows as a faded suggestion. Tap it or press Tab to accept. Eclipse and IntelliJ names both work (`sysout` and `sout`). Open the full list for the current file type from the drawer (**Shortcuts…**) or the ⚡ key above the keyboard, and tap any entry to insert it. All shortcuts live in `src/snip.mjs`.

</details>

<details>
<summary><b>Build from source and project internals</b></summary>

### Get the APK (no Android Studio needed)
1. Push this folder to a new GitHub repo and enable Actions (workflow write permissions are needed so the release job can commit the version bump).
2. Open the Actions tab and run **Build & Release APK** (it also runs on every push to `main`).
3. Download the APK from the latest GitHub Release, or grab the `kodeku-apk` archive from the workflow run artifacts.

### Automated releases and versioning
The release workflow bumps the patch version by default on every push to `main`. Start a commit subject with `feat:` (or `minor:`) for a minor bump, `major:` or include `BREAKING CHANGE` for a major bump, or run the workflow manually and choose the bump type.

The script (`scripts/release.mjs`) updates `package.json`, `package-lock.json`, `android/app/build.gradle` (`versionName` and `versionCode`), and the version/APK-size badges in `README.md`. It then commits the bump with `[skip ci]`, tags `v<version>`, and creates the GitHub Release with the APK attached and release notes generated from the commits since the previous tag.

### Build locally
1. `npm install`
2. `npm run build` bundles `src/app.js` into `www/app.js`; open/serve `www/` to preview the interface in a browser (folder access requires the Android app).
3. `npm run sync` runs the bundle and `npx cap sync android`. For Android Studio, run `npx cap open android` and press Run (or build with Gradle).

### Where things live
- `src/app.js`: editor and app logic (CodeMirror 6), header/tabs/key bar/bottom bar/sheets, project drawer, live preview, run logic, settings and hardware-keyboard shortcuts. After editing run `npm run build` (or `npm run sync` for an Android build).
- `src/lint.mjs`: raw linters for 20+ file types and the CodeMirror lint integration.
- `src/templates.js`: the 19 project templates and their starter READMEs.
- `src/swing.js`, `src/swing-render.js`, `src/designer.js`: Swing form model, Java code generator, component renderer and the designer/preview UI.
- `src/converter.mjs`: Java Swing importer (`.java` → `.form.json`).
- `src/folder.js`: Capacitor bridge to the native Storage Access Framework plugin (`android/app/src/main/java/com/pocketcode/app/FolderPlugin.java`).
- `src/snip.mjs`, `src/sug.mjs`: abbreviations and inline suggestions.
- `www/index.html`: layout, themes, inline icon sprite, and HTML structure for header/tabs/rail/drawer/sheets/run panel/bottom bar.
- `www/fonts/`: bundled Inter and JetBrains Mono font files.
- `www/app.js`: generated esbuild bundle (committed; do not edit by hand).
- `scripts/release.mjs`, `.github/workflows/build-apk.yml`: release helper and Android CI workflow.
- `docs/`: privacy policy, Play Store listing kit and screenshots (`docs/screenshots/`).
- The app starts with no files and no built-in samples. Open a folder to start; files are saved as real files in that folder. Use **Import files** to bring files in and **Share current file** to send one out.

</details>

## Key bar follows the keyboard

The symbol/Tab bar is now fixed above the on-screen keyboard (it used to sit at the bottom of the page and get covered). The activity uses `adjustResize`, Android 15+ gets an explicit keyboard inset, and the web layer also offsets the bar by the keyboard height as a fallback.
