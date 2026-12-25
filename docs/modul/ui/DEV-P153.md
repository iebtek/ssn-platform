# DEV-P153 · Judul kolom Aksi dan stepper berwarna

## Perubahan

1. **Judul Aksi (1 A).** `TabelKartuRingkas` selalu menampilkan judul **Aksi**, rata kanan, di laptop dan HP. Perubahan di komponen bersama berlaku untuk semua pemakainya. Tabel tanpa aksi tetap tanpa kolom Aksi.
2. **Stepper (4 A).** `_hrd/absensi/stepper.tsx`: garis sesudah langkah selesai hijau, keterangan Selesai hijau tebal, Sekarang warna peringatan tebal, Belum abu. Dipakai Absenkan teman dan Daftar freelance baru. Memakai token `success-foreground` dan `warning-foreground` yang sudah ada.
3. Design Hub: kalimat "belum diterapkan di aplikasi" diganti.

## Audit pemakai `warnaLangkah`

Tidak diubah karena tidak punya keterangan Selesai/Sekarang:

- `masuk/pendaftar/page.tsx`, `periode-gaji/periode.tsx`, `faktur-pembelian/progres-nota.tsx`: tanpa garis penghubung.
- `data-karyawan/form-pengajuan.tsx`, `_bersama/status-dokumen.tsx`: garis sesudah langkah selesai sudah hijau.

## Keputusan teknis

Tebal garis stepper tetap 1 px (Hub `.stp` memakai 2 px). Brief hanya meminta warna.

## Sisa untuk PM

- CI 51725135939 gagal di `p91-rute-koreksi` karena tes lama bergantung waktu muat: menu Aksi memang ada di tab Catat. Tes sekarang membuka menu itu dan memastikan Koreksi tidak ada. Kode aplikasi tidak diubah.
- `supabase/seed-p3a.sql` gagal di jalur 3 sesudah reset: "Aksi pembelian ini hanya dapat dilakukan Owner, Manager, atau Purchasing." Berkas di luar wilayah P153, tes P153 membuat datanya sendiri.
- Penugasan tidak menyebut nomor agent, jadi berkas `/tmp/ssn-pantau` tidak ditulis. Tes lokal memakai jalur 3.
