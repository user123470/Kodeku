# Pocket Code - Native Android App

This is the native Android version of Pocket Code - a lightweight code editor for Android phones.

## Features

- **Project Folder Browser**: Open any folder on your Android device using the Storage Access Framework
- **Code Editor**: Syntax-highlighted editor with syntax support for JavaScript, TypeScript, HTML, CSS, JSON, Python, and more
- **File Operations**: Create, edit, rename, delete files and folders
- **Run Support**: Run JavaScript, Python, HTML files with output display
- **Theme Support**: Darcula dark theme and IntelliJ Light theme
- **Key Bar**: Quick symbol keys for coding

## Requirements

- Android 5.1+ (API 21+)
- Android Studio or Gradle command line
- Java 17 or later

## Build

```bash
cd native-app
./gradlew assembleDebug
```

The APK will be at `app/build/outputs/apk/debug/app-debug.apk`

## Project Structure

```
native-app/
├── app/
│   ├── src/main/
│   │   ├── java/com/pocketcode/app/
│   │   │   ├── MainActivity.kt       # Main activity with editor logic
│   │   │   ├── RunDialog.kt          # Run output dialog
│   │   │   └── SyntaxHighlighter.kt  # Syntax highlighting
│   │   ├── res/
│   │   │   ├── layout/               # XML layouts
│   │   │   ├── drawable/             # App icons
│   │   │   ├── values/               # Colors, strings, dimensions, themes
│   │   │   └── xml/                  # File provider config
│   │   └── AndroidManifest.xml
│   └── build.gradle
├── build.gradle
├── settings.gradle
├── gradle.properties
├── gradlew / gradlew.bat
└── gradle/wrapper/
```

## Roadmap

- [x] Project folder browser with SAF
- [x] Code editor with syntax highlighting
- [x] File create/delete
- [x] Theme switching (dark/light)
- [ ] JavaScript execution
- [ ] Python execution
- [ ] HTML preview
- [ ] Swing GUI designer
- [ ] Search across files
- [ ] Git integration

## License

MIT License