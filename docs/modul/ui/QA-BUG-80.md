# QA-BUG-80

## Kriteria

| Kriteria | Hasil | Bukti |
| --- | --- | --- |
| Popup bisa dihapus memiliki judul jenis dan dl identitas | Diuji dengan respons tiruan | DialogHapus dan tests/bug-80-popup-hapus.spec.ts |
| Popup ditolak memiliki judul penolakan, penyebab muted, dan Tutup | Diuji dengan respons tiruan | DialogHapus, IsiPemakaian, tes BUG-80 |
| Tautan stok, PO, dan Faktur memakai rute yang sudah ada | Lulus statis | tautanPemakaian dan parser pemakaian bersama |
| Hapus dari detail Bahan Baku dan Supplier | Sebagian diuji | Supplier berhasil dan ditolak. Bahan Baku ditolak dan isian bertahan. Berhasil dari detail Bahan Baku menunggu tes data di CI. |
| Purchasing tidak mendapat Hapus | Diuji dengan respons tiruan | Purchasing pada daftar dan detail kedua menu. |
| Hub mendokumentasikan ukuran, tema, laptop, HP, dan pemakai | Lulus | Bagian popup-hapus di Design Hub |

## Bukti yang dijalankan

- `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `pnpm build` lulus. ESLint melaporkan tiga peringatan lama tanpa galat. Build bukti layar memakai konfigurasi sintetis.
- Supabase jalur 3 mati. Perintah tes cepat berhenti pada pemeriksaan status Supabase. Playwright dijalankan langsung pada build statis dengan respons dari `page.route`. Delapan skenario lulus di masing-masing profil Chromium HP, Chromium laptop, dan WebKit HP.

## Perbandingan dengan mockup Owner

- Kepala. Judul menempel kiri, X di kanan, dan garis pemisah terlihat seperti mockup. Di HP, judul penolakan membungkus menjadi dua baris. Tangkapan laptop memakai tinggi 720 px sesuai koreksi, sedangkan gambar acuan lebih tinggi.
- Identitas. Nama dan SKU tetap dua kolom di tiap ukuran. Label dan nilai Nama sama-sama tebal sesuai koreksi. Pada mockup hanya nilai Nama yang tebal.
- Isi. Data sintetis memakai nama dan SKU berbeda. Kalimat akibat menyebut daftar dan pilihan CK. Kotak CK menampilkan Masih dipakai dengan saldo dan tautan dokumen, sedangkan mockup menampilkan saldo per outlet dan instruksi untuk menolkan stok.
- Kaki. Dua tombol sejajar untuk konfirmasi. Saat ditolak, Tutup berada di kanan pada laptop dan selebar kaki pada HP.
- HP 360×520. Bukti tambahan menampilkan 15 penyebab sintetis. Kepala dan kaki tetap terlihat saat daftar penyebab dapat digulir di area isi.

[Bukti 1280×720 bisa dihapus](qa-screenshot/bug-80/hapus-1280x720-terang.png) · [Ditolak](qa-screenshot/bug-80/ditolak-1280x720-terang.png)

[Bukti 360×800 bisa dihapus](qa-screenshot/bug-80/hapus-360x800-gelap.png) · [Ditolak](qa-screenshot/bug-80/ditolak-360x800-gelap.png) · [Ditolak 360×520](qa-screenshot/bug-80/ditolak-360x520-gelap.png)

## Belum terbukti

- Pemeriksaan tipe tambahan Playwright masih melaporkan galat lama, termasuk deklarasi modul XLSX di P11c.

- Tes yang membutuhkan data Supabase asli menunggu CI. Staging, login Google sungguhan, dan iPhone fisik belum diuji pada koreksi ini.
