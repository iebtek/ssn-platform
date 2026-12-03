# DEV P13f — Kerangka kartu ringkas

PRD 211 memakai pola kerangka dan pengaturan pengurangan animasi dari `_bersama/muat`. Kerangka di `KartuRingkasHariIni` merender judul dan kontrol lipat pada posisi aslinya. Angka, garis segmen, legenda, dan tindakan memakai bayangan. Untuk kartu terbuka, pemanggil memberikan tinggi maksimum area gulir yang sudah dipakai masing-masing kartu.

Kartu tetap memakai susunan angka, legenda, dan isi yang ada saat data siap. Keadaan kosong mempertahankan tinggi alaminya. Salinan terakhir disimpan dalam memori menurut objek akses aktif. Ini memungkinkan kartu memakai data sebelumnya saat dibuka lagi setelah formulir. Akun atau peran baru memakai objek akses baru.

## Wilayah berkas

Komponen bersama, tiga berkas kartu, tes dan dokumentasi P13f, serta `stok-opname/layar.tsx` atas persetujuan PM. Guard layar merender kartu selama dokumen dan jadwal dimuat. Saat daftar gagal, hanya kotak galat daftar yang tampil.

## Perbaikan CI gabungan

Pada run `47054895934`, pembacaan ulang `ck_opname_hari_ini` di `batasiJadwal` masih berada di `route.fetch()` ketika Playwright mengakhiri tes. P13b sekarang memanggil `page.unrouteAll({ behavior: "wait" })` di akhir setiap tes supaya callback selesai sebelum halaman ditutup. P13f memakai langkah yang sama setelah tes melepas respons yang ditahan di `finally`. Pemeriksaan respons dan asersi dalam callback tetap berjalan.

P13f memakai `fulfill` dan `continue` tanpa `route.fetch`. Callback serupa di spec lain diperiksa. P11g sudah menunggu callback di `finally`, sedangkan P13e menunggu respons pembacaan ulang Faktur sebelum melanjutkan pengujian. Perbaikan menyasar P13b dan P13f.

## Sisa untuk PM

Tidak ada perubahan di luar wilayah yang disetujui.
