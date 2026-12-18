# BUG-74 · Data absen freelance hanya untuk HRD/Owner di Head Office

**Status:** Draf · belum Lock (18 Des 2026). **Modul:** HRD / database. **Asal:** temuan uji (#573). Pasangan tampilan: BUG-73.

**Tujuan:** Crew tidak menerima data absen freelance (status, jam masuk, jam pulang) dari server; menyembunyikan kolom di tampilan saja tidak cukup.

## Temuan Owner
"Data absen freelance hanya bisa dilihat dari sisi HRD di menu HO, bukan di menu Crew."

## Keputusan
Server hanya mengirim ke Crew data yang dibutuhkan untuk memilih orang dan aksi sah: `id, nama, outlet_daftar_id, outlet_daftar, tanggal_daftar, aksi, shift_id`. `status`, `masuk`, `pulang` tidak dikirim ke Crew. Owner (superadmin) dan HRD tetap melihat data lengkap di Head Office; hak yang sudah berlaku tidak dikurangi.

## Acuan kode (`origin/main` 2550aa2d)
- `supabase/migrations/20261221010603_hrd_owner_absen_dan_antrean.sql:188` (`public.hrd_cari_freelance()` mengirim `status`, `masuk`, `pulang`); versi lama di `20261214005100`, `...5101`, `...5103`.
- Pemakai: `apps/web/app/outlet/freelance/data.ts` (`bacaFreelance`, `FreelanceTerdaftar`) dan tampilan Crew di BUG-73. Periksa apakah `head-office/freelance/page.tsx` memakai RPC yang sama atau yang lain; jangan memutus HO.
- `hrd_catat_freelance` mengembalikan `HasilFreelance` (termasuk status) untuk layar "Freelance tercatat" setelah aksi sendiri: tetap, kecuali audit menemukan kebocoran data orang lain.

## Hasil diminta
1. Migrasi baru (nomor di atas migrasi terakhir di `main`, urut, tanpa mengedit migrasi lama) yang membedakan peran: Crew/peran outlet tanpa `status/masuk/pulang`; HO (Owner, HRD) tetap penuh bila memakai RPC ini. Pertahankan `aksi` dan `shift_id`.
2. Perbarui tipe `FreelanceTerdaftar` dan semua pemakai di `apps/`; audit seluruh pemakai RPC (`git grep hrd_cari_freelance`).
3. Tes pgTAP: Crew tidak menerima kunci `status/masuk/pulang`; HO tetap menerima; peran tanpa hak ditolak sesuai aturan sekarang. Tes e2e BUG-73 tetap hijau.

## Tidak termasuk
Mengubah hak akses halaman HO, RLS tabel lain, data historis, tarif/jam dibayar.

## Cara uji Owner
Masuk sebagai Crew: Freelance tidak menampilkan status, jam masuk, atau jam pulang (cek juga lewat pengujian teknis QA, bukan hanya tampilan). Masuk sebagai Owner atau HRD: menu Head Office → Freelance tetap menampilkan data absen lengkap.

## Dependensi dan bukti
Bersama BUG-73. Perubahan database: migrasi urut, tes pgTAP, peninjau kedua aplikasi/DB wajib, bukti CI.
