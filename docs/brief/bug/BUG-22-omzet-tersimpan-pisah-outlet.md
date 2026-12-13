# BUG-22 · Omzet harian tersimpan tercampur antar Outlet

**Tujuan:** Omzet bisa dicek per Outlet tanpa tercampur.

Temuan uji Owner 13 Des 2026 (end-to-end Alur 1 Pengaturan, Staging, akun Owner). Peran dan istilah baru: Crew, Crew Outlet, Crew CK (Owner 13 Des, Q7 A). Brief gabungan dibuat setelah Owner bilang "selesai tes"; kartu ini tampungan, belum diluncurkan.

## Masalah
Tabel Omzet harian menampilkan semua Outlet berselang-seling per tanggal, sulit dicek.

## Cara melihat
HRD › Jadwal › Pengaturan jadwal › Omzet Majoo setelah impor.

## Hasil diminta
1. **Keputusan Owner (Q2 A):** tab Outlet di atas tabel seperti tab Outlet di Jadwal (01 Loceret … 05 Caruban). Kolom: Tanggal, Abaikan, Transaksi, Omzet (kolom Outlet dibuang).
2. Tombol Abaikan tetap berlaku untuk semua Outlet pada tanggal itu; beri tulisan penjelas kecil. Pagination mengikuti aturan bersyarat dan jarak bawah BUG-20.

## Syarat sebelum jalan
Perlu mockup M2 disetujui Owner.

## Tangkapan

Tangkapan di luar repo: `referensi-lokal/uji-alur1/` di laptop, berkas omzet-tersimpan-campur-outlet.png.
