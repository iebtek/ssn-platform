# P90 · Data contoh Maintenance dan CheckPoint untuk Alur 4

**Tujuan:** Owner bisa menguji keputusan yang memang tugasnya di Alur 4 nomor 10 dan 11 (validasi dan verifikasi Maintenance, putusan di Laporan CheckPoint) dengan satu akun, tanpa menunggu akun Crew atau Logistik.

**Izin Owner 14 Des 2026 (1 A):** brief ini, satu agent, lalu pengisian data contoh **satu kali** di Staging oleh Orchestrator setelah pemeriksaan teknis lolos. Tidak ada izin mengubah akun atau peran, menyentuh Production, mengisi ulang P83 atau P87, memakai Storage, atau menghapus data di Staging.

## Cara uji Owner

Setelah Orchestrator memastikan pengisian berhasil, dengan akun Owner di Staging:

1. Buka **Head Office → Maintenance**, cari `CONTOH P90`. Ada dua laporan **Perlu validasi** dan dua **Perlu verifikasi**.
2. Perlu validasi: pilih **Valid** pada satu (isi tingkat, pelaksana, jatuh tempo), **Tidak valid** pada yang lain.
3. Perlu verifikasi: **Sesuai** pada satu, **Belum sesuai** pada yang lain (alasan kosong harus gagal).
4. Buka **Head Office → Logistik → Laporan CheckPoint**, pilih Desember 2026. Dua baris **Perlu dicek**: **Setujui** satu, **Tolak** yang lain (alasan kosong harus gagal). Ada juga satu baris Tepat dan satu Telat.

Halaman CheckPoint (hari ini) boleh tetap kosong: mencatat kedatangan hanya untuk akun Logistik (kartu BUG-52). Jangan tekan **Final** Maintenance untuk bulan yang berisi contoh.

## Tidak termasuk

Ambil barang (butuh Faktur pembelian di Finance, perlu keputusan terpisah), foto bukti (Storage tidak dipakai), perubahan peran, menu atau tampilan (BUG-52), Tugas maintenance (akun Logistik).

## Ruang kerja

- Alat uji saja. Tanpa perubahan aplikasi, hak, aturan bisnis, migrasi, atau data bawaan. Wilayah: berkas `scripts/data-contoh/p90*` dan `test_p90.py`, satu workflow manual baru `.github/workflows/contoh-alur4-staging.yml`, `docs/modul/hrd/DEV-P90.md` dan `QA-P90.md`, `tests/p90-*` bila perlu, serta tambahan terbatas pada `scripts/data-contoh/test_lokal.py` atau `.github/workflows/ci.yml` supaya tesnya berjalan di CI. Jangan mengubah perilaku P83, P85, atau P87.
- Tiru pola yang sudah ditinjau: `scripts/data-contoh/p87*` dan `.github/workflows/pengajuan-contoh-staging.yml`.
- Acuan skema (baca versi terbaru di seluruh migrasi): `20261210002000_hrd_maintenance.sql`, `20261210004200`…`004700` (CheckPoint), layar `apps/web/app/head-office/maintenance/` dan `laporan-checkpoint/`.

## Isi data contoh

- Karyawan fiktif bernama jelas `CONTOH P90`, ID deterministik terpisah dari P83 dan P87, tanpa akun, `tampil_di_web=false`, `wajib_absen=false`, tanpa kontak, tarif, atau data bayar.
- **Maintenance:** dua laporan Perlu validasi dan dua Perlu verifikasi (sudah Valid, pelaksana Sendiri, sudah mulai dan selesai, ada catatan, jatuh tempo Desember 2026). Nominal contoh Rp0 (manual, bercatatan "Data contoh"). Riwayatnya konsisten. Tanpa foto.
- **Nomor laporan tidak boleh merusak penomoran asli:** `hrd_lapor_kerusakan` membaca bagian ketiga nomor (dipisah `-`) sebagai angka untuk laporan hari yang sama. Pakai tanggal `dibuat` yang sudah lewat dan bentuk nomor yang aman, lalu buktikan laporan asli tetap bisa dibuat sesudah pengisian.
- **CheckPoint:** empat baris pada tanggal Desember 2026 yang sudah lewat dan belum punya catatan untuk titik dan jenis yang sama: dua Perlu dicek, satu Tepat, satu Telat. Pakai titik logistik aktif yang sudah ada; jangan membuat atau mengubah titik maupun rute. `foto` kosong. `pelaku` ID fiktif deterministik.

## Kriteria selesai

1. Di lokal, sebagai Owner: daftar, rincian, validasi dan verifikasi Maintenance serta putusan di Laporan CheckPoint **berjalan di layar** dengan baris tanpa foto. Bila ada layar yang mewajibkan foto atau pelaku asli, berhenti dan laporkan; jangan mengubah aplikasi.
2. Workflow hanya `workflow_dispatch` dari `refs/heads/main`. Aksi `cek` (bawaan, baca saja), `isi` (eksplisit), `hapus` (terpisah, kelak hanya atas izin Owner). Hak minimal, batas waktu, antrean bersama migrasi Staging, hanya koneksi DB Staging yang sudah ada dengan ref dan TLS diverifikasi. Tanpa secret baru, Management API, atau Storage. Log publik hanya status tetap dan angka agregat; tanpa nama, ID, URL, atau pesan mentah database.
3. `isi` satu transaksi serializable: prasyarat diuji ulang, hasil dicek sebelum commit, rollback seluruhnya bila ada selisih. Tolak benturan identitas, keadaan sebagian, dan bulan Maintenance yang sudah dikunci. Dijalankan ulang tidak menggandakan atau mereset putusan. Job tulis bukan percobaan pertama ditolak.
4. Lonceng Maintenance bawaan diizinkan oleh Owner 14 Des 2026 untuk P90 di Staging. Empat laporan yang dimasukkan mengirim empat lonceng per akun Owner dan Manager yang berhak. Putusan Valid dan Belum sesuai masing-masing mengirim satu lonceng per akun Logistik yang berhak. Teks perlu divalidasi untuk laporan Perlu verifikasi diterima. Pemicu tetap berjalan seperti biasa. Buktikan jumlah persis per peran, tanpa pemberitahuan lain, dan tanpa lonceng baru pada isi ulang. Di luar lonceng ini, tanpa WA, Wallet, Faktur, stok, atau efek keluar lain. Periksa pemicu dan tugas terjadwal pada tabel yang ditulis. Buktikan hasil rekap gaji sama sebelum isi, sesudah isi, dan sesudah semua keputusan. Perubahan jumlah di Maintenance, Laporan CheckPoint, dan ringkasan terkait memang diharapkan; catat di DEV.
5. `hapus` terbatas pada set yang terbukti milik P90, termasuk sesudah diputuskan. Lonceng yang boleh dihapus hanya yang bertaut ke laporan P90. Bila tidak bisa dibersihkan dengan aman, laporkan jumlah yang tertahan. Tidak dijalankan di Staging.

## Bukti wajib sebelum pengisian

Supabase lokal dan CI GitHub: data pembanding sintetis, `cek` tanpa perubahan, `isi` → ulang aman, keputusan lewat RPC nyata sebagai Owner (termasuk yang harus gagal), tolak peran tidak berhak, kegagalan di tengah transaksi, data berubah serentak, pagar GitHub/ref/TLS, keluaran galat tidak bocor. CI benar-benar menjalankan tes ini.

Ikuti `AGENTS.md`. Catat perintah, bukti, dan sisa risiko di DEV/QA. Commit dan push cabang, jangan gabung, jangan menjalankan workflow, jangan mengakses Staging atau membaca rahasia. Orchestrator meninjau, menggabungkan, lalu menjalankan `cek` → satu `isi`. Izin `isi` habis saat dipicu, sekalipun gagal.
