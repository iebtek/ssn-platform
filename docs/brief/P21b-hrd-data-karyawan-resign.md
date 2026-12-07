# P21b: Revisi uji HRD (Data Karyawan gabung Pengguna, detail, resign)

> PM 8 Des 2026, ACC Owner. Cabang `codex/p21b` dari `origin/main`. Hanya Staging. Pasangan paralel: P21a (C#2).
> **Acuan visual wajib:** `docs/modul/hrd/referensi-mockup/mockup-hrd-revisi-m0m1.html` bagian R2 dan R3 (laptop dan HP). Pakai komponen aplikasi yang ada (BilahFilter, TabelCK, Status, Pagination, Dialog); mockup menentukan susunan dan isi.

## Lingkup
1. **Satu menu Data Karyawan**: kolom Peran dan Akun, filter Jenis. Akun yang bukan karyawan tampil sebagai baris "Akun pengelola" dengan menu ⋯ (Ganti peran, Cabut/Aktifkan), tombol "Undang pengelola". Hak sama seperti menu Pengguna sekarang: **hanya Owner** yang melihat baris akun pengelola, mengundang, dan mengganti peran. `/head-office/pengguna/` dialihkan ke Data Karyawan (menu sidebarnya dihapus P21a).
2. **Detail karyawan**:
   - Status Aktif/Nonaktif di samping nama.
   - Data kerja: nama lengkap, nama panggilan, outlet, jabatan, tanggal bergabung, catatan. Tarif/jam khusus, Setor tunai tetap, Tampil di Web, Wajib absen, Skema manual, Menggantikan ID **disembunyikan** (data di database tetap, tidak tertimpa saat Simpan).
   - Akun & akses: Gmail, Peran, tombol "Ganti peran" (Owner; HRD hanya melihat). Pilihan: Team Outlet dan semua peran pengelola. Aturan Owner terakhir tetap berlaku.
   - Data diri tampil lengkap (hanya baca): NIK, No. HP, tempat dan tanggal lahir, jenis kelamin, ukuran seragam, provinsi, kota, alamat, kode pos. NIK, No. HP, dan nomor rekening tersamar sampai "Buka data rahasia" (tercatat).
   - Foto karyawan dan foto KTP, dua kotak **sama tinggi**. KTP tertutup sampai "Buka foto KTP" (tercatat di Riwayat).
   - Riwayat: 5 baris per halaman dengan pagination; "Buka data rahasia" berurutan oleh orang yang sama digabung "(n×)".
   - Bilah bawah tidak menutupi isi.
3. **Persetujuan**: foto karyawan tampil, KTP lewat tombol (tercatat). Untuk Hubungkan akun, tampilkan Gmail lama (disamarkan) dan Gmail baru.
4. **Popup Resign**: persen besar, tiga tingkat, baris pendek (Transfer 1, Transfer 2, Tunjangan, Seblak Berkah, Akun), tautan "Bandingkan semua jenis" (tabel). Hitungan di `packages/domain/src/karyawan-resign.ts` + tes. Sumber aturan (baca saja): `../SN-Sistem/src/hr/Resign.js` (`rsSkema_`, rumus skema): mendadak, tanggal keluar − tanggal bergabung < 7 hari = 0%; sampai 1 bulan kalender = 50%; selebihnya 75%; dikeluarkan 50%; Transfer 1 = 0 untuk keduanya; baik-baik normal. Voucher Seblak Berkah sesudah tanggal keluar tidak diterima (semua jenis). Tanggal bergabung kosong: katakan persen belum bisa dihitung. Rupiah tidak ditampilkan.
5. **Aktifkan kembali**: setelah resign, tombol Resign diganti "Aktifkan kembali" (dialog, alasan wajib; Owner dan HRD). Mengosongkan jenis dan tanggal keluar, memulihkan akses Gmail yang sama, tercatat di Riwayat. Kirim ulang, Cabut akses, Ganti peran nonaktif selama resign.
6. Status akun "Aktif" di daftar dan detail berlaku untuk karyawan berperan apa pun, tidak hanya crew.

## Wilayah berkas
- Boleh: `apps/web/app/head-office/data-karyawan/{page,detail,persetujuan,data}.*` dan CSS-nya, `head-office/pengguna/**`, `packages/domain/src/karyawan-resign*` (dan `index.ts` bila perlu), `packages/db/**` bila perlu, komponen pagination di `central-kitchen/_bersama/` hanya untuk menambah opsi ukuran tanpa mengubah layar lain, migrasi baru bernomor `202612080002xx`, `tests/**` yang terkait.
- Milik P21a, jangan diubah: `isian.tsx`, `form-pengajuan.tsx`, `masuk/**`, `outlet/**`, `_hrd/**`, `workspaces.ts`, `workspace-shell.tsx`, `hrd_nama_pendaftar` dan persetujuan Hubungkan akun di server.
- Pratinjau foto: ambil komponen P21a apa adanya dengan `git fetch && git checkout origin/codex/p21a -- apps/web/app/_hrd/pratinjau-foto.tsx` (jangan disunting). Bila belum ada, kerjakan bagian lain dulu.

## Selesai bila
- Tes membuktikan: HRD dan Manager tidak bisa mengundang atau mengganti peran (di server juga); Simpan tidak mengosongkan kolom tersembunyi; buka KTP tercatat; persen resign benar di batas 6/7 hari dan 1 bulan; Aktifkan kembali memulihkan akses dan ditolak untuk peran lain.
- Onboarding **tidak** diubah (kartu yang ada tetap).
- Tulis `docs/modul/hrd/DEV-P21b.md` dan `QA-P21b.md`.

## Keputusan PM (8 Des)
1. Pengecualian penjaga akses untuk `/head-office/pengguna/` dikerjakan P21a. P21b cukup membuat halaman pengalihannya.
2. Pencabutan akses setelah tanggal keluar, dan pemulihan saat Aktifkan kembali, berlaku untuk **semua peran** yang terhubung ke karyawan. Perlindungan Owner terakhir tetap (resign Owner terakhir ditolak dengan pesan jelas).
3. P21a juga mengubah pemeriksaan akses di database dengan migrasi `202612080001xx`, yang berjalan **sebelum** migrasimu. Jangan menimpa perubahannya: cek `origin/codex/p21a` sebelum mendefinisikan ulang fungsi akses. Bila fungsi yang sama harus diubah, dasarkan pada versi P21a dan sebut nama fungsinya di laporan.

## Cek PM saat tinjauan
- Setelah Hubungkan akun disetujui, Gmail lama yang punya peran pengelola harus muncul sebagai baris "Akun pengelola" dan bisa dicabut Owner (Owner 8 Des).
