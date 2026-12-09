# BUG-17 · Tabel di kartu ringkasan masih bertumpuk di HP

**Tujuan:** Owner ingin semua daftar di HP berbentuk tabel yang digeser ke samping, termasuk di dalam kartu ringkasan (Owner 10 Des).

**Cara melihat:** di HP (360 px) buka menu yang punya kartu ringkasan (mis. Faktur pembelian, Data Karyawan, Log produksi), buka rinciannya.

**Hasil diminta:** tabel digeser ke samping: kolom pertama beku, Status (bila ada) ke-2, Aksi menempel di kanan berupa ikon (sentuh minimal 36 px), teks panjang satu baris. Laptop tidak berubah.

**Acuan:** `apps/web/app/central-kitchen/_bersama/kartu-ringkas-bertab.tsx` (`TabelKartuRingkas`, daftar `ul` untuk HP); cek juga pemanggil yang menyusun daftar HP sendiri. Aturan: `docs/panduan/desain-kartu-ringkasan.md` butir 12. Contoh: `docs/panduan/referensi-kartu/desain-kartu-ringkasan.html` bagian HP.
