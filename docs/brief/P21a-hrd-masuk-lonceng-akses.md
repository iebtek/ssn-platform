# P21a: Revisi uji HRD (masuk & daftar, lonceng, akses Team Outlet)

> PM 8 Des 2026, ACC Owner. Cabang `codex/p21a` dari `origin/main`. Hanya Staging. Pasangan paralel: P21b (C#3).
> **Acuan visual wajib:** `docs/modul/hrd/referensi-mockup/mockup-hrd-revisi-m0m1.html` bagian R1 dan R4 (laptop dan HP). Pakai komponen aplikasi yang ada; mockup menentukan susunan dan isi.

## Lingkup
1. **Hubungkan akunmu**: `hrd_nama_pendaftar` memuat semua karyawan aktif di outlet itu yang belum punya akun terhubung, **termasuk yang Gmail lamanya sudah ada**. Pendaftar hanya menerima nama (tanpa Gmail atau data lain). Saat HRD menyetujui, Gmail baru menggantikan yang lama dan akses Gmail lama dicabut.
2. **Halaman sukses** setelah kirim data: tanpa ikon centang besar; judul, tiga langkah (Dikirim → HRD memeriksa → Akun aktif), tombol "Segarkan status" berikon refresh, dan Keluar.
3. **Form** Daftar baru dan Data diri: lebar kolom seragam (satu kolom di HP). Nama bank / e-wallet hanya huruf dan spasi (validasi di layar, `packages/domain`, dan server). Nomor tetap angka.
4. **Pratinjau foto** setelah dipilih: kotak pratinjau, klik untuk memperbesar (dialog), Ganti, Hapus.
   - Buat komponen `apps/web/app/_hrd/pratinjau-foto.tsx` dan **commit + push sebagai commit pertama yang hanya berisi berkas itu**, karena C#3 memakainya.
5. **Lonceng pengumuman** di bilah atas, di samping kolom cari: angka belum dibaca, panel pengumuman terbaru, "Lihat semua" ke halaman Pengumuman. Menu sidebar "Pengumuman" Team Outlet dihapus (halamannya tetap ada). Pengirim tetap menulis dari Komunikasi. Pengingat wajib konfirmasi tetap jalan.
6. **Menu Pengguna** dihapus dari sidebar (pindahannya dikerjakan P21b).
7. **Akses Team Outlet untuk pengelola** (Owner 8 Des): akun yang terhubung ke data karyawan tetap punya fitur Team Outlet (lonceng, pengumuman, panduan, data diri, onboarding, pengingat wajib) **apa pun perannya**, ditambah menu perannya. Periksa pemeriksaan `peran = 'crew'` di database dan layar yang menghalangi hal ini. Akun tanpa data karyawan tidak berubah.

## Wilayah berkas
- Boleh: `apps/web/app/masuk/**`, `apps/web/app/outlet/**`, `apps/web/app/_hrd/**`, `apps/web/app/_kerangka/workspace-shell.tsx`, `apps/web/app/gaya/workspaces.ts` dan `navigation.tsx`, `apps/web/app/head-office/data-karyawan/{isian,form-pengajuan}.tsx`, `packages/domain/src/karyawan-*` kecuali `karyawan-resign*`, `packages/db/**` bila perlu, migrasi baru bernomor `202612080001xx`, `tests/**` yang terkait.
- Milik P21b, jangan diubah: `head-office/data-karyawan/{page,detail,persetujuan,data}.*`, `head-office/pengguna/**`, fungsi `hrd_detail_karyawan`, daftar karyawan, resign.

## Selesai bila
- Tes membuktikan: daftar nama memuat karyawan ber-Gmail lama tanpa membocorkan Gmail; setelah disetujui Gmail lama tidak bisa masuk; nama e-wallet berangka ditolak; lonceng menghitung belum dibaca; peran Finance yang terhubung ke karyawan melihat fitur Team Outlet, yang tidak terhubung tidak; akses data orang lain tetap tertutup.
- Onboarding, Panduan, dan SPK **tidak** diubah tampilannya (dibahas terpisah).
- Tulis `docs/modul/hrd/DEV-P21a.md` dan `QA-P21a.md`.

## Tambahan PM (8 Des, dari pertanyaan P21b)
- Alamat lama `/head-office/pengguna/` jangan jadi 404 setelah menunya dihapus: penjaga akses (`masuk/akses.tsx`) mengizinkannya dengan hak akses yang sama seperti Data Karyawan, supaya pengalihan dari P21b berjalan. Sertakan tes.
