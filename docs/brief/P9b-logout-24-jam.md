# P9b — Logout otomatis setelah 24 jam tidak dipakai

> Dibuat PM 29 Nov 2026 (owner 1 B, 2 B). Dasar: PRD 200. Satu agent (C#2), cabang `codex/p9b` (`.worktrees/p4`, jalur 2) dari `origin/main` terbaru.
> Wilayah: `apps/web/app/masuk/**`, `apps/web/app/_kerangka/**` (hanya bagian sesi), `packages/db/src/**` bila perlu, `tests/p9b-*`.

## Aturan
1. Aplikasi mencatat **waktu aktivitas terakhir** per perangkat (mis. `localStorage`, dibaca dengan try/catch). Aktivitas = ketukan, ketikan, gulir, atau layar dibuka/kembali terlihat. Pencatatan dibatasi (mis. paling sering sekali per menit) supaya ringan.
2. **Saat aplikasi dibuka atau tab kembali terlihat**: bila aktivitas terakhir > 24 jam lalu → `signOut` (lokal), arahkan ke `/masuk/` dengan pesan "Sesi berakhir karena tidak dipakai 24 jam. Silakan masuk lagi."
3. **Tab yang dibiarkan terbuka** tanpa aktivitas 24 jam juga dikeluarkan (pengecekan berkala ringan, mis. tiap 5 menit, atau timer sampai batas).
4. Batas 24 jam satu konstanta di satu tempat. Tes memakai jam palsu, tidak menunggu sungguhan.
5. Login baru mengatur ulang waktu aktivitas. Logout di satu tab berlaku untuk semua tab perangkat itu (perilaku Supabase).
6. Tidak mengubah pengaturan Supabase (paket gratis). Menonaktifkan akses di menu Pengguna tetap langsung berlaku seperti sekarang.
7. Pesan di halaman Masuk mengikuti pola pesan yang sudah ada di halaman itu (aturan AGENTS.md "Contoh dulu sebelum menata"); sebut contohnya di DEV.

## Kriteria selesai
- Tes: aktivitas 23 j 59 m → tetap login; 24 j 1 m → keluar + pesan tampil; tab terbuka diam 24 j → keluar; ada aktivitas → waktu diperbarui; `localStorage` ditolak → aplikasi tetap jalan (tanpa logout otomatis, tidak error).
- 360 + 1280 lolos, WebKit lewat CI. DEV-P9b dan QA-P9b (`docs/modul/platform/` atau `produksi-ck/`, ikuti letak DEV login P1). Commit, push, lapor singkat.
