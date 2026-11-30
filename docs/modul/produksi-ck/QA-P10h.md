# QA P10h — Jarak angka di tabel cetak

| Pemeriksaan | Hasil |
| --- | --- |
| Acuan Produksi, Acuan Packing, dan Nota Penjualan | Sembilan skenario lulus di Chromium 1280/360 dan WebKit 360. Jarak isi kepala dan baris minimal 24 px pada Takaran → Catatan dan Jumlah → Satuan. Acuan diperiksa dalam pratinjau layar dan mode cetak. Nota diperiksa dalam mode cetak. |
| Lebar kertas dan PDF browser | Tabel, kepala, dan sel dokumen contoh muat di lebar area cetak A4 sesuai margin masing-masing. Setiap contoh menghasilkan satu halaman PDF. |
| Regresi cetak dan PDF | Sembilan skenario lulus. Chromium 360 menguji cetak Acuan dan Penjualan, termasuk PDF Nota untuk berbagi. Chromium 1280 menguji unduh PDF Nota untuk WhatsApp Web. |
| Cek kode dan build | Typecheck, lint, unit, dan build lulus. Lint mencatat satu peringatan impor tak terpakai yang sudah ada di tes P8g3. |
| Tangkapan | [Acuan Produksi 1280](qa-screenshot/p10h/acuan-produksi-1280.png), [Acuan Packing 1280](qa-screenshot/p10h/acuan-packing-1280.png), [Nota Penjualan 1280](qa-screenshot/p10h/penjualan-ke-outlet-1280.png), dan [Acuan Packing 360](qa-screenshot/p10h/acuan-packing-360.png). |

CI, Staging, iPhone asli, dan printer fisik belum diperiksa.
