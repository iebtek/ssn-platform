# P28: Revisi uji 9 Des (HRD): Tolak, banner, kartu onboarding, tombol aksi, Kembali

> Owner 9 Des, mockup di-OK. Kebutuhan: `docs/brief/kebutuhan-uji-9des.md` bagian A. Mockup (acuan visual 100%): `docs/modul/hrd/referensi-mockup/mockup-revisi-uji-9des-a.html` bagian 1, 2, 3, 4 (kecuali 4e Dokumen), 5. Gambar uji: `docs/modul/hrd/referensi-uji-9des/`. Agent C#1, cabang `codex/p28` dari `origin/main`. Database + layar.

**Tujuan:** pengajuan tidak menggantung, karyawan melihat progres onboarding di Beranda dengan jelas, dan tombol HRD seragam dengan menu Central Kitchen yang sudah dikunci.

## Lingkup
1. **Tolak Daftar karyawan baru** (`head-office/data-karyawan/persetujuan.tsx`): tombol Tolak selalu aktif; klik Tolak → kolom Alasan wajib, "Kirim tolak" mati sampai diisi (+ petunjuk), Setujui tersembunyi di mode Tolak. Alasan disimpan dan tampil ke karyawan (banner Ditolak + Kirim ulang, mockup 1e). Pengajuan selalu berakhir Disetujui atau Ditolak.
2. **Banner Pengajuan perubahan** (`outlet/data-diri/page.tsx`, `hrd_status_pengajuan`): tampil hanya saat Menunggu atau Ditolak (dengan alasan). Disetujui tidak menampilkan banner.
3. **Kartu progres onboarding di Beranda** (mockup bagian 3): ganti pengingat kecil P22 (`_hrd/progres-onboarding.tsx`). Varian (a) karyawan baru: langkah karyawan 1-4 (data diri, baca Peraturan, baca SOP, tanda tangan SPK) + langkah HRD 5-7 sebagai info abu-abu; varian (b) karyawan lama: 3 tugas (baca Peraturan terbaru, baca SOP kelompok, tanda tangan SPK). Langkah bisa diklik (menuju layar terkait), selesai bercentang, kartu hilang saat semua langkah karyawan tuntas. Ikuti `docs/panduan/desain-kartu-ringkasan.md`. Catatan "nanti di M4" (kunci absen pulang) **tidak** dibangun dan tidak tampil di aplikasi.
4. **Siapa ikut onboarding:** karyawan dari Daftar baru yang disetujui **dan** karyawan yang ditambah HRD langsung (buat baris langkah juga di jalur tambah karyawan HRD; cek trigger `hrd.mulai_onboarding`, migrasi 20261209000300). Karyawan yang sudah ada (mis. akun uji) tanpa baris langkah: sediakan fungsi SQL `hrd_mulai_pembaruan_lama()` (hanya Owner/HRD, idempoten) yang membuat 3 tugas varian (b) untuk semua karyawan aktif yang belum punya. **Jangan dijalankan di migrasi**; PM menjalankannya saat Prod HRD live. Tes SQL untuk fungsi itu dan untuk jalur tambah langsung.
5. **Tombol aksi tabel:** Broadcast (Ingatkan), Laporan Pembayaran (Lihat bukti), Data Karyawan (Lihat detail/Periksa pengajuan = 1 aksi mata; akun pengelola Ganti peran + Cabut/Aktifkan = 2 ikon) pakai `AksiBaris` + `ikonAksi` persis pola CK: ghost 32 px ikon polos tanpa kotak, tooltip merah. **Hanya ikon yang sudah ada di `ikonAksi`** (Ingatkan=kirim, Lihat bukti=lihat, Ganti peran=ubah, Cabut=void, Aktifkan=setujui). Dilarang membuat ikon/gaya baru. Header kolom Aksi mengikuti kode CK (`tabel.tsx`). Dokumen dan Sumber dokumen dikerjakan di P29, jangan disentuh.
6. **Tombol Kembali** (`outlet/panduan/page.tsx` dan layar lain yang memakai tautan bergaris bawah): pakai `KembaliInduk`/slot `KepalaDetail` CK. Tambah aturan tombol Kembali ke hub `docs/panduan/design-system/tombol-aksi.html` (atau halaman yang cocok) dan perbarui hub untuk aturan aksi baris yang dipakai.

## Aturan wajib
- Pola CK terkunci (Owner 9 Des): jangan buat aturan/gaya/ikon baru; bila CK tidak punya acuan, hentikan dan tulis di laporan.
- Aturan UI tetap 1-3 (tabel bersama, pagination bersyarat, satu pesan per aksi) pada layar berisi daftar.
- Tes: SQL untuk butir 1, 2, 4; Playwright 360/1280/webkit-360 untuk alur Tolak, banner, kartu onboarding (varian a, b). Tes ramping: alur dan akses, bukan tampilan.
- Bandingkan hasil dengan mockup; tangkapan layar masuk `docs/modul/hrd/qa-screenshot/p28/`.
- `docs/modul/hrd/DEV-P28.md`, `QA-P28.md`. Commit, push cabang. PM yang menjalankan CI. Laporan maks 15 baris ke `/tmp/ssn-pantau/laporan-C1.txt`.

## Catatan PM 9 Des (keputusan atas pertanyaan C#1)
- Layar/RPC "tambah karyawan manual oleh HRD" belum ada di aplikasi dan **tidak dibangun di P28**. Onboarding terpasang di persetujuan Daftar karyawan baru dan di fungsi pembaruan karyawan lama; jalur tambah manual otomatis perlu memanggil `hrd.mulai_langkah_karyawan()` saat kelak dibuat (catat di backlog fitur itu).
