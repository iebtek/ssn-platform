# P98 · Tanggal ambil PO: diagnosis error 22 Des, lalu dua opsi (cabang `codex/p98`)

**Tujuan:** error "Pilih tanggal hari rute Logistik" pada tanggal yang seharusnya hari rute (Selasa 22 Des) ditemukan penyebabnya dengan bukti, dan barang yang dijadwalkan diambil tetapi tidak jadi diambil tidak hilang dari daftar ambil: tanggal ambil punya dua opsi (otomatis atau manual).

**Keputusan Owner (16 Des 2026):** LOCK P98 (balasan Owner "LOCK P98" bersama P97 dan P99), Q3 A (dua opsi tanggal ambil, Tertunda dari, Terlewat dan Jadwalkan ulang), Q4 A (diagnosis dulu sebagai tugas mendesak, perbaikan digabung dengan Q3). Agent Codex effort **high** (fungsi SQL dan aturan jadwal), satu agent, cabang `codex/p98`.

## Temuan awal Owner (Staging, 16 Des 2026)

- Atur rute punya jadwal reguler **Selasa** untuk Logistik.
- Di form PO, tanggal pengambilan **22 Des 2026 (Selasa)** ditolak dengan galat "Pilih tanggal hari rute Logistik."
- Pertanyaan Owner: bila barang yang dijadwalkan diambil tanggal 16 tidak jadi diambil, apakah tetap muncul untuk diambil di tanggal berikutnya? Dan tanggal pengambilan sebaiknya dua opsi: otomatis di jadwal rute berikutnya, atau manual pilih tanggal.

Fakta kode (dari `origin/main`, belum terbukti sebagai penyebab):
- Sisi layar: `apps/web/app/central-kitchen/faktur-pembelian/pengambilan.tsx` sekitar baris 45–52, `galatTanggalAmbil`: menolak bila tanggal lampau, bila `opsi.pengecualian[tanggal]` bernilai "Tidak jalan"/"Diganti", atau bila hari dalam minggu (`getUTCDay`, 0→7) tidak ada di `opsi.hari` (kecuali pengecualian "Tambah rute").
- Sisi server: `hrd.periksa_tanggal_ambil` di `supabase/migrations/20261221009102_hrd_jam_rute_per_outlet.sql` (sekitar baris 106–114) yang memanggil `hrd.rute_logistik(tanggal)`; versi terakhir di `20261221009115_hrd_pertahankan_batas_khusus.sql` dan migrasi sesudahnya (cek yang terbaru).
- Dugaan (jangan dianggap fakta): Jadwal Khusus pada 22 Des bertanda Tidak jalan/Diganti, atau `opsi.hari` termuat salah/kosong, atau selisih zona waktu pada pemetaan hari.

## Tahap 1 — Diagnosis (kerjakan dan BERHENTI)

1. Reproduksi galat dengan **data sintetis lokal** (Supabase lokal atau tes pgTAP/Playwright): rute reguler Selasa, tanggal PO Selasa 22 Des 2026, dengan dan tanpa Jadwal Khusus pada tanggal itu, dengan `opsi.hari` normal dan kosong, dan uji pemetaan hari di zona Asia/Jakarta. **Jangan menyentuh Staging atau Production, jangan membaca atau mengubah data Staging, jangan memakai akun atau Storage Staging.**
2. Tulis hasilnya di `docs/modul/hrd/DEV-P98.md` bagian **Tahap 1**: skenario yang mereproduksi galat, penyebab (berkas:baris, fungsi, migrasi), pemisahan yang **terbukti** dari yang **dugaan**, dan usulan perbaikan. Satu commit, push cabang `codex/p98`.
3. **Berhenti dan lapor di jawaban akhir.** Jangan mulai Tahap 2 sebelum Orchestrator membalas (Orchestrator meninjau diagnosis lebih dulu). Bila diagnosis menunjukkan penyebabnya adalah data Jadwal Khusus (bukan bug kode), sebut jelas data mana yang perlu Owner periksa di Atur rute; jangan mengubahnya.

## Tahap 2 — Dua opsi tanggal ambil (setelah Orchestrator membalas)

Perilaku yang diputuskan Owner:

- **Opsi Otomatis:** barang diambil pada **hari rute Logistik berikutnya** (dari `hrd.rute_logistik`), tanpa memilih tanggal. Bila pada hari rute itu barang **tidak jadi diambil**, ia **bergeser otomatis ke hari rute berikutnya** dengan label **"Tertunda dari <tanggal asal>"** dan **tidak hilang** dari daftar ambil.
- **Opsi Manual (pilih tanggal):** Owner/pengguna memilih tanggal (aturan hari rute tetap berlaku, termasuk perbaikan dari Tahap 1). Bila tanggal terlewat tanpa diambil, tampil status **Terlewat** dengan tombol **Jadwalkan ulang** (memilih ulang opsi otomatis atau tanggal baru).
- PO lama yang sudah punya tanggal ambil diperlakukan sebagai **Manual**; data lama tidak diubah isinya.
- Pemeriksaan tetap di dua sisi (layar dan fungsi SQL); perilaku Tertunda/Terlewat dihitung di database, bukan hanya di layar. Tentukan di `DEV-P98.md` di layar mana barang yang akan diambil tampil (daftar Ambil barang/Checkpoint) dan pastikan Tertunda dan Terlewat tampil di sana dengan komponen bersama (tabel bersama, HP melebar ke samping, satu hasil aksi = satu pesan).
- Migrasi **baru** dengan nomor setelah migrasi terakhir di `origin/main` pada saat push (cek ulang sebelum push; urutan migrasi diatur Orchestrator saat gabung), tes pgTAP yang **gagal sebelum dan lulus sesudah**, tes Playwright untuk form PO dua opsi dan untuk Tertunda/Terlewat/Jadwalkan ulang, dan tes unit domain bila ada aturan jadwal murni (`packages/domain`).
- Bila desain data butuh keputusan bisnis yang tidak ada di brief ini, berhenti dan tanya Orchestrator di jawaban akhir; jangan menebak.

Design hub: bila komponen bersama atau aturan UI berubah, perbarui `docs/panduan/design-system/` di tugas yang sama. Aturan UI tetap (tabel bersama, pagination hanya bila baris melebihi ukuran halaman terkecil, satu pesan per aksi, HP melebar ke samping) berlaku untuk daftar yang berubah; sertakan bukti pagination (data sintetis 25/26/117, laptop 1280×720 dan HP 360) bila daftar ambil diubah.

## Wilayah berkas

`apps/web/app/central-kitchen/faktur-pembelian/pengambilan.tsx` dan layar ambil terkait, `packages/domain` (aturan jadwal), migrasi baru dan tes pgTAP, tes Playwright terkait, `docs/modul/hrd/DEV-P98.md`, `docs/modul/hrd/QA-P98.md`.

## Di luar lingkup

Menyentuh Production atau data/akun/Storage Staging; mengubah rute reguler atau Jadwal Khusus; mengubah migrasi lama; menutup periode; mengubah aturan jam rute di luar yang diperlukan; tugas Absen/Beranda Crew.

## Dependensi

Tahap 2 menunggu balasan Orchestrator atas Tahap 1. Tidak bergantung pada P97 dan P99 (berkas berbeda).

## Cara uji Owner

Setelah Tahap 2 naik Staging: buat PO dengan opsi Otomatis dan lihat barang muncul di hari rute berikutnya; simulasikan satu barang tidak jadi diambil (tidak dicatat tiba) dan lihat muncul lagi di hari rute berikutnya berlabel "Tertunda dari <tanggal>"; buat PO Manual dengan tanggal yang lewat dan lihat Terlewat serta tombol Jadwalkan ulang; coba tanggal Selasa 22 Des 2026 dan pastikan diterima bila hari itu hari rute.

## Selesai bila

Tahap 1 selesai dengan bukti dan dilaporkan; Tahap 2 dikerjakan setelah dibalas; DEV-P98 dan QA-P98 terisi (pisahkan terbukti dari dugaan), CI cabang hijau, di-push ke `codex/p98`. Menyentuh `apps/` dan database, jadi peninjau kedua wajib sebelum gabung.
