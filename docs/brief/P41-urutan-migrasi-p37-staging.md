# P41 — Urutan migrasi P37 supaya bisa naik ke Staging

> Tugas teknis (Owner 10 Des: tugas teknis boleh diluncurkan PM). Agent C#1, cabang `codex/p41` dari `main` `cf152f4a`.

**Tujuan:** P37 sudah digabung ke `main`, tetapi tabel dan fungsinya belum ada di Staging, jadi Owner belum bisa mengetes Pengajuan dan Kompensasi. Workflow "Migrasi ssn-staging" #48476910556 gagal: `supabase db push` menolak `20261210001000_hrd_pengajuan_m2.sql` dan `20261210001100_hrd_wallet_kompensasi.sql` karena jamnya lebih awal dari migrasi terakhir yang sudah terpasang di Staging (`20261210002300_ck_saldo_izin_sekali.sql` dari P36). Selama dua berkas ini belum diurutkan ulang, migrasi Staging berikutnya (P39, P38) ikut gagal.

## Lingkup

1. Ganti nama kedua berkas dengan `git mv` ke jam setelah `20261210002300` dan sebelum `20261210003000`, mis. `20261210002400_hrd_pengajuan_m2.sql` dan `20261210002500_hrd_wallet_kompensasi.sql`. **Isi berkas tidak diubah.**
2. Pastikan tidak ada migrasi lain di antara keduanya dan migrasi yang lebih baru yang bergantung pada urutan lama. P37 tidak bergantung pada P36 dan sebaliknya. Cek `20261210004000_ck_daftar_izin_sekali.sql` (P39), yang mengganti view `ck_faktur`: apakah ia menyentuh objek P37?
3. Perbarui rujukan nama berkas di `docs/modul/hrd/DEV-P37.md` dan `docs/brief/P35-P38-aturan-bersama.md`. Tambahkan aturan singkat di brief bersama itu: jam migrasi cabang baru harus lebih besar dari migrasi terakhir di `main` saat cabang akan digabung.
4. Uji dari database kosong: `supabase db reset` lalu seluruh tes SQL (`supabase test db`) lulus.

## Batas berkas

Hanya `supabase/migrations/` (ganti nama saja), `docs/`, dan bila perlu `docs/modul/platform/DEV-P41.md`. Tidak menyentuh `apps/`, `tests/`, atau isi SQL.

## Kriteria selesai

- Dua berkas berganti nama, isinya identik (`git diff -M --stat` menunjukkan rename 100%).
- `supabase db reset` dan `supabase test db` lulus.
- Push `codex/p41` (`git push -u origin codex/p41`). Laporan akhir: baris pertama SELESAI/TANYA/TERHALANG, commit, tes yang dijalankan.
