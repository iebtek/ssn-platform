# BUG-23 · Pemilih bulan di Pengaturan jadwal terlalu panjang ke bawah

**Tujuan:** Memilih bulan cepat tanpa daftar panjang.

Temuan uji Owner 13 Des 2026 (end-to-end Alur 1 Pengaturan, Staging, akun Owner). Peran dan istilah baru: Crew, Crew Outlet, Crew CK (Owner 13 Des, Q7 A). Brief gabungan dibuat setelah Owner bilang "selesai tes"; kartu ini tampungan, belum diluncurkan.

## Masalah
Dropdown bulan memuat 24 bulan sekaligus dan memanjang ke bawah.

## Cara melihat
HRD › Jadwal › Pengaturan jadwal, klik pemilih bulan di kiri atas.

## Hasil diminta
1. **Keputusan Owner (Q3 A):** popup kisi 12 bulan (3×4) dengan panah ganti tahun; bulan terpilih ditandai; bulan di luar rentang (di luar 2026–2027) nonaktif. Tombol pemicu tetap.
2. Periksa menu lain yang memakai `useBulanJadwal`/pemilih bulan serupa dan seragamkan bila wajar.

## Syarat sebelum jalan
Perlu mockup M3 disetujui Owner.

## Tangkapan
![pemilih bulan panjang](../../modul/hrd/referensi-kumpulan-bug/uji-alur1-13des/pemilih-bulan-panjang.png)
*pemilih bulan panjang*
