# QA P22 — Tahap 1 database

| Kriteria | Hasil |
| --- | --- |
| Instalasi dari database kosong | Proyek lokal baru pada port jalur 1 menerapkan semua migrasi, termasuk P21a, P21b, lalu P22 `20261209000100`, `20261209000110`, dan `20261209000120`. |
| Centang dan batal | Owner, Manager, HRD lulus. Crew biasa, SPV, Wakil SPV, dan Inventory ditolak. Audit mencatat pelaku. Setelah 7/7, pembatalan membuka kembali onboarding dan mengosongkan waktu selesai. |
| Pengganti | Tanggal mulai, tanggal hari ini, +30/+31 hari, outlet yang sama, hilang setelah digantikan atau ditandai, dan penolakan akses Crew teruji. Persetujuan wajib memilih bila ada kandidat dan menolak ID yang sudah dipilih atau dari outlet lain. Pilihan Bukan pengganti disimpan sebagai null. |
| Dokumen dan onboarding | Ketiga kelompok hanya melihat Semua dan kelompoknya. Langkah 2/3 mengikuti target dan tetap menunggu bila bacaan kosong. SOP HO bisa disinkronkan lewat RPC lokal. Pemetaan empat contoh target lama diuji terpisah dalam transaksi yang dibatalkan. |
| Ringkasan dan pengingat | Prioritas lewat lima hari, menunggu HRD, peringatan tanpa SOP, status panduan nonwajib yang belum dikonfirmasi, dan hilangnya pengingat setelah konfirmasi atau SPK tersimpan teruji. |

Seluruh 1.814 asersi SQL di 46 berkas lulus. Typecheck, lint, tes unit, dan build Webpack lulus. Dua ekspektasi P15b diselaraskan dengan P22: SPV ditolak ketika mencentang dan persetujuan contoh menyatakan Bukan pengganti.

Sumber Google Drive sungguhan, tampilan, tes browser, tangkapan, dan Staging belum diuji. Layar dan tes browser masuk Tahap 2.
