# DEV P73 · Panel Monitoring

Dasar kerja `8f46ce35`, yang sudah memuat P72. Tata letak mengikuti mockup revisi 3 dan meneruskan tabel P72. Judul tugas bertaut memakai pemotongan satu baris dan tooltip P72 di Tugas serta Antrean. Judul terpotong di layar sentuh memperlihatkan teks lengkap pada ketukan pertama dan membuka brief pada ketukan berikutnya. Kode, judul yang muat, dan tautan DEV/QA langsung terbuka. Kolom Judul diberi ruang sendiri saat digeser. Pada lebar hingga 920 px, Kode tetap beku dan Status tetap kolom kedua.

- Web, terminal, dan `cek-pm.sh` memakai pembacaan Magpie yang sama. Bukti adalah balasan sukses dengan kolom `kind` kosong, UUID sesi Orchestrator, Sonnet sebagai model yang diminta, dan model penjawab yang tercatat. Kolom ini memisahkan balasan dari pemeriksa izin dan pemadatan percakapan, yang dapat memakai UUID sesi yang sama. Riwayat diperiksa hingga 24 jam. Bukti terakhir harus berumur maksimal 2 jam. Kuota dinilai dari pembacaan maksimal 15 menit. Jam konfirmasi kembali diambil dari balasan Sonnet pertama setelah cadangan yang terkonfirmasi. Jika rute yang belum terkonfirmasi menyela riwayat, Sonnet sukses berikutnya ditampilkan sebagai aktif dengan jam balasannya sendiri. Keputusan Owner 12 Des menetapkan GPT-6.2-Sol sebagai Fallback 1. Balasan Sol yang lolos pemeriksaan atribusi menjadi bukti pemakaian cadangan. Balasan historis GPT-6.2-Astra tetap menyebut Astra. Saat kuota tersedia lagi, panel menunggu balasan Sonnet yang sah dan menjaga jam pemulihan pertama. Perubahan keadaan atau model cadangan ikut memicu keluaran `BERUBAH`.
- Perkiraan pekerjaan memakai minimal 10 menit sejak penugasan dengan progres 20–90% yang diperbarui dalam 15 menit terakhir. Perkiraan CI memakai durasi tengah dari 5–15 run CI cabang yang lulus dalam 24 jam. Run harus sedang berjalan pada percobaan pertama dan cocok dengan commit cabang. Perkiraan yang terlewati hilang.
- Bagian kartu mengambil susunan grid dari mockup revisi 3. Rincian batang memakai status batang terpilih untuk seluruh kotak dan label. Batang Antre dicoba dengan data fiktif. Pekerjaan antre yang belum punya slot GitHub tetap di luar perhitungan pemakaian slot.
- Tautan membuka tampilan Markdown di GitHub pada revisi `origin/main` yang sudah diverifikasi. Daftar menerima brief dari folder proyek dan catatan DEV/QA dengan kode tugas persis. P35, P37, P38 dan P46 memakai brief bersama sesuai mockup. Dua catatan sejenis dengan kode yang sama membuat tautan jenis itu disembunyikan sampai pilihannya jelas.

## Pemasangan oleh PM setelah gabung

Salin bersama aset panel P72 dan perubahan P73 dari akar repo utama.

```sh
sumber=docs/brief/referensi-papan-tugas
cp "$sumber"/{pantau_agent.py,pantau-codex.py,ringkas_pm.py,status_model.py,web-runner-ci.py} ../alat-pm/
cp "$sumber"/runner-ci/{panel.html,panel.js,contoh.json} ../alat-pm/runner-ci/
```

Buka ulang panel terminal dan mulai ulang panel web lokal. Untuk mengaktifkan atribusi, simpan pengenal sesi percakapan Orchestrator yang sudah diverifikasi sebagai satu baris di `../alat-pm/orchestrator-session.txt`. Gunakan pengenal sesi yang sama dengan kolom `session` Magpie dan perbarui berkas saat sesi berganti. Simpan berkas ini di folder lokal. Selama sesi belum diketahui, panel tetap menampilkan informasi kuota yang dapat dibuktikan dan status balasan belum terkonfirmasi.

## Sisa untuk PM

Pasang setelah gabung, ikat sesi Orchestrator, lalu periksa satu siklus cadangan dan kembali ke Claude saat terjadi secara alami.
