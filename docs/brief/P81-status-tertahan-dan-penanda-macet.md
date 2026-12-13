# P81 · Panel: status "tertahan" dan penanda macet (cabang `codex/p81`)

**Tujuan:** Owner langsung tahu apakah tugas yang sudah selesai sedang diproses, sengaja tertahan, atau benar-benar tersangkut, tanpa menebak dari label "Menunggu Orchestrator". Tugas alat PM (tanpa `apps/`, `supabase/`, atau perubahan perilaku aplikasi).

**Keputusan Owner (13 Des 2026):** versi revisi kartu requirement dan mockup disetujui, lalu `LOCK P81`.

## Data

Kartu di `papan.json` boleh punya `"tertahan": {"alasan": "Menunggu CI main selesai, P54 digabung sesudahnya", "sejak": "2026-12-13 06:12"}` (WIB). Orchestrator yang mengisinya. Field tidak ada, kosong, atau bentuknya salah = dianggap tidak ada alasan; panel tidak boleh error.

## Butir (satu commit per butir)

1. **Alasan tertahan (kuning).** Kartu agent berstatus **Selesai** yang tugasnya punya `tertahan` dan belum masuk `main` menampilkan `▸ <alasan> · sejak HH:MM` berwarna kuning, menggantikan label generik ("Menunggu Orchestrator ..."). Bila `sejak` bukan hari ini, tambahkan tanggal singkat. Sesudah tahap Main lulus, `tertahan` diabaikan panel. Perintah `lepas` (`pantau_agent.py`, dipakai `lepas-agent.sh`) menghapus `tertahan` dari kartu tugas yang dilepas, dengan cara tulis `papan.json` yang aman seperti penulisan data lain di skrip itu.
2. **Penanda macet (merah).** Kartu Selesai yang menunggu Orchestrator (`review` atau `ci_start`), tanpa alasan tertulis, dan **lebih dari 30 menit** tanpa gerakan menampilkan `▸ Perlu dicek · N menit tanpa kabar` berwarna merah. Gerakan terakhir = yang paling baru dari progres agent, berkas laporan agent, dan selesainya CI cabang; bila tidak ada satu pun, pakai `mulai`. 30 menit atau kurang: label lama tampil abu-abu netral. Menunggu Owner atau CI yang masih berjalan tidak pernah merah.
3. **Sudah digabung (hijau).** Kartu yang tugasnya sudah masuk `main` dan menunggu uji Owner menampilkan `▸ Digabung · Menunggu uji Owner` berwarna hijau.
4. **"Data lama".** Tulisan "· Data lama" dan gaya garis pudarnya hanya tampil untuk agent yang belum Selesai. Agent Selesai memang tidak menulis progres lagi.
5. **Keterangan.** Di kartu "Keterangan antrean dan cara baca angka" (bagian Antrean agent) tambahkan baris: "Status agent Selesai: Kuning berarti tugas sengaja tertahan dan alasannya tercatat. Merah berarti perlu dicek setelah lebih dari 30 menit tanpa gerakan dan tanpa alasan tertulis." Di HP tidak boleh bergulir ke samping.
6. **Tes dan bukti.** Tes untuk: alasan tampil; bentuk `tertahan` salah; batas 30 menit (30 dan 31); CI berjalan dan menunggu Owner tidak merah; `tertahan` diabaikan sesudah digabung dan dihapus saat `lepas`; "Data lama" hanya untuk agent belum Selesai. Tangkapan Chrome 1440 dan 390 px di `docs/modul/alat-pm/qa-screenshot/p81/`, hanya data contoh.

## Wilayah berkas

`docs/brief/referensi-papan-tugas/**`, `docs/modul/alat-pm/DEV-P81.md`, `QA-P81.md`, `qa-screenshot/p81/`. Folder `../alat-pm/` tidak disentuh; Orchestrator memasang hasilnya setelah gabung (tulis langkah pemasangan di DEV-P81).

## Di luar lingkup

Cara agent bekerja, cara gabung, aturan izin, urutan antrean, dan status di tabel Tugas.

## Dependensi

Tidak ada. Prioritas C#6 (alat PM).

## Cara uji Owner

Setelah dipasang, buka Monitoring Dashboard http://127.0.0.1:6868. (1) Tugas selesai yang sengaja ditahan menampilkan alasan kuning dan jam. (2) Tugas selesai lebih dari 30 menit tanpa alasan menampilkan "Perlu dicek" merah. (3) Agent Selesai tidak lagi bertuliskan "Data lama". Bila saat itu tidak ada contoh nyata, pakai tangkapan di QA-P81.

## Mockup

Disetujui Owner. Data contoh. Judul halaman, pilihan "Contoh alasan tertahan", dan tautan "Tampilan HP" hanya alat bantu mockup, **jangan** ikut dibuat. Pakai komponen dan warna panel yang sekarang (`stage-fail` untuk merah), bukan pil baru.

![Kartu agent di laptop](../modul/alat-pm/referensi-mockup/p81-status-tertahan/desktop.png)

![Kartu agent di HP](../modul/alat-pm/referensi-mockup/p81-status-tertahan/hp.png)

File sumber HTML: [index.html](../modul/alat-pm/referensi-mockup/p81-status-tertahan/index.html)

## Selesai bila

Butir 1-6 lulus tes, DEV-P81 (berisi langkah pemasangan) dan QA-P81 terisi, sudah di-push ke `codex/p81`. Laporkan jujur apa yang belum terbukti.
