# QA P9t A · Konfirmasi dari daftar CK

| Cek | Bukti |
| --- | --- |
| Penjualan | Hapus, Final, Void, dan Cetak memakai daftar yang sama. Tes memeriksa URL, posisi gulir saat popup dibuka, hasil Batal/Konfirmasi, status baris, dan nomor nota yang dikirim ke cetak. |
| Stok Opname dan Stok Terbuang | Tes menahan pembacaan isi draf untuk melihat popup tetap di daftar dan tombol Final terkunci sementara. Setelah konfirmasi, Hapus menghilangkan baris, Final menjadi Tersimpan, dan Void menjadi Void. |
| Bahan Baku, Supplier, Pembeli, Acuan Produksi | Tes mempertahankan perilaku Hapus dari daftar, termasuk Batal dan pesan berhasil. |
| Audit menu | Lihat [tabel audit DEV P9t A](DEV-P9t-a.md). |

Tangkapan layar mode terang mengambil dialog Void pada daftar Penjualan, Stok Opname, dan Stok Terbuang di Chromium 360 dan 1280. Cetak diuji dengan pengganti dialog browser yang memeriksa dokumen terpilih. Printer fisik, Safari, dan Staging berada di luar uji lokal ini.

## Hasil perintah

- `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan build lokal melalui `SSN_JALUR=3 pnpm jalur build` lulus. Lint mencatat peringatan bawaan dari main tentang impor yang tidak dipakai di `p8g3-kelompok-wa.spec.ts`.
- Regresi Chromium 360 dan 1280 mencatat 68 dari 70 kasus lulus pada putaran awal, termasuk 14 hasil spec baru. Dua kegagalan berasal dari skenario P5 yang masih mencari tombol Ubah di detail setelah Final ditolak. Tes kini memastikan URL tetap di daftar dan memilih Ubah dari aksi baris. Kedua kasus lulus saat diulang. Pemeriksaan galat stok fisik, simpan, serta foto tetap dijalankan.
