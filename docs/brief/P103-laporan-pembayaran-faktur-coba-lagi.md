# P103 · Laporan Pembayaran: Faktur bisa dibuka dan tombol coba lagi hanya saat perlu (cabang `codex/p103`)

**Tujuan:** dari Laporan Pembayaran, Finance bisa langsung membuka Faktur yang dimaksud, dan tombol kirim ulang hanya muncul saat ada yang gagal, supaya layar tidak membingungkan.

**Keputusan Owner (16 Des 2026):** LOCK P103 (balasan Owner "LOCK P101 P102 P103"); tombol "Coba lagi semua yang gagal" tampil hanya bila ada baris Gagal, di kanan judul; "Menunggu Wallet" bukan gagal (5 A); kolom Faktur: satu Faktur = nomor langsung menjadi tautan, lebih dari satu = tertulis **"3 Faktur ⌄"** yang membuka daftar nomor, masing-masing tautan (6 A); mockup sesuai (7 A); mockup boleh belum 100% pada efek kecil, **asal implementasi memakai library/kode yang sudah ada dan tidak membuat acuan tampilan baru**. Kembali dari rincian Faktur memulihkan filter dan halaman laporan (keputusan teknis Orchestrator). Agent Codex effort **high** (migrasi dan fungsi SQL), satu agent, cabang `codex/p103`, satu commit per butir, satu CI.

## Butir (urut, satu commit per butir)

### 1. Tombol "Coba lagi semua yang gagal"

- Di `apps/web/app/_finance/laporan-pembayaran.tsx` (sekitar baris 82–85) tombol sekarang selalu ada di bawah deskripsi judul dan hanya dinonaktifkan bila tidak ada yang gagal. Ubah: tombol **tampil hanya bila ada pembayaran berstatus Gagal** (`status_wallet === "gagal"` dan belum dibatalkan, seperti syarat `disabled` sekarang) dan diletakkan di **kanan judul** (sejajar judul, di HP turun rapi). **"Menunggu Wallet"** (`belum_tercatat`, `menghapus`) **tidak** dihitung gagal dan tidak memunculkan tombol.
- Hak (`bolehUlang`), dialog konfirmasi dan perilaku kirim ulang tidak berubah. Pakai `Button` dan tata letak judul yang sudah dipakai layar daftar lain (tombol kanan judul), bukan kelas baru.

### 2. Kolom Faktur bisa dibuka

- Sekarang kolom Faktur hanya teks `{n} Faktur` (`laporan-pembayaran.tsx` sekitar baris 127) dan `fin_laporan_pembayaran()` hanya mengembalikan **nomor** Faktur (`faktur: string[]`). Rincian Faktur sudah punya rute: `/central-kitchen/faktur-pembelian/?asal=bayar&id=<id Faktur>` (dipakai `head-office/pembayaran-supplier/page.tsx:108`).
- **Migrasi baru** supaya laporan membawa **id dan nomor** tiap Faktur (bentuk bebas asal kompatibel; ubah fungsi dengan `create or replace`, jangan mengubah migrasi lama). Nomor migrasi setelah migrasi terakhir di `origin/main` saat push (cek ulang sebelum push; urutan gabung diatur Orchestrator). pgTAP yang gagal sebelum dan lulus sesudahnya (id Faktur ikut, hak tidak berubah, pembayaran multi Faktur).
- Tampilan, mengikuti mockup pilihan 1:
  - **Satu Faktur:** nomornya (mis. FK-1024) menjadi tautan ke rincian Faktur.
  - **Lebih dari satu:** tertulis "3 Faktur" dengan panah kecil; diklik membuka daftar kecil (popover; HP muat di 360 px) berisi nomor-nomor Faktur, masing-masing tautan. Daftar bisa dibuka dengan keyboard, Escape menutup, fokus kembali ke pemicu.
  - Pencarian laporan tetap mencocokkan nomor Faktur.
- Rincian Faktur dibuka dengan `asal` baru (mis. `asal=laporan`) supaya tombol **Kembali** menuju Laporan Pembayaran dan **memulihkan filter, periode, pencarian dan halaman** laporan (simpan di `sessionStorage` atau parameter alamat; pilih pola yang sudah dipakai layar lain, catat di `DEV-P103.md`).
- **Hak akses:** periksa peran mana yang boleh membuka rincian Faktur (`central-kitchen/faktur-pembelian`). Peran yang melihat Laporan Pembayaran tetapi tidak boleh membuka rincian (mis. Purchasing, bila ternyata begitu) melihat nomor biasa, **bukan tautan yang berujung galat**. Tulis tabel peran di `DEV-P103.md`; jangan memperluas hak. Bila butuh keputusan bisnis, berhenti dan tanya Orchestrator di jawaban akhir.

## Wilayah berkas

`apps/web/app/_finance/laporan-pembayaran.tsx`, migrasi baru untuk `fin_laporan_pembayaran`, tes pgTAP, tes Playwright terkait, tombol Kembali di `central-kitchen/faktur-pembelian/` bila perlu, `docs/panduan/design-system/` (sel Faktur dengan beberapa dokumen; catat sebagai **draf**, bukan standar), `docs/modul/finance/DEV-P103.md`, `docs/modul/finance/QA-P103.md`.

## Di luar lingkup

Isi halaman rincian Faktur, logika kirim ulang ke Wallet, kolom dan filter lain di laporan, kotak kuning dan Pengaturan Wallet (tugas P102), Production, Staging dan data.

## Dependensi

Tidak ada. Menyentuh `apps/` dan database, jadi peninjau kedua wajib sebelum gabung.

## Aturan UI dan Design hub

- Tabel tetap `TabelCK`; HP melebar ke samping (kolom pertama beku, Status kolom ke-2, Aksi kanan); satu hasil aksi satu pesan; pagination hanya bila baris melebihi ukuran halaman terkecil. Sertakan **bukti pagination** (data sintetis 25/26/117, laptop 1280×720 dan HP 360) karena daftar berubah, termasuk popover Faktur di baris terakhir (tidak terpotong, terjangkau).
- Tes Playwright yang gagal sebelum perubahan dan lulus sesudahnya: tombol hanya saat ada Gagal (dan tidak untuk Menunggu Wallet), tautan satu Faktur, popover beberapa Faktur, Kembali memulihkan filter.

## Cara uji Owner

1. Buka Laporan Pembayaran (data uji Staging) dengan satu pembayaran Gagal: tombol "Coba lagi semua yang gagal" ada di kanan judul. Tanpa yang Gagal (hanya Menunggu Wallet/Tercatat): tombol tidak ada.
2. Klik nomor Faktur pada pembayaran dengan satu Faktur: rincian Faktur terbuka. Klik "3 Faktur" pada pembayaran multi Faktur: daftar nomor muncul, klik salah satu.
3. Klik Kembali: laporan kembali dengan filter dan halaman semula.
4. Cek di laptop dan HP, dan sebagai Finance serta Purchasing.

## Mockup

Disetujui Owner 16 Des 2026 (5 A, 6 A, 7 A). Data contoh fiktif. Mockup boleh belum 100% pada efek kecil; **kode aktif dan Design hub yang menang bila beda**.

[![Laporan dengan yang gagal laptop](../modul/finance/referensi-mockup/p103/laporan-ada-gagal-laptop-terang.png)](../modul/finance/referensi-mockup/p103/laporan-ada-gagal-laptop-terang.png)
[![Laporan tanpa yang gagal laptop](../modul/finance/referensi-mockup/p103/laporan-tanpa-gagal-laptop-terang.png)](../modul/finance/referensi-mockup/p103/laporan-tanpa-gagal-laptop-terang.png)
[![Dua opsi Faktur (opsi 1 dipilih)](../modul/finance/referensi-mockup/p103/opsi-faktur-laptop-terang.png)](../modul/finance/referensi-mockup/p103/opsi-faktur-laptop-terang.png)
[![Laporan HP](../modul/finance/referensi-mockup/p103/laporan-ada-gagal-hp-terang.png)](../modul/finance/referensi-mockup/p103/laporan-ada-gagal-hp-terang.png)

**File sumber HTML:** [laporan-pembayaran.html](../modul/finance/referensi-mockup/p103/laporan-pembayaran.html) (GitHub hanya menampilkan kode sumbernya; unduh untuk melihat, `?gagal=tidak` untuk keadaan tanpa yang gagal; tautan ke layar lain di berkas itu tidak ikut disalin). Opsi 2 pada gambar "Dua opsi Faktur" **tidak dipilih**; kerjakan opsi 1.

## Selesai bila

Tombol hanya muncul saat ada Gagal, di kanan judul; nomor Faktur bisa dibuka (satu langsung, banyak lewat daftar) tanpa tautan berujung galat bagi peran yang tak berhak; Kembali memulihkan filter dan halaman; migrasi baru + pgTAP; `DEV-P103.md` dan `QA-P103.md` terisi (tabel peran, bukti per layar, terbukti vs dugaan); design hub diperbarui (draf); CI cabang hijau; di-push ke `codex/p103`.
