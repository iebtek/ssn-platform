# DEV P81 · Status agent selesai

- Kartu agent memakai baris status dan warna yang sudah dipakai Monitoring Dashboard, sesuai mockup P81. Keterangan memakai tata letak daftar dari kartu “Keterangan antrean dan cara baca angka” P80.
- Orchestrator mengisi tertahan.alasan dan tertahan.sejak pada kartu di papan.json. Waktu memakai WIB dengan format YYYY-MM-DD HH:MM. Panel menampilkan tanggal singkat bila hari WIB berbeda. Panel menyembunyikan alasan segera setelah bukti gabung terdeteksi, termasuk saat CI Main masih berjalan.
- Umur gerakan memakai waktu terbaru dari progres dan laporan giliran saat ini serta selesainya CI cabang. Bila sumber waktu itu kosong, panel memakai waktu mulai. Pecahan menit dibulatkan ke atas agar peringatan yang muncul setelah 30 menit terbaca sebagai 31 menit atau lebih.
- Perintah lepas memakai identitas tugas dari brief agent, dengan cabang sebagai cadangan. Perubahan papan memakai kunci agent dan penulisan atomik yang sudah dipakai skrip. Bila penulisan papan gagal, status agent belum diubah sehingga lepas bisa dicoba lagi.

## Pemasangan oleh Orchestrator setelah gabung

1. Dari akar repo utama, salin dua skrip dan dua aset berikut.

   ~~~sh
   sumber=docs/brief/referensi-papan-tugas
   cp "$sumber/web-runner-ci.py" "$sumber/pantau_agent.py" ../alat-pm/
   cp "$sumber/runner-ci/panel.html" "$sumber/runner-ci/panel.js" ../alat-pm/runner-ci/
   ~~~

2. Mulai ulang layanan panel agar perubahan Python ikut dimuat.

   ~~~sh
   bash ../alat-pm/web-runner-ci.sh berhenti
   bash ../alat-pm/web-runner-ci.sh mulai
   ~~~

3. Buka [Monitoring Dashboard](http://127.0.0.1:6868) dan jalankan cara uji Owner di brief. Pakai tangkapan QA jika status yang sesuai belum muncul pada data aktif.
