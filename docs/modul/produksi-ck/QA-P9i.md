# QA P9i — Nota dan Log Produksi

Supabase lokal `ssn-ck-jalur-2`. Peragaan P9i memakai Chromium lebar 360 dan 1280, tema terang, sebagai Inventory.

| Kriteria | Bukti |
| --- | --- |
| Pembeli aktif muncul di Nota, filter, dan penerima WhatsApp | `p9i-celah.spec.ts` membuat Pembeli lewat menu Pembeli, memfinalkan Nota, mencocokkan isian penerima dengan data master, dan memeriksa PDF A4 siap. Setelah dinonaktifkan, Pembeli tetap tampil pada Nota lama dan hilang dari pilihan Nota baru. |
| Berat sebelum proses dapat diisi dan hasil masak dapat dikoreksi | `p9i-celah.spec.ts` menyimpan dan mengoreksi berat bahan pada Minyak Bawang (Produk). `p8b-produksi.spec.ts` menguji koreksi hasil masak Sub Produk. |
| Packing minus tetap bisa disimpan setelah diberi peringatan | `p9i-celah.spec.ts` memasukkan 600 botol, melihat peringatan minus bahan packing di dialog, lalu menyimpan. |
| Hasil sampingan Rp0 dan rincian Gagal QC dua arah | `p9i-celah.spec.ts` melihat hasil sampingan 120 g dengan modal Rp0 setelah simpan. Dari packing tersimpan, tautan membuka rincian 2 kemasan Gagal QC dan nomor Log membuka kembali Log asal. |
| Tampilan di HP dan laptop | Tes mengukur lebar dokumen pada keempat keadaan yang diabadikan. `p8b-produksi.spec.ts` memeriksa tabel Kebutuhan Bahan tanpa gulir di 1280 dan bisa digulir di 360. |

| Tangkapan | 360 px | 1280 px |
| --- | --- | --- |
| Penerima Nota di dialog WhatsApp | [360](qa-screenshot/p9i/nota-wa-360.png) | [1280](qa-screenshot/p9i/nota-wa-1280.png) |
| Isian koreksi masak | [360](qa-screenshot/p9i/koreksi-masak-360.png) | [1280](qa-screenshot/p9i/koreksi-masak-1280.png) |
| Peringatan minus bahan packing | [360](qa-screenshot/p9i/minus-packing-360.png) | [1280](qa-screenshot/p9i/minus-packing-1280.png) |
| Rincian Gagal QC | [360](qa-screenshot/p9i/detail-qc-360.png) | [1280](qa-screenshot/p9i/detail-qc-1280.png) |

Typecheck, lint, tes unit, dan build lulus. Tes domain mencatat 302 lulus dan 2 dilewati oleh suite. Playwright lulus 20/20 di 360 dan 20/20 di 1280 untuk spec P9i, P8b, P8c, P8f, P8g3, dan P8h4. Pemeriksaan kontras tema gelap di P8b awalnya gagal pada tautan QC dan lulus setelah gaya tautan diperbaiki.

Yang belum diuji mencakup pengiriman pesan WhatsApp sungguhan, WebKit, dan HP fisik. Nota, Log, hasil sampingan, dan dokumen QC masih contoh. Larangan menghapus Pembeli yang dipakai Nota dan penyimpanan dokumen QC di daftar Stok Terbuang menunggu integrasi fase 2.
