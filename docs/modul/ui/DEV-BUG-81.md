# DEV-BUG-81

## Hasil

- Dropdown, saringan, dan popover di dalam popup `@ssn/ui` (`Dialog` dan `AlertDialog`) sekarang bisa diklik. Perbaikannya di komponen bersama, jadi layar tidak perlu mengatur `wadahPopup` sendiri.
- Akar masalah: popup Radix mematikan klik di luar isinya, sedangkan daftar Base UI dipasang di `body` (di luar popup).
- `packages/ui/src/components/wadah-popup.tsx` (baru, berkas bersama) menyediakan wadah di dalam popup. `Select` dan `Popover` di `gaya/b/_ui` memasang daftarnya di wadah itu.
- Escape dan klik di luar popup saat daftar terbuka hanya menutup daftar. Fokus kembali ke dropdown, atau pindah ke isian yang diklik.
- Popup Base UI (`gaya/b/_ui/dialog`) mengosongkan wadah, jadi perilakunya seperti sebelumnya.
- `wadahPopup` manual dihapus dari `Pilihan`, popup Pengajuan saya, dan Verifikasi pengajuan.
- Design hub mendapat bagian "Dropdown di dalam popup".

## Pola yang ditiru

- Cara memasang daftar di dalam popup mengikuti `wadahPopup` yang sudah dipakai di Verifikasi pengajuan, sekarang otomatis.
- Tidak ada tata letak atau tombol baru.

## Batasan yang belum punya pemakai

Dicatat saja, kode tidak diubah.

- Konteks wadah diwarisi Popover dan DropdownMenu Radix di dalam Dialog. Dropdown Base UI (`gaya/b/_ui`) yang ditaruh di dalam isi Popover atau DropdownMenu itu tetap dipasang di wadah Dialog, bukan di dalam Popover atau menunya.
- Pemilih tanggal versi HP masih membuka popup Base UI ke `body`, termasuk bila dipanggil dari dalam Dialog `@ssn/ui`.

## Koreksi 1

- CI #51553749822 merah: 5 tes "ukuran popup" di `tests/bug-80-popup-hapus.spec.ts` mengambil tombol silang sebagai anak ke-4 popup. Anak ke-4 sekarang wadah dropdown (`data-wadah-popup`).
- Tombol silang sekarang dicari lewat `[data-tutup-popup]`. Batas ukuran tidak diubah.
- Tes dan kode lain yang bergantung pada urutan anak popup sudah dicari: tidak ada lagi yang kena. Wadahnya berposisi absolut, jadi tidak memakan baris grid atau jarak antarbagian popup.
- `origin/main` digabung (merge, tanpa rebase, tanpa konflik).

## Popup yang diperiksa

Ikut kena (popup Radix berisi dropdown atau saringan):

- Crew, Lapor kerusakan: Outlet dan Lokasi kerusakan.
- Checkpoint, Koreksi pengambilan: Status akhir.
- Dokumen, Ubah kategori: Langkah onboarding.
- Jadwal, Pakai pola contoh: tombol Kolom (belum disebut di brief).
- Pengajuan saya dan Verifikasi pengajuan: sebelumnya sudah jalan lewat `wadahPopup` manual, sekarang lewat mekanisme bersama.

Tidak kena:

- "Atur Barang" di Penjualan ke outlet, Stok opname, dan saringan di isian pembelian: popup Base UI.
- Jadwal (Riwayat versi, Tambah orang), konfirmasi pengambilan, pengumuman teman, popup konfirmasi tanpa dropdown, maintenance.
- `faktur-pembelian/pengambilan.tsx`: popover tanggal ada di tabel, bukan di popup Radix.

## Sisa untuk PM

- Dua batasan di bagian "Batasan yang belum punya pemakai". Kalau nanti ada pemakainya, perlu diperiksa.
- `apps/web/app/head-office/ambil-barang/layar.tsx:147`: dropdown "Status akhir" tidak punya label terlihat dan kotaknya kosong sebelum dipilih. Sudah begitu sebelum BUG-81, tidak diubah.
- `pnpm jalur seed` gagal di `supabase/seed-p3a.sql` (`ck_simpan_po` menolak peran pengisi data). Di luar BUG-81.
