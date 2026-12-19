# Pocket Code — Privacy Policy

**Effective date:** December 2026  
**App:** Pocket Code (package `com.pocketcode.app`)  
**Developer:** AlmarezIT

## Introduction

Pocket Code ("we", "our", "the app") is a code editor for Android. This privacy policy explains what information we collect, how we use it, and your choices. In short: **we collect no personal data, we have no accounts, we run no analytics, and we show no ads.**

## Information we collect

Pocket Code does **not** collect, store, or transmit any personal data about you or your device. There is no sign-up, no login, and no user account.

The only data the app ever touches is the source code and project files **you choose to open**, and those files stay on your device:

- When you use "Open folder…", the app reads and writes files directly in that folder through Android's Storage Access Framework. Files are edited in place — they are never copied into the app's private sandbox and never uploaded anywhere.
- The app remembers which folder you last opened so it can reopen it on launch. That preference is stored locally on your device (Android `SharedPreferences`) and is never sent off the device.
- Editor settings (theme, font size, tab size, key bar customization) are stored locally on your device.

## Network access

Pocket Code declares the `INTERNET` permission for one reason only:

- **HTML/JavaScript preview.** When you preview an HTML page, it may load remote resources (images, scripts, stylesheets) referenced in your code, exactly as a browser would. Those requests are made by the preview WebView, not by the app itself, and we do not see or log them.

The app's interface fonts (Inter and JetBrains Mono) are bundled inside the app and loaded locally, so the UI makes no network requests of its own. Apart from previews loading resources referenced in your code, Pocket Code sends no telemetry and contacts no server.

## Sharing and exporting

The only data that ever leaves the app is what **you explicitly choose** to share or export:

- "Share current file" creates a temporary copy of the open file and hands it to Android's share sheet.
- "Export zip" packages your whole project into a zip and hands it to the share sheet.

You control the destination in each case.

## Children

Pocket Code is not directed at children under 13 and does not knowingly collect any personal data from anyone.

## Your rights

Because we collect no personal data, there is nothing to access, correct, or delete on our side. All your files remain on your device; to delete them, delete the files or the folder using your file manager or the app's delete commands.

## Changes to this policy

We may update this policy from time to time. The current version is always available in the app's repository under `docs/PRIVACY.md`.

## Contact

If you have questions about this privacy policy, contact the developer through the app's GitHub repository.
