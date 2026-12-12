# P80 · Monitoring Dashboard: keterangan bisa dilipat di bawah, judul tugas bukan tautan

**Tujuan:** halaman Monitoring Dashboard tidak terlalu panjang untuk digeser, penjelasannya enak dibaca, dan tabel Tugas tidak penuh tautan biru. Tugas alat PM (tanpa `apps/`, `supabase/`, atau perubahan perilaku aplikasi).

**Keputusan Owner (13 Des 2026, chat PM, "1 A, LOCK P80"):**
1. Keterangan antrean dan "Cara baca angka" digabung di paling bawah halaman, bisa dibuka-tutup, awalnya tertutup.
2. Di tabel Tugas, judul berwarna putih dan tidak bisa diklik; yang membuka brief hanya kode.
3. Tautan kecil "Catatan pengerjaan" dan "Hasil uji" di bawah judul **tetap bisa diklik**.

## Butir (satu commit per butir)
1. **Keterangan di bawah.** Hapus legenda dari kartu Antrean agent. Buat satu kartu `<details>` di paling bawah halaman berjudul "Keterangan antrean dan cara baca angka" (chevron di kanan, awalnya tertutup, **tampil di semua tab**, tidak menutup sendiri saat data diperbarui). Isi: bagian "Antrean agent" berupa tiga kotak (Requirement, Status antrean, Agent prioritas; tiap baris pil di kiri dan penjelasan di kanan, semua kalimat diakhiri titik), lalu bagian "Cara baca angka" berupa daftar istilah (istilah di kiri, penjelasan di kanan, garis pemisah antar baris). Di lebar 640 px ke bawah: kotak tersusun ke bawah dan penjelasan berada di bawah pil atau istilahnya, tanpa teks bertumpuk dan tanpa gulir ke samping. Teks penjelasan tidak diubah.
2. **Tabel Tugas.** Judul tugas menjadi teks biasa berwarna `--strong` tanpa garis bawah dan bukan tautan. Kode tetap membuka brief (berwarna `--strong`, bergaris bawah); kode tanpa brief tetap teks biasa. "Catatan pengerjaan" dan "Hasil uji" tetap tautan, berwarna `--strong`. Ketuk teks terpotong untuk membaca lengkap tetap jalan.
3. **Tes dan bukti.** Perbarui tes alat PM yang terkait; tambah tes: kartu keterangan awalnya tertutup, tetap terbuka setelah data diperbarui, judul bukan tautan, kode dan dua tautan dokumen tetap tautan. Tangkapan Chrome 1500 dan 390 px (tertutup, terbuka, tabel Tugas) di `docs/modul/alat-pm/qa-screenshot/p80/`, tanpa data pribadi.

## Wilayah berkas
`docs/brief/referensi-papan-tugas/**`, `docs/modul/alat-pm/DEV-P80.md`, `QA-P80.md`, `qa-screenshot/p80/`. Folder `../alat-pm/` tidak disentuh; PM memasang hasilnya setelah gabung.

## Di luar lingkup
Data, status, urutan antrean, kartu agent, dan bagian lain di dashboard.

## Cara uji Owner
Setelah PM memasang: buka tab Tugas. (1) Judul putih dan tidak bisa diklik; kode, "Catatan pengerjaan", dan "Hasil uji" bisa diklik. (2) Geser ke paling bawah, buka "Keterangan antrean dan cara baca angka", lalu tutup lagi.

## Mockup
Pratinjau yang disetujui Owner (dibuat dari panel yang sedang jalan).

![Tabel Tugas](../modul/alat-pm/referensi-mockup/panel-p80/tugas-judul-putih.png)

![Keterangan terbuka](../modul/alat-pm/referensi-mockup/panel-p80/keterangan-terbuka.png)

![Keterangan di HP](../modul/alat-pm/referensi-mockup/panel-p80/keterangan-hp.png)

## Selesai bila
Butir 1-3 lulus tes, DEV-P80 (berisi langkah pemasangan) dan QA-P80 terisi, sudah di-push ke `codex/p80`. Laporkan jujur apa yang belum terbukti.
