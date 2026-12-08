# Desain kartu ringkasan (wajib untuk semua menu)

> Owner 8 Des 2026. Acuan tunggal: kartu di **Faktur Pembelian** (tab "PO belum difakturkan").
> Gambar: `docs/modul/hrd/referensi-revisi-p22/1-kartu-faktur-tertutup.png` dan `2-tabel-faktur-dibuka.png`.

Berlaku untuk kartu ringkasan di atas daftar, bertab maupun tidak.

## Komponen
- Isi panel: `apps/web/app/central-kitchen/_bersama/kartu-ringkas-hari-ini.tsx` (`KartuRingkasHariIni`).
- Bertab, tabel di dalam kartu, tautan aksi, dan catatan bawah: `apps/web/app/central-kitchen/_bersama/kartu-ringkas-bertab.tsx` (dibuat di P22b).
- Menu **tidak boleh** menyusun tab, pembungkus, tabel, label status, atau catatan sendiri. Kurang fitur: tambahkan di komponen bersama.

## Aturan
1. **Latar:** putih (`bg-card`) dari baris tab sampai bawah, di semua tab, sama seperti tab "PO belum difakturkan". Tidak boleh ada bagian yang tampak pink. Panel di dalamnya tanpa garis atau bayangan sendiri.
2. **Tertutup:** hanya tab, judul, angka, bilah, dan legenda. Peringatan atau catatan apa pun baru tampil saat kartu dibuka.
3. **Catatan bawah:** di bawah tabel, ikon i + teks abu + titik + tautan merah. Tidak memakai kotak kuning.
4. **Tabel:** judul kolom abu, judul kolom Aksi disembunyikan (tetap terbaca pembaca layar), tinggi baris seragam, tinggi maksimal dengan gulir, tanpa pagination.
5. **Status:** label berwarna + ikon dari komponen bersama (`_bersama/status.tsx`).
6. **Aksi:** teks merah tanpa kotak, boleh dengan ikon kecil (contoh "+ Buat faktur").
7. **Tanggal:** pendek, "30 Nov". Tahun ditulis hanya bila bukan tahun berjalan.
8. **Kosong:** angka 0, bilah abu penuh, legenda tetap di tempat yang sama, kartu tidak bisa dibuka, tanpa kalimat ucapan tambahan. Kartu tidak bertab yang sudah memakai teks kosong sendiri (mis. "Semua PO sudah difakturkan") tetap seperti sekarang.
9. **HP 360 px:** daftar kartu kecil seperti Faktur; label tab pendek.

## Cek sebelum siap uji
Tangkapan 1280 px dan 360 px, tertutup dan dibuka, **berdampingan dengan kartu Faktur Pembelian**, dicantumkan di berkas QA. PM memeriksanya sebelum menyatakan siap uji.
