# history.md: Kodein

Catatan agar proyek bisa dilanjutkan di akun Claude lain kalau token habis.

## Ringkasan
Kodein = aplikasi Android (APK) untuk ngoding dari HP. Pemilik: Kevin, bahasa Indonesia, maunya UI simpel. Versi 0.1 hanya HTML; Kevin minta APK sungguhan, jadi v0.2 membungkusnya jadi proyek Android.

## Struktur (v0.2)
- `app/build.gradle`, `build.gradle`, `settings.gradle`: proyek Gradle (AGP 8.5.2, compileSdk 34, minSdk 24, tanpa dependency androidx)
- `app/src/main/java/app/kodein/MainActivity.java`: WebView layar penuh, memuat `file:///android_asset/app/index.html`
- `app/src/main/assets/app/index.html`: seluruh aplikasi editor (HTML+CSS+JS satu file)
- `app/src/main/res/drawable/ic_launcher.xml`: ikon vector (huruf K kuning)
- `.github/workflows/build-apk.yml`: build `gradle assembleDebug` (Gradle 8.7, JDK 17) lalu publish `Kodein.apk` ke Release tag `latest`
- `docs/index.html`: website pengenalan (tombol Unduh APK mengarah ke Releases/latest, dihitung dari URL github.io)

## Permintaan Kevin (7 fitur)
1 Deploy GitHub, 2 Live preview, 3 Auto benerin kode, 4 Tombol syntax di atas keyboard, 5 AI tersambung ke proyek, 6 Tombol Tab di bar keyboard, 7 Saran sisa kode via Tab. Plus website pengenalan, zip untuk upload GitHub, dan history ini.

## Status
- Ke-7 fitur ada di `index.html` aplikasi (lihat sebagian cara kerja: preview = iframe srcdoc dengan CSS/JS di-inline; deploy = GitHub Contents API; AI = endpoint `/chat/completions` format OpenAI, key dari Setelan; data di localStorage)
- Proyek Android BELUM pernah dikompilasi di sandbox Claude (tidak ada akses ke SDK/Gradle). Build pertama terjadi di GitHub Actions. Kalau gagal, kirim log error ke Claude.
- APK yang dihasilkan adalah debug-signed (bisa diinstall, bukan untuk Play Store)

## Ide berikutnya
- Syntax highlighting, auto-indent, auto-close tag
- Panel console untuk error preview
- Banyak proyek, ekspor/impor zip, buka file dari penyimpanan HP (butuh file chooser native)
- Release signing dengan keystore sendiri
- Login GitHub (OAuth) menggantikan token manual

## Cara lanjut di akun lain
Upload zip proyek ke chat baru lalu kirim:

> Ini proyek Kodein (aplikasi Android editor kode milik saya). Baca history.md dan file di dalamnya, lalu lanjutkan dari bagian "Ide berikutnya". Jawab dalam bahasa Indonesia, UI harus simpel.
