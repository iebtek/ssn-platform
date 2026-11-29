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
