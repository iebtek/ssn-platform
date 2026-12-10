# QA P42 · Kirim ulang CheckPoint

| Kriteria | Bukti |
|---|---|
| Online ditolak dan dikirim ulang | Playwright menyimulasikan server menolak alasan lokasi yang kosong saat pengaturan radius berbeda dari data layar. Setelah pengaturan dikoreksi, pengiriman dengan GPS yang sama kembali memenuhi radius. Tes memuat ulang halaman sebelum memperbaiki alasan, lalu memeriksa UUID, jam HP asli, dan `offline: false`. Laporan tanpa tanda Offline. |
| Jam HP mundur | Pada simulasi 09.31 WIB dengan batas 09.30, jam HP 09.27 tidak menggantikan jam server. Untuk selisih 50 menit, laporan menampilkan Perlu dicek dan filter Offline tetap mengecualikan baris. SQL memverifikasi secara terpisah keputusan server, termasuk GPS yang tetap di luar radius setelah alasan dilengkapi. |
| Offline sungguhan | Tes P38 memutus dan menghubungkan kembali jaringan, lalu memeriksa Offline, Perlu dicek, filter, dua jam di Detail, dan deduplikasi. P42 juga menguji koneksi yang putus selama penulisan IndexedDB sebelum permintaan pertama. |
| Antrean lama | Playwright menulis contoh berformat lama tanpa penanda ke IndexedDB, membuka CheckPoint, lalu memeriksa permintaan tetap membawa `offline: true`. |
| Regresi | Skenario P38 CheckPoint, Atur rute, Laporan, Faktur dan Ambil barang dijalankan tanpa melemahkan asersi lama. |

Tes browser P42 menyimulasikan respons RPC agar batas waktu dan penolakan bisa diulang. pgTAP menguji fungsi yang sebenarnya dengan database lokal. GPS, kamera, putus-sambung jaringan, dan jam memakai simulasi. HP fisik dan Staging belum diuji.

Reset database lokal dari kosong dan 2.480 cek SQL dalam 66 berkas lulus. Typecheck, lint, unit, dan build lulus. Lint menyisakan dua peringatan lama pada skrip mockup. Playwright lulus 21 skenario P42 dan P38 di Chromium 360, Chromium 1280, dan WebKit 360.

Peninjau kedua menemukan celah koneksi saat menulis IndexedDB dan meminta pembedaan antara kasus radius dan jam. Keduanya diuji secara terpisah. Pemeriksaan ulang tidak menemukan penghalang.

| Layar | HP 360 | Laptop 1280 |
|---|---|---|
| Antrean CheckPoint online menampilkan alasan penolakan | [HP](qa-screenshot/p42/antrean-online-360.png) | [Laptop](qa-screenshot/p42/antrean-online-1280.png) |
| Laporan menampilkan Telat tanpa tanda Offline | [HP](qa-screenshot/p42/laporan-online-360.png) | [Laptop](qa-screenshot/p42/laporan-online-1280.png) |

## Revisi peninjau

Playwright memutus unggah foto, RPC pertama, dan RPC setelah koreksi sambil memastikan browser masih menyatakan online. Semua skenario memeriksa antrean Offline, UUID dan jam HP asli, serta pengiriman ulang dengan `offline: true`. Pada RPC setelah koreksi, tes menahan respons dan membaca IndexedDB untuk membuktikan salinan sudah Offline selama permintaan masih berjalan. Skenario penolakan aturan online tetap memeriksa `offline: false`.

pgTAP kini membuat catatan dengan UUID baru untuk kasus selisih enam menit dan memeriksa `Perlu dicek` serta `offline: false` pada respons yang sama. Bukti anti-mundur-jam memakai RPC asli di pgTAP. Status tiruan dalam Playwright dipakai untuk pemeriksaan tampilan laporan.

Seluruh 2.480 cek SQL, typecheck, lint, unit, dan build lulus. Putaran Playwright tiga profil mencatat 29 lulus dan satu timeout WebKit pada pembukaan filter di tes P38, sesudah asersi pengiriman Offline dan status Perlu dicek lulus. Pengulangan tes P38 yang sama di WebKit lulus 3 dari 3 tanpa perubahan asersi. Peninjau kedua memeriksa perubahan simpan sebelum pengiriman dan tidak menemukan penghalang pada pemeriksaan ulang.

## Keputusan Owner 10 Des (10 B)

pgTAP memeriksa cap penolakan terhadap jam database, kirim ulang tiga dan enam menit, manipulasi jam HP, UUID dengan outlet berbeda, pembatasan akses tabel, serta perilaku offline. Playwright memeriksa bahwa klien menerima hasil penolakan, mempertahankan UUID, meneruskan penanda online, dan tidak memasok cap waktu server. Untuk offline, payload tetap tanpa permintaan pencatatan cap.

## Keputusan Owner 10 Des (11)

Judul antrean online diuji dengan teks “Antrian data masuk ke sistem (Online)”. Kasus offline, antrean lama, dan galat jaringan tetap menguji “Antrean offline”. Tangkapan judul dijalankan lagi di [HP 360](qa-screenshot/p42/antrean-online-360.png) dan [laptop 1280](qa-screenshot/p42/antrean-online-1280.png).

Reset jalur 3, 2.494 cek SQL termasuk tepat lima menit, typecheck, lint, unit, dan build lulus. Playwright tiga profil mencatat 29 lulus dan satu timeout WebKit pada skenario Faktur P38. Skenario itu lulus dua kali saat diulang tanpa perubahan asersi. Tinjauan kedua tidak menemukan penghalang setelah cek batas lima menit dan izin tabel diperkuat. CI, Staging, dan HP fisik belum diperiksa.

## Pembatasan cap penolakan

pgTAP mengirim keterangan 501 karakter tanpa alasan lokasi dan memeriksa bahwa RPC menolak panjang isian terlebih dahulu. Setelah alasan diisi dan kiriman diperbaiki dengan UUID yang sama, kejadian memakai jam penerimaan terbaru. Status tetap Perlu dicek karena GPS masih di luar radius. GPS tidak valid, foto belum diunggah, dan duplikat juga ditolak tanpa cap.

Tes enam menit memeriksa bahwa waktu kejadian memakai server dan perhitungan selisih memakai jam HP kirim ulang. Kasus tiga dan tepat lima menit tetap memakai cap server awal. Playwright memeriksa dua jam pada payload kirim ulang online dan memastikan kiriman offline tetap memakai payload lama. pgTAP juga membuktikan cap berumur 25 jam dibersihkan pada penolakan online berikutnya.

Uji tambahan memulai kirim ulang saat catatan berumur 71 jam 59 menit. Setelah server menolak dan batas 72 jam terlewati, jam HP terbaru tidak membuat catatan dapat diterima kembali. Pengujian ini memisahkan jam untuk batas usia dari jam untuk pengukuran selisih.

Reset jalur 3 dari kosong dan 2.503 cek SQL lulus. Typecheck, lint, unit, dan build lulus. Setelah reset terakhir, 24 tes browser P42 serta CheckPoint P38 lulus di Chromium 360, Chromium 1280, dan WebKit 360.
