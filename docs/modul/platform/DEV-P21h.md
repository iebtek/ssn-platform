# DEV P21h — Pemantau agent untuk PM

Alat lokal tinggal di `alat-pm/`. Salinan kode yang dapat dipasang ulang ada di [referensi papan tugas](../../brief/referensi-papan-tugas/). Panel tetap memuat ulang otomatis ketika berkasnya diganti. Versi sebelumnya disimpan sebagai `.bak-p21h`.

## Cara pakai

Jalankan dari direktori `alat-pm/`.

1. Siapkan worktree di cabang tugas. Daftarkan giliran dengan `./ambil-agent.sh 2 PXX "Judul tugas" codex/pxx "Topik PM"`. Lanjutkan sesi seperti biasa dan simpan laporan akhir ke `/tmp/ssn-pantau/laporan-C2.txt`. Kedua chat PM memakai perintah ambil dan lepas yang sama agar kuncinya berlaku untuk keduanya.
2. Jalankan `./tunggu-agent.sh 2` di latar melalui chat PM. **SELESAI** berarti ada commit di cabang setelah patokan giliran. **TANYA** berarti belum ada commit baru dan laporan giliran ini berisi pertanyaan. Panel menampilkan **menunggu jawaban PM**. Penugasan lama yang belum punya patokan ditandai **BELUM TERCATAT** ketika prosesnya berhenti. Setelah tugas selesai dan CI hijau, jalankan `./lepas-agent.sh 2` dari chat pemilik.
3. Setelah menjalankan CI cabang, awasi dengan `./tunggu-ci.sh <run_id>`. CI merah pada commit terkini di cabang milik agent dapat membuka ulang sesi yang sama, dengan model dan effort yang dipakai PM. Laporan dan log tersimpan di `/tmp/ssn-pantau/`. Bila agent masih aktif atau menunggu jawaban, pemantau meninggalkan penanda agar PM bisa menangani. PM tetap menjalankan CI untuk commit perbaikan.
4. Penerusan mengambil nama job/langkah gagal serta lokasi tes hingga 40 baris. Run dan nomor percobaan yang sama hanya diteruskan sekali. Batas dua kali tersimpan per cabang di `alat-pm/ci-resume.json`. Setelah batas, lihat `/tmp/ssn-pantau/ci-perlu-pm-<cabang>.txt`. Untuk mematikan penerusan buat `/tmp/ssn-pantau/ci-resume-off`. Hapus berkas itu untuk mengaktifkan kembali.
5. `./pasang-pantau.sh` memasang LaunchAgent macOS tiap 30 menit. `./lepas-pantau.sh` melepasnya. Saat sesi macOS aktif, rutinitas mengambil status terbaru agen dan CI ke `/tmp/ssn-pantau/ringkasan-p21h.json`. Perubahan SELESAI, TANYA, atau CI rampung memicu notifikasi macOS. Rutinitas tetap berjalan setelah chat PM ditutup dan hanya membaca status.

Kunci diperoleh sebelum membaca `agents.json` dan dilepas setelah hasil ditulis. Kunci giliran dengan pemilik dianggap basi bila prosesnya berhenti dan aktivitas yang tercatat terakhir sudah lewat dua jam. Patokannya waktu ambil, aktivitas sesi terakhir yang tercatat di panel, dan waktu berkas progres/laporan/log. `--paksa` hanya bisa mengambil kunci basi dan mengeluarkan peringatan.

LaunchAgent kerja terdaftar, tetapi proses awal masih tertahan saat membuka skrip di Documents. Jika macOS meminta izin akses Documents untuk Python, Owner dapat mengizinkannya untuk akses berkas alat PM. Cek hasil proses latar di `launchd-p21h.log` dan `launchd-p21h-galat.log` di direktori ringkasan.
