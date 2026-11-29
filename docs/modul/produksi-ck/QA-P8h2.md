# QA P8h2 — Cetak dan WhatsApp Produksi

| Kriteria | Hasil dan bukti |
| --- | --- |
| Kop Snara Food di Cetak Rencana dan Log | Lolos. Playwright melihat logo di kedua cetakan. Dokumen contoh masing-masing satu halaman A4. Tes tetap mengecek baris varian, kebutuhan bahan, dan tanda tangan Rencana, serta isi tabel dan jumlah foto QC Log. |
| Kirim ke WA tepat di bawah Cetak, pada Rencana yang bisa dicetak | Lolos. Playwright mengecek urutan menu pada Rencana tersimpan serta ketiadaan menu pada Rencana baru dan Void. |
| Penerima kosong, pesan bisa disunting, lampiran PDF Cetak Rencana | Lolos. Lampiran tampil sebagai `Rencana-RP-YYYYMMDD.pdf`, A4 satu halaman pada data contoh. Simulasi menu bagikan menerima berkas PDF dan pesan yang sudah disunting. |
| Log tetap memakai tindakan Cetak | Lolos. Tombol Cetak Log diuji pada alur Log selesai. |
| Lebar 360 dan 1280 px | Lolos. Rencana, Log, dan dialog WhatsApp lolos cek lebar tanpa geser samping. Enam tangkapan terang disimpan di [qa-screenshot/p8h2](qa-screenshot/p8h2/). |

`pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `SSN_JALUR=2 pnpm jalur build` lolos. Playwright `tests/p8b-produksi.spec.ts` lolos 2/2 di Chromium 360 (terang dan gelap) dan 1/1 di Chromium 1280 (terang).

Belum diuji di perangkat fisik, aplikasi WhatsApp sungguhan, dan CI.

## Revisi owner — PRD 198

| Kriteria | Bukti uji |
| --- | --- |
| Laptop mengunduh PDF lalu membuka WhatsApp Web | Rencana dan Nota menguji alur ini saat API menu bagikan tersedia. Tes PO memeriksa unduhan PDF dan tujuan WhatsApp Web. |
| Nomor kosong, valid, dan tidak valid | Rencana tanpa nomor menghasilkan tautan tanpa `phone`. PO dan Nota dengan nomor valid menghasilkan tautan dengan `phone`. PO menolak nomor tidak valid dan menampilkan pesan validasi. |
| HP membagikan PDF dan teks | Rencana dan Nota memeriksa berkas dan pesan yang dikirim ke simulasi menu bagikan. PO menguji jalur cadangan di HP tanpa dukungan berbagi berkas. |
| Petunjuk laptop dan lebar dialog | Playwright mengecek petunjuk tampil pada 1280 px dan tersembunyi pada 360 px, serta lebar halaman sesuai layar. Tangkapan [360 px](qa-screenshot/p8h2/rencana-wa-360.png) dan [1280 px](qa-screenshot/p8h2/rencana-wa-1280.png). |

Pengujian mengganti pembukaan WhatsApp dengan pencatatan tautan. Pemilih chat pada akun WhatsApp Web dan menu bagikan di HP fisik belum dicoba.

Hasil revisi di jalur 2: typecheck, lint, unit test, dan build lolos. Kedua spec terdampak (`p8b-produksi` dan `p8g3-kelompok-wa`) lolos 18/18, masing-masing 6 di Chromium 360, Chromium 1280, dan WebKit 360.
