# QA P21h — Pemantau agent untuk PM

| Kriteria | Hasil |
| --- | --- |
| Kunci atomik dan lepas | Lulus. Dalam 10 ulangan, dua proses ambil menghasilkan tepat satu pemenang dan satu pesan penolakan yang menyebut chat pemilik. Tes juga membuktikan batas kunci basi dan bahwa proses resume aktif tetap menahan kunci. |
| CI merah kembali ke agent | Lulus dengan data fiktif. Argumen model, effort, sesi, worktree, dan lokasi laporan diperiksa. Run duplikat, run lama yang sudah disusul hijau, commit lama, main, dan pembatalan dilewati. Sakelar mati, batas dua penerusan, penanda PM, serta ringkasan maksimal 40 baris teruji. |
| SELESAI dan TANYA | Lulus. Tes memakai git lokal sungguhan dan laporan fiktif. Laporan lama dilewati. Pertanyaan tanpa commit baru menghasilkan TANYA. Commit baru menghasilkan SELESAI. Panel memuat label menunggu jawaban PM. |
| Rutinitas macOS | Simulasi perubahan status agent dan CI lulus tanpa notifikasi ganda. LaunchAgent uji sungguhan di direktori sementara berhasil menulis ringkasan dan sudah dilepas. LaunchAgent kerja terpasang dengan interval 1.800 detik, tetapi proses latarnya masih tertahan saat membuka skrip di folder Documents. Perintah langsung lulus membaca 3 agent dan 3 ringkasan CI. |
| Panel Owner | Lulus. Salinan panel memuat ulang setelah berkasnya diganti. Panel kerja diganti sekali sesudah tes, dengan cadangan `.bak-p21h`. Tes memakai direktori sementara. Berkas `agents.json`, `papan.json`, dan `tugas-ok.json` kerja tidak diubah saat uji. |
| Pemeriksaan kode | 18 tes Python lulus, termasuk 11 regresi panel. Sintaks skrip Bash, typecheck, lint, tes unit, dan build lulus. Build awal tertahan saat kompilasi di sandbox dan lulus dalam 18 detik saat diulang di luar sandbox. |

Resume sesi asli dan kemunculan notifikasi di layar Owner belum diuji. Tidak ada spec Playwright yang berubah pada tugas alat PM ini.
