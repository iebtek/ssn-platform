# P176-F-STAGING-FIX · Perbaikan workflow migrasi Staging

**Tujuan:** membuat workflow Migrasi Staging dapat menerapkan seluruh migration yang sudah ada ketika cabang fitur masuk ke `main` tidak berurutan dengan catatan migration remote, sehingga P176-F bisa diverifikasi di Staging tanpa mengubah kode aplikasi atau data asli.

## Yang dibuat

- Ubah hanya `.github/workflows/staging.yml` agar langkah `supabase db push` memakai opsi resmi yang diperlukan untuk migration lama yang belum tercatat di remote (`--include-all`).
- Jalankan pemeriksaan YAML/diff, CI pada SHA tepat, dan verifikasi job Migrasi Staging.
- Bila CI/Migrasi masih gagal, baca log lengkap dan laporkan akar masalah; jangan menebak koreksi kedua.

## Tidak termasuk

- Tidak mengubah `apps/`, `packages/`, `supabase/migrations/`, RPC, RLS, aturan bisnis, UI, hak akses aplikasi, akun/kunci, `.env`, data asli, Staging secara manual, atau Production.
- Tidak menjalankan `--include-all` langsung terhadap database dari laptop; hanya workflow resmi GitHub Actions yang boleh memakainya.
- Tidak menggabungkan branch atau merilis Production.

## Keputusan Owner yang dipakai

- Owner menyetujui `1 A` pada 30 Desember 2026: buat kartu `P176-F-STAGING-FIX` dan luncurkan C#2 untuk perbaikan workflow Migrasi Staging.
- Night Mode v3 aktif; mandat teknis berlaku hanya untuk dukungan P176-F yang tertulis di brief ini.

## Cara uji Owner/Orchestrator

1. `git diff --check` bersih dan hanya workflow/brief/administrasi yang berubah.
2. CI branch hijau pada SHA tepat.
3. Workflow `Migrasi ssn-staging` sukses pada `main` setelah gabung resmi P176-F.
4. Tidak ada tindakan manual terhadap data Staging atau Production.

## Aturan setelah di-lock

C#2 membuat commit dan push ke cabang tugas, memeriksa metadata Git noreply, lalu melaporkan SHA dan hasil uji. C#2 tidak memicu CI sendiri; Orchestrator memicu CI setelah push. Jika koreksi workflow pertama gagal, lakukan diagnosis baca-saja sebelum koreksi berikutnya.
