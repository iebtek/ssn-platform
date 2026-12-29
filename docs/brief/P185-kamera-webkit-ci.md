# P185 · Koreksi kamera tiruan WebKit CI

**Tujuan:** menghentikan kegagalan berulang kamera tiruan pada WebKit CI tanpa menambah retry, memperpanjang timeout, melemahkan asersi, atau mengubah aplikasi.

## Bukti pemicu

- P183 sudah digabung ke `main` pada `623ac2bc`.
- CI `main` `#52414727320` gagal pada `WebKit (2/3)`, job `162135247544`.
- `tests/p46-absen.spec.ts:427` gagal pada percobaan 1 dan Retry #1 di `selfie()` (`tests/p46-absen.spec.ts:135`): video kamera tiruan tidak mulai memutar bingkai dalam 5 detik.
- Kasus P104 pada baris 504 dan 544 gagal pada percobaan awal tetapi lolos retry; ini tetap dicatat sebagai sinyal ketidakstabilan.
- P183 lulus uji lokal, tetapi pemicu ini belum berhasil direproduksi di macOS lokal.

## Yang dibuat

1. Diagnosis terarah pada perbedaan WebKit CI dan uji lokal, tanpa mengubah aplikasi, Staging, atau Prod.
2. Jika akar masalah terbukti, perbaikan test-only yang menjaga asersi dan batas waktu yang ada.
3. Uji terarah pada P46/P104 WebKit 360 dan Chromium 360 sesuai lingkungan yang tersedia.
4. DEV/QA yang menjelaskan akar, bukti, batas verifikasi, dan hasil sebelum/sesudah.

## Tidak termasuk

- Tidak menambah retry, skip, timeout, atau melonggarkan asersi.
- Tidak mengubah aplikasi `apps/`, Supabase, migrasi, RLS, data Staging/Prod, atau workflow untuk menyembunyikan kegagalan.
- Tidak mengulang workflow P179.
- Tidak menjanjikan lulus CI penuh dari uji lokal saja.

## Keputusan Owner yang dipakai

Owner meminta melanjutkan perbaikan kamera WebKit CI setelah CI `main` gagal dua kali pada tes kamera yang sama. Mandat teknis berlaku untuk tugas koreksi ini.

## Dependensi

- Baseline: `main` `623ac2bc`.
- P183 sudah menjadi baseline, bukan cabang untuk ditimpa.
- CI cabang wajib dijalankan pada SHA baru; penggabungan tetap menunggu gerbang resmi dan CI `main` hijau.

## Cara uji Owner

Owner tidak menjalankan aksi aplikasi untuk tugas ini. Orchestrator memeriksa diff, laporan DEV/QA, CI cabang pada SHA tepat, dan CI `main` sesudah penggabungan bila gerbang lengkap.

## Aturan setelah di-lock

Luncurkan satu worker di cabang `codex/p185` setelah kartu panel tersedia. Worker boleh mendiagnosis dan memperbaiki test-only; bila akar belum terbukti, worker harus berhenti pada laporan bukti tanpa perubahan tambahan. Maksimal dua koreksi untuk tugas ini.
