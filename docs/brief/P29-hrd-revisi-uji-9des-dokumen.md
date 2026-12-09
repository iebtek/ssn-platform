# P29: Revisi uji 9 Des (Dokumen): dialog Sumber/Atur dokumen, kop SPK, Sinkron satu tempat

> Owner 9 Des, mockup di-OK. Kebutuhan: `docs/brief/kebutuhan-uji-9des.md` bagian B + Tambahan. Mockup (acuan visual 100%): `docs/modul/hrd/referensi-mockup/mockup-revisi-uji-9des-b.html` bagian 6, 7, 8 dan `-a.html` bagian 4b (Sumber dokumen), 4e (Dokumen). Mockup P24 yang di-ACC: `docs/modul/hrd/referensi-mockup/mockup-sumber-dokumen.html` bagian 2, 3, 4, 6, 7b. Gambar uji: `docs/modul/hrd/referensi-uji-9des/` (109, 114, 115, 116). Agent C#2, cabang `codex/p29` dari `origin/main`. Database + layar.

**Tujuan:** dialog dokumen sama dengan mockup yang sudah di-ACC Owner, kop SPK memakai identitas Seblak Ngambek, dan tidak ada tombol yang dobel.

## Lingkup
1. **Dialog Sumber dokumen** (`head-office/sumber-dokumen/page.tsx`) dan **Atur dokumen** (`dokumen/page.tsx`) disamakan dengan mockup: Berlaku untuk = segmented control hitam (pola ToggleGroup CK, `supplier/page.tsx:177`); komponen **Switch bersama** baru di `packages/ui` untuk Wajib dibaca / Ikut onboarding / Sumber Template SPK (ganti kotak centang bawaan); garis pemisah kepala/kaki; hasil Uji link hijau/merah di tempat; konfirmasi Nonaktifkan menyebut nama kategori + jumlah dokumen; dialog terpisah "Tidak bisa dinonaktifkan" untuk kategori Template SPK dan tombol Nonaktifkan mati di baris itu.
2. **Atur dokumen:** hapus status "Belum tampil" dan Terbitkan; dokumen langsung tampil dengan aturan bawaan kategori (mockup 7). Sesuaikan database bila ada kolom/aturan terkait.
3. **Sinkron sekarang hanya di Sumber dokumen** (tetap tombol utama merah + RefreshCw seperti sekarang); hapus dari halaman Dokumen (mockup 4e, 6f). Hasil sinkron tetap lewat dialog di Sumber dokumen.
4. **Kop SPK** (`_hrd/salinan-spk.tsx`): logo Seblak Ngambek `/brand/logo.png`, nama "Seblak Ngambek", keterangan HRD, warna merah aplikasi (mockup 8). Jangan ubah `kop-cetak.tsx` milik CK untuk layar CK; buat varian/prop agar CK tetap Snara Food.
5. **SPK versi 1 untuk karyawan lama:** SPK yang ditandatangani karyawan lama (tugas pembaruan, dibuat di P28) tercatat sebagai SPK **versi 1**; versi berikutnya tersimpan sebagai riwayat, SPK lama tidak dicari. Cek skema SPK sekarang; tambah kolom versi bila belum ada, dengan tes SQL.
6. **Tombol aksi tabel** Sumber dokumen (Ubah, Nonaktifkan) dan Dokumen (Atur, Lihat): `AksiBaris` + `ikonAksi` pola CK (ghost 32 px polos, tooltip merah). Hanya ikon yang ada di `ikonAksi` (Atur=ubah/Pencil, bukan Settings2 yang dipakai menu Kolom). Tabel lain dikerjakan di P28, jangan disentuh.
7. Perbarui hub design system: komponen Switch, dan dialog dokumen bila ada aturan baru. Pola CK terkunci: dilarang membuat gaya/ikon baru di luar mockup; bila ada yang tidak punya acuan, tulis di laporan.

## Aturan wajib
- Aturan UI tetap 1-3 pada layar berisi daftar. HP dan laptop sama penting.
- Tes: SQL untuk butir 2 dan 5; Playwright 360/1280/webkit-360 untuk alur dialog (Berlaku untuk, Uji link, Nonaktifkan, Template SPK ditolak), Sinkron hanya di Sumber dokumen, kop SPK. Tes ramping.
- Tangkapan layar ke `docs/modul/hrd/qa-screenshot/p29/`, bandingkan dengan mockup.
- `docs/modul/hrd/DEV-P29.md`, `QA-P29.md`. Commit, push cabang. PM yang menjalankan CI. Laporan maks 15 baris ke `/tmp/ssn-pantau/laporan-C2.txt`.
