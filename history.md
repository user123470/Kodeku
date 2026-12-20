# history.md: Kodeku / Kodeku

Catatan untuk lanjut di akun Claude lain kalau token habis.

## Konteks
Kevin ngoding dari HP, bahasa Indonesia. Dia mengunggah PocketIDE-main.zip (app Android "Kodeku": Capacitor + CodeMirror 6, UI ala IntelliJ) dan minta diimprovisasi. Fitur yang dia mau dari awal: deploy GitHub, live preview, auto benerin kode, tombol syntax + Tab di atas keyboard, AI nyambung ke proyek, saran sisa kode lewat Tab.

## Sudah ada sejak awal
Live preview, bar simbol + Tab, lint real-time, saran kode berbasis aturan (`src/sug.mjs`), 19 template, CI build APK (`.github/workflows/build-apk.yml`).

## Yang ditambahkan sesi ini
- `src/assistant.js` (modul baru): AI chat, Fix with AI + diff, saran AI inline (ghost text), Push to GitHub (Git Data API), pengaturan AI & GitHub
- `src/app.js`: efek `setGhost` di `sgF`, tombol Tab hardware kini menerima saran (bug lama `view.execCommand` dibetulkan), AI commands di palette, tombol Fix di Problems, `initAssistant(...)` di akhir file
- `www/index.html`: tombol AI di header, dua tombol di drawer, ikon chat
- `capacitor.config.json`: `CapacitorHttp` aktif (tanpa batas CORS)
- README: bagian "AI assistant and GitHub"

## Sesi lanjutan
- Nama aplikasi diganti jadi **Kodeku** (nama tampilan, README, workflow/APK `kodeku-v<versi>.apk`). `applicationId` tetap `com.pocketcode.app` supaya update tidak putus.
- Kartu/menu **GitHub…**: kalau belum terhubung, muncul layar connect (buka halaman token GitHub, tempel token, diverifikasi lewat GET /user), lalu pilih/buat repo dan push. Kartu **AI Assistant** juga ada di home.
- Key bar sekarang `position:fixed` di atas keyboard (sebelumnya tertutup keyboard). Perbaikan: `windowSoftInputMode=adjustResize`, inset IME untuk Android 15+ di `MainActivity.java`, dan variabel CSS `--kbh` dari `visualViewport`.

## Verifikasi
`npm run build` lolos; helper murni dan alur push (fetch palsu) lolos tes. BELUM dites di perangkat Android dan belum dikompilasi lewat Gradle di sini; build asli terjadi di GitHub Actions.

## Ide berikutnya
- Terjemahan UI ke Indonesia
- Pull/clone dari GitHub, bukan hanya push
- Login GitHub via device flow
- AI membaca error dari console Live Preview
- Hapus peringatan duplikat key `clear` di `src/app.js` (sekitar baris 641 dan 662)

## Cara lanjut di akun lain
Upload zip ini ke chat baru, lalu kirim: "Baca history.md dan README.md proyek Kodeku ini, lalu lanjutkan dari Ide berikutnya. Jawab dalam bahasa Indonesia."
