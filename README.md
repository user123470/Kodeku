# Kodein (Android)

Aplikasi Android asli (APK) berisi editor kode: live preview, bar simbol + Tab, saran kode, AI, dan deploy ke GitHub.

- `app/`       : proyek Android (WebView memuat `app/src/main/assets/app/index.html`)
- `.github/workflows/build-apk.yml` : build APK otomatis di GitHub Actions
- `docs/`      : website pengenalan (aktifkan GitHub Pages, folder /docs)
- `history.md` : catatan proyek untuk lanjut di akun lain

## Cara dapat APK
1. Upload semua isi folder ini ke repo GitHub (termasuk folder `.github`).
2. Buka tab Actions, tunggu "Build APK" hijau (sekitar 3-6 menit).
3. Buka Releases, unduh `Kodein.apk`, install di HP.

Kalau folder `.github` tidak ikut ke-upload: di GitHub pilih Add file > Create new file, nama file `.github/workflows/build-apk.yml`, lalu tempel isi file itu.
