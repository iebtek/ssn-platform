# P96 · Rapikan sisa tinjauan P91, P94 dan P95 (cabang `codex/p96`)

**Tujuan:** menutup celah kecil yang ditemukan peninjau kedua P91/P94 dan pemeriksaan P95, supaya Checkpoint tidak menyisakan pemanggilan liar, fungsi database tidak terbuka tanpa perlu, dan tes P92 tidak memerahkan CI `main` tiap ada migrasi baru.

**Keputusan Owner (15 Des 2026, "1 B"):** satu paket berisi BUG-62 sampai BUG-67, satu agent, satu cabang `codex/p96`, satu commit per butir, satu push akhir. Pelaksana pertama agent Codex effort **high** (ada migrasi). Bila Codex gagal (kuota, 529, mati sebelum push), berhenti dan lapor; tidak otomatis pindah model.

Rincian tiap butir ada di kartunya (baca utuh): [BUG-62](bug/BUG-62-kunci-kirim-antrean-diam.md), [BUG-63](bug/BUG-63-menit-rute-cabut-hak-umum.md), [BUG-64](bug/BUG-64-detik-jam-rute-lama.md), [BUG-65](bug/BUG-65-segarkan-setelah-layar-ditutup.md), [BUG-66](bug/BUG-66-istilah-dokumen-p94.md), [BUG-67](bug/BUG-67-tes-p92-jumlah-nol-dan-bawaan.md).

## Butir (urut, satu commit per butir)

1. **BUG-66 (dokumen).** Ganti "PM" menjadi "Orchestrator" di `DEV-P94.md`; ubah judul "Sebab terbukti" di `QA-P94.md` menjadi "Sebab paling mungkin" dan tulis batas buktinya. Tidak menyentuh kode.
2. **BUG-67 (tes P92).** Turunkan daftar baris bawaan dari database kosong yang baru dimigrasi, bukan tulisan tangan, dan buat tabel bawaan yang hilang (jumlah 0 padahal seharusnya ada) ikut gagal. Tetap menolak baris data asing. Bukti: tes gagal pada contoh sebelum perbaikan (mis. satu baris asing, satu tabel bawaan dikosongkan) dan lulus sesudahnya; tes P92 penuh (Baca dan revisi) tetap lulus pada database gabungan.
3. **BUG-65 (Checkpoint).** Cegah `segarkan` terpanggil setelah layar ditutup atau akun berganti, di efek yang sama (`apps/web/app/head-office/checkpoint/layar.tsx` sekitar 256-262). Jangan mengembalikan flaky WebKit 360 yang diperbaiki P94: jalankan `tests/p91-checkpoint-aman.spec.ts` berulang (minimal 10 kali per browser di WebKit 360) dan laporkan hasilnya. Tanpa retry, skip, atau timeout baru.
4. **BUG-62 (Checkpoint).** Tutup celah kunci kirim antrean (`layar.tsx` sekitar 390 dan 422): kunci dan status `sibuk` ikut satu keadaan sehingga aksi kedua tidak lolos dan tidak hilang diam-diam. **Tanpa teks, pesan, banner atau tombol baru**; cukup tombol nonaktif lebih dulu. Satu hasil aksi = satu pesan (aturan UI tetap 2). Tes yang gagal pada contoh sebelum perbaikan dan lulus sesudahnya.
5. **BUG-64 (dugaan, reproduksi dulu).** Reproduksi dengan data sintetis lokal: rute lama berjam berdetik dibuka lalu disimpan ulang di Atur rute. Catat hasilnya di DEV-P96. Bila tidak terjadi: tutup dengan bukti, tanpa perubahan kode. Bila terjadi dan perbaikannya hanya pesan atau pembulatan yang sudah ditentukan aturan P91 butir E, kerjakan; bila perlu keputusan tampilan atau aturan bisnis, **berhenti dan bertanya** lewat laporan, jangan menebak.
6. **BUG-63 (database).** Cek dulu apakah hak bawaan skema sudah mencabut akses umum fungsi baru (periksa fungsi HRD lain dan `default privileges`). Bila terbukti terbuka: migrasi **baru** dengan nomor di atas migrasi terakhir di `origin/main` saat mulai (cek ulang sebelum push; saat brief ini ditulis yang terakhir `20261221009200`), `revoke execute ... from public` dan `grant` hanya ke peran yang memakainya, tanpa mengubah migrasi lama atau hasil hitung. Tes pgTAP merah sebelum dan hijau sesudah. Bila ternyata sudah tertutup, jelaskan buktinya di DEV dan tutup tanpa migrasi.

## Wilayah berkas

`apps/web/app/head-office/checkpoint/layar.tsx`, `tests/p91-*.spec.ts` dan tes unit terkait, `tests/p92-periode-gaji.mjs`, satu migrasi baru dan tes pgTAP-nya (butir 6 saja), `docs/modul/hrd/DEV-P94.md`, `QA-P94.md`, `DEV-P96.md`, `QA-P96.md`. Tidak menyentuh berkas lain.

## Di luar lingkup

Mengubah migrasi lama, mengubah aturan Atur rute atau tampilan Checkpoint, melewati langkah CI, melonggarkan tes, menyentuh Production, Staging atau data, dan akun atau peran.

## Dependensi

Tidak ada. P91, P92, P94 dan P95 sudah di `main`.

## Cara uji Owner

Tidak ada yang perlu dicoba Owner di Staging selain perilaku Checkpoint tetap sama seperti P91 (catat, kirim antrean, buang dari antrean, ganti akun). Perubahan ini tidak mengubah tampilan.

## Selesai bila

Enam butir dikerjakan atau ditutup dengan bukti, DEV-P96 dan QA-P96 terisi (pisahkan yang terbukti dari yang belum), CI cabang hijau, di-push ke `codex/p96`. Karena menyentuh `apps/` dan database, Orchestrator meminta peninjau kedua sebelum gabung.
