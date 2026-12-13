# BUG-24 · Modal Ubah jam kerja: bagian Lembur tidak rapi dan tidak mengikuti model terbaru

**Tujuan:** Lembur hanya diatur di satu tempat sehingga tidak ada dua angka yang membingungkan.

Temuan uji Owner 13 Des 2026 (end-to-end Alur 1 Pengaturan, Staging, akun Owner). Peran dan istilah baru: Crew, Crew Outlet, Crew CK (Owner 13 Des, Q7 A). Brief gabungan dibuat setelah Owner bilang "selesai tes"; kartu ini tampungan, belum diluncurkan.

## Masalah
Modal punya tombol Per hari/Per jam dan isian nominal lembur. Fakta kode: rumus gaji menetapkan Outlet = per hari, CK = per jam (menit), nominalnya dari Pengaturan gaji (`tarif-gaji.ts`: `lembur_harian`, `lembur_jam`); `nominal_lembur` di jam kerja tidak dipakai rumus gaji. Isian itu menyesatkan, nominal CK tampil di dua tempat.

## Cara melihat
HRD › Jadwal › Pengaturan jadwal › Jam kerja › Ubah (Outlet dan CK).

## Hasil diminta
1. **Keputusan Owner (Q4 A):** buang tombol per hari/per jam dan isian nominal dari modal. Ganti satu baris info: Outlet "Lembur dihitung per hari. Nominal diatur di Pengaturan gaji."; CK "Lembur dihitung per jam (per menit). …". Tabel Jam kerja kolom Lembur menampilkan "Per hari"/"Per jam" saja.
2. Rapikan susunan modal (jarak antar-isian, tombol di dasar). Migrasi: kolom `mode_lembur` dan `nominal_lembur` jangan dihapus dulu; cek pemakai lain (riwayat versi, P58) sebelum mengubah skema; agent melapor pilihan teknisnya.

## Syarat sebelum jalan
Perlu mockup M4 disetujui Owner.

## Tangkapan

Tangkapan modal (memuat nominal tarif) di luar repo: `referensi-lokal/uji-alur1/` di laptop, berkas modal-ubah-jam-kerja.png.
