# DEV P13f — Kerangka kartu ringkas

PRD 211 memakai pola kerangka dan pengaturan pengurangan animasi dari `_bersama/muat`. Kerangka di `KartuRingkasHariIni` merender judul dan kontrol lipat pada posisi aslinya. Angka, garis segmen, legenda, dan tindakan memakai bayangan. Untuk kartu terbuka, pemanggil memberikan tinggi maksimum area gulir yang sudah dipakai masing-masing kartu.

Kartu tetap memakai susunan angka, legenda, dan isi yang ada saat data siap. Keadaan kosong mempertahankan tinggi alaminya. Salinan terakhir disimpan dalam memori menurut objek akses aktif. Ini memungkinkan kartu memakai data sebelumnya saat dibuka lagi setelah formulir. Akun atau peran baru memakai objek akses baru.

## Wilayah berkas

Komponen bersama, tiga berkas kartu, tes dan dokumentasi P13f, serta `stok-opname/layar.tsx` atas persetujuan PM. Guard layar merender kartu selama dokumen dan jadwal dimuat. Saat daftar gagal, hanya kotak galat daftar yang tampil.

## Sisa untuk PM

Tidak ada perubahan di luar wilayah yang disetujui.
