# BUG-30 · Penamaan Team Outlet dan CK diganti Crew, Crew Outlet, Crew CK

**Tujuan:** Satu istilah hanya punya satu arti.

Temuan uji Owner 13 Des 2026 (end-to-end Alur 1 Pengaturan, Staging, akun Owner). Peran dan istilah baru: Crew, Crew Outlet, Crew CK (Owner 13 Des, Q7 A). Brief gabungan dibuat setelah Owner bilang "selesai tes"; kartu ini tampungan, belum diluncurkan.

## Masalah
"Team Outlet" dipakai untuk dua arti: peran yang mencakup Outlet dan CK (keputusan 126, nilai database `crew`), dan kolom Outlet saja di tarif gaji. Membingungkan.

## Cara melihat
Kelola akses (dropdown Peran), HRD › Gaji › Pengaturan gaji (kolom Team Outlet/CK), dan tempat lain bernama sama.

## Hasil diminta
1. **Keputusan Owner (Q7 A):** peran = **Crew**; kolom/kelompok = **Crew Outlet** dan **Crew CK**. "Central Kitchen/CK" tetap untuk nama tempat dan modul. Database tidak diubah (sudah `crew`).
2. Ubah label tampilan di Kelola akses, Pengaturan gaji (tarif umum, per karyawan), pesan galat, dan tes. **Audit** semua kemunculan "Team Outlet" (termasuk nama ruang kerja di sidebar) dan laporkan daftar; label yang bukan soal peran/kolom tidak diubah tanpa tanya Owner.

## Tangkapan

Tangkapan dropdown Peran (memuat potongan alamat email) di luar repo: `referensi-lokal/uji-alur1/` di laptop, berkas peran-dropdown.png.
