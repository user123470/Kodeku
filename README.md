# Voice Changer

1. Upload isi zip ini ke repo GitHub (root repo).
2. Tab Actions > Build APK > tunggu selesai > download artifact `VoiceChanger-debug`.
3. Install APK, buka Shizuku (start via Wireless debugging), lalu di app: Izinkan Shizuku > Setup otomatis.

## API server (Mode AI)
POST ke URL kamu, body = WAV (PCM 16-bit, mono, 44100 Hz), Content-Type audio/wav.
Balas 200 dengan WAV format sama (16-bit, mono, 44100 Hz, header 44 byte).

## Catatan
- Live: pakai headset biar tidak feedback.
- Suara di app lain: tanpa root, hasil Live hanya keluar di speaker/headset. App lain bisa
  menangkapnya lewat mic hanya kalau speaker dipakai (kualitas rendah). Mic virtual sungguhan butuh root.
