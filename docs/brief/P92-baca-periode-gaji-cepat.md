# P92 · Buka periode gaji lebih cepat (Baca, 60 Crew)

**Tujuan:** Halaman Periode gaji tetap terbuka dengan wajar saat jumlah Crew bertambah, dengan sisa waktu aman dari batas 8 detik per pernyataan database, tanpa mengubah satu angka pun di slip, arsip, atau tanda tutup.

**Status:** Draf. Owner menyetujui tugas ini (14 Des 2026, 2 A). Belum Locked: menunggu `LOCK P92`. Bukan izin Prod.

## Latar belakang (fakta terukur, lokal, 60 Crew, 6 Outlet, 31 hari, 3.720 kejadian)
- Setelah P89 digabung (`40285b30`), Baca periode terbuka median 4,21 detik, maksimum 4,72 detik (laporan C#2, QA-P89). Batas per pernyataan database 8 detik, jadi sisa sekitar 40%.
- Sebelum P89 (QA-P89): Baca terbuka 5,47 detik, Baca tertutup 1,21 detik.
- Sebelum P88, Baca di `main` sempat timeout pada uji P88 (QA-P88). Belum ada pengukuran di Staging dan belum ada data lebih dari 60 Crew.
- Risiko: Staging atau komputer lain lebih lambat dari laptop uji, atau Crew bertambah. Ini perbaikan pencegahan, bukan bug yang sudah dilaporkan Owner.

## Lingkup
1. **Profil dulu.** Ukur dan catat bagian mana dari Baca yang paling lama (sumber gaji `hrd.p54_masukan` dan fungsi yang memanggilnya, Edge `periode-gaji`, baca arsip). Tulis hasilnya di DEV sebelum mengubah apa pun.
2. **Percepat bagian terlama** tanpa mengubah hasil hitung. Hasil Baca (JSON sumber, slip, TF, transfer, tanda) harus identik dengan versi `main` pada fixture yang sama, selain waktu.
3. **Bukti.** Benchmark sama seperti P88/P89: 60 Crew, dua pemanasan, tujuh sampel, versi `main` dan cabang berdampingan, Baca terbuka dan tertutup, dengan dan tanpa slip. Tambahkan ukuran 120 Crew sebagai uji batas, dicatat apa adanya.
4. **Tes otomatis** yang gagal pada versi lama dan lulus sesudahnya: pembanding hasil identik, dan pencacah pemanggilan sumber (satu kali per Baca). Hindari tes yang bergantung pada kecepatan runner.

## Tidak termasuk
- Mengubah aturan hitung gaji, denda, TF, atau tampilan layar.
- Mengubah arsip atau slip yang sudah tertutup.
- Menyentuh Production, Staging data, akun atau peran.
- Mengubah migrasi yang sudah ada di `main`.

## Aturan
- Migrasi baru (bila perlu) bernomor **`20261221009200` ke atas** (P91 memakai `009100`–`009115`). Gabung P92 sesudah P91, ambil `origin/main` terbaru lebih dulu.
- Perubahan fungsi memakai `create or replace`; hak akses tidak boleh melonggar. Periksa ACL.
- Identitas penulis dan pembuat commit: identitas proyek (bukan bawaan akun laptop). Cek sebelum commit dan sebelum push.
- Data fixture sintetis saja. Jangan menaruh nama, nominal, atau alamat nyata di repo, log, atau tangkapan.
- DEV/QA ditulis di `docs/modul/hrd/` (DEV-P92, QA-P92), termasuk apa yang belum terbukti (mis. waktu di Staging, lebih dari 120 Crew).

## Cara uji Owner
Tidak ada tampilan baru. Di Staging dengan akun Owner, buka **Periode gaji**, pilih bulan terbuka lalu bulan tertutup. Halaman harus terbuka tanpa galat dan angkanya sama seperti sebelum perubahan. **Jangan** tutup periode, transfer, bayar, atau kirim pesan. Orchestrator memastikan perbandingan hasil identik dari QA.

## Kriteria selesai
- Hasil Baca identik dengan `main` pada fixture yang sama.
- Median dan maksimum Baca terbuka pada 60 Crew turun dari acuan P89 (4,21 / 4,72 detik) dengan angka sebelum dan sesudah dicatat.
- CI hijau, peninjau kedua tanpa penghalang, identitas publik terverifikasi.
