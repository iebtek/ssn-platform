# DEV P40 — Tes Kompensasi sampai Wallet

- `tests/p40-kompensasi-wallet.spec.ts` membuka Kompensasi sebagai Crew SPV aktif, memilih Staff satu outlet, menyetujui lewat Verifikasi sebagai HRD, dan menandai Sudah TF sebagai Finance dengan PNG fiktif. Layar memakai Supabase Auth, Storage, dan RPC asli pada database lokal. Tes memeriksa bahwa antrean baru muncul sesudah TF.
- Handler Edge `wallet-kirim` asli berjalan dengan penyedia `Deno` untuk tes. Adapter meneruskan RPC pekerja ke fungsi PostgreSQL asli dalam sesi `service_role`. Seluruh HTTP Wallet menuju server tiruan di loopback. Koneksi, pemetaan outlet, dan penundaan antrean selain pengajuan uji berlaku dalam transaksi pekerja dan dipulihkan sebelum commit. Perubahan status pengajuan yang dibuat RPC tetap tersimpan.
- Skenario berhasil memeriksa akun outlet, kategori induk Beban Karyawan di antara dua kategori bernama sama, pengeluaran Rp40.000 dalam IDR, dan nomor pengajuan. Pekerja berikutnya mengambil nol tugas. Database dan layar mencatat keberhasilan dengan satu POST.
- Skenario gagal menyimpan catatan di Wallet tiruan lalu memutus respons POST dan menggagalkan pencocokan pertama. Finance melihat **Gagal** beserta penyebabnya dan menekan **Coba lagi**. Pencocokan berikutnya mengakui ID catatan yang sama. Tes menegaskan urutan POST, GET, GET dan tetap satu catatan. Waktu tunggu dilewati hanya pada baris pengajuan uji.
- Ulangan bersama menemukan bahwa pemberitahuan Kompensasi dapat menambah jumlah belum dibaca milik Manager Maintenance. Tes P36 sekarang mencari pesan berdasarkan nomor laporan dan memeriksa RPC yang menandai pesan itu sebagai dibaca. Pemeriksaan tujuan tautan dan alur Maintenance tetap ada.

## Cara menjalankan

Gunakan database Supabase lokal yang baru dimigrasi pada jalur agent. Contoh untuk C#2.

```sh
export SSN_JALUR=2 NOTA_AI_MODE=contoh
pnpm jalur start
pnpm jalur build
pnpm test:e2e:cepat tests/p40-kompensasi-wallet.spec.ts --repeat-each=3
pnpm exec supabase stop --project-id ssn-ck-jalur-2
```

Adapter pekerja menjalankan fungsi database langsung, sehingga uji ini tidak mengukur autentikasi PostgREST pekerja, pemicu terjadwal, atau koneksi Wallet asli. Kedua skenario berjalan di Chromium 360. Durasi lokal tercatat di [QA P40](QA-P40.md).

## Perbaikan CI 48480123067

- P14c-3 dan P40 memuat modul Edge Wallet yang sama. Dalam satu worker, impor kedua memakai cache modul sehingga `Deno.serve` tidak memanggil penangkap handler P40. Urutan ini mereproduksi `handler is not a function` di lokal. Kedua tes kini memakai `fixture-wallet-edge.ts` untuk menyimpan handler yang sama dan memulihkan lingkungan serta jaringan setiap selesai skenario.
- Chromium dan WebKit juga melaporkan galat di luar tes saat BUG-1 menutup konteks ketika `route.fetch` masih membaca berkas JavaScript. Tes melepas respons yang ditahan lalu menunggu callback rute selesai sebelum menutup konteks. Pengukuran posisi bilah dan pemeriksaan dialog tetap sama.
