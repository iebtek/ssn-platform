# DEV P74 · Status tugas Panel Monitoring

- Status **To Do** menggabungkan kartu bernomor antre dan kartu siap biasa. Kartu bernomor tetap terlihat saat daftar To Do diringkas. Status **Mendesak** menang atas To Do dan mempertahankan nomor antre bila ada. Antrean agent tetap diurutkan menurut prioritas dan waktu masuk.
- **Menunggu aba-aba** memakai aturan ⏸, `tunggu_aba`, dan `tahan_public` yang sudah ada. Kolom Menunggu siapa tetap mengikuti alasan lama.
- **Backlog** memuat bug tampungan dari papan dan butir `ide`, `bug`, atau `tugas` dari tabel `docs/backlog.md`. Parser panel memakai lima kolom yang sudah ada, termasuk pipa yang ditulis `\|`. Baris Markdown menampilkan modul dan catatan bila diisi. Kode tampil sebagai `–`, tanpa tautan dokumen. Sumber yang hilang atau rusak disebut di peringatan lokal dan data lain tetap tampil.
- Tampilan meneruskan tabel, lencana status, filter, dan kartu Antrean agent dari tab Tugas Panel Monitoring P72/P73. Kode tetap beku di HP. Ringkasan antrean terminal memakai label To Do dan Menunggu aba-aba. Status **Antre** di slot dan job GitHub Actions tetap dipakai.

## Tambahan (Owner 12 Des)

- `menunggu_tugas` menerima daftar atau satu kode. Panel mengabaikan spasi di tepi dan menyatukan kode duplikat tanpa membedakan huruf besar dan kecil. Dependensi terbuka memindahkan kartu ke Terhambat dan mengeluarkannya dari Antrean agent. Kolom Menunggu siapa menampilkan tiga kode pertama yang masih terbuka dan jumlah sisanya. Setelah semua beres, aturan status dan penomoran antrean semula berlaku kembali.
- Kartu di daftar `prod` langsung menjadi bukti gabung, termasuk kartu Selesai yang berasal dari daftar yang sama. Untuk kode lain, panel membaca rujukan Git lokal satu kali dan menjalankan `git merge-base --is-ancestor` terhadap `origin/main` sekali per kode. Pemeriksaan ini memakai `origin/main` yang tersedia di repo lokal. Panel tidak menjalankan `git fetch`. Bukti ini berlaku juga untuk tugas alat PM yang tidak masuk perhitungan giliran Owner.
- Cabang penugasan aktif didahulukan, lalu nama cabang yang cocok secara unik di riwayat `sesi_cabang`, lalu format baku `codex/<kode-huruf-kecil>`. Kepala cabang lokal didahulukan, dengan rujukan `origin` sebagai cadangan. Jika Git atau rujukan untuk tugas yang dikenal gagal dibaca, panel memunculkan peringatan dan kartu tetap Terhambat. Kode tak dikenal tetap tampil dalam alasan tunggu.

## Sisa untuk PM

Jalankan CI cabang. Setelah hijau dan digabung, pasang `web-runner-ci.py`, `pantau-codex.py`, serta `runner-ci/panel.js` dan `runner-ci/contoh.json` dari `docs/brief/referensi-papan-tugas/` ke salinan alat PM. Mulai ulang panel web dan terminal. Isi `menunggu_tugas` pada kartu yang terkait, lalu cek satu kartu setelah dependensinya masuk `origin/main`, satu butir backlog tanpa kode, dan satu tugas bernomor dengan data live.
