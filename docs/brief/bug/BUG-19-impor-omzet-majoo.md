# BUG-19 · Impor omzet Majoo selalu ditolak "Format tidak cocok" (cabang `codex/bug-19`)

**Tujuan:** HRD harus bisa mengunggah berkas Detail Penjualan asli dari Majoo. Tanpa omzet, Analisa tim di Jadwal kosong.

**Cara melihat:** Head Office › HRD › Jadwal › Pengaturan jadwal › Omzet Majoo › Pilih berkas Majoo, pilih berkas Detail Penjualan asli. Sekarang hasilnya "Format tidak cocok".

**Penyebab (sudah dicek PM):** `packages/domain/src/hrd/impor-omzet-jadwal.ts` mencari label "Total Penjualan" dan "Total Transaksi" hanya di kolom A, dengan nilai di kolom B. Di berkas asli label ada di kolom K dan nilainya di kolom L.

## Butir (satu commit)
1. Cari dua label ringkasan di kolom mana pun pada baris sebelum judul kolom; nilainya sel tepat di kanan label. Susunan lama (kolom A–B) tetap diterima. Pemeriksaan lain tidak diubah.
2. Tambah tes di `packages/domain/test/jadwal-cases.mjs` dengan susunan K–L memakai data buatan. Jangan menyalin berkas asli ke repo.

## Selesai bila
- Tes susunan A–B dan K–L lulus; CI hijau. Layar tidak diubah (popup peringatan dikerjakan terpisah).

## Cara uji Owner
Sebagai HRD di Staging, unggah berkas asli satu Outlet untuk bulan lalu. Berkas terbaca tanpa "Format tidak cocok", selisih omzet dan transaksi nol, lalu bisa disimpan dan Analisa tim di Jadwal terisi.

## Tangkapan
Menyusul.
