# BUG-27 · Kartu ringkasan harus selalu tertutup saat halaman dibuka

**Tujuan:** Halaman dibuka dalam keadaan ringkas dan konsisten.

Temuan uji Owner 13 Des 2026 (end-to-end Alur 1 Pengaturan, Staging, akun Owner). Peran dan istilah baru: Crew, Crew Outlet, Crew CK (Owner 13 Des, Q7 A). Brief gabungan dibuat setelah Owner bilang "selesai tes"; kartu ini tampungan, belum diluncurkan.

## Masalah
Kartu Analisa kebutuhan tim di Jadwal tampil terbuka. Aturan lama: "awalnya tertutup dan pilihan diingat" (kunci `p49-analisa-<outlet>`), jadi pilihan terakhir Owner membuatnya terbuka.

## Cara melihat
HRD › Jadwal; buka kartu Analisa kebutuhan tim, pindah halaman, kembali.

## Hasil diminta
1. **Keputusan Owner (Q6 A):** semua kartu ringkasan selalu tertutup setiap halaman dibuka, tidak mengingat pilihan. Berlaku untuk semua kartu (`KartuRingkas*`).
2. Perbarui `docs/panduan/desain-kartu-ringkasan.md` (butir 4), halaman contoh, dan design system hub; sesuaikan tes yang menguji ingatan pilihan.

## Tangkapan

Tangkapan Analisa terbuka (memuat rata-rata omzet) di luar repo: `referensi-lokal/uji-alur1/` di laptop, berkas jadwal-analisa-terbuka.png.
