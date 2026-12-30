# DEV-P176-G · Terima Mutasi Outlet

## Hasil

- Menambah migrasi berurutan `20261230090000_p176g_koreksi_terima_mutasi.sql` tanpa mengubah migrasi P176-E/F.
- Menjaga cek `Stok Terbuang`, `Kirim Mutasi`, dan `Terima Mutasi` pada penghapusan bahan serta pemakaian outlet.
- Mengunci baris induk Kirim Mutasi lebih dulu, lalu bahan, saldo, dan tugas. Simpan ulang dengan payload berbeda ditolak. Penerimaan paralel tidak dapat melebihi sisa.
- Crew hanya dapat membuat, memfinalkan, menghapus Draf, dan Void pada outlet tujuan dari sesi. Owner, Manager, dan Purchasing dapat mengelola penuh serta menutup sisa. Finance hanya membaca dan mencetak Final. Logistik dan Inventory ditolak server.
- Tutup sisa memiliki alasan wajib dan pilihan Kembali, Hilang, atau Rusak. Opsi dan simpan menolak kiriman yang sudah ditutup. Draf Terima Mutasi menahan Tutup sisa tanpa membuat Draf buntu.
- Final pertama menutup tugas sekali sambil mempertahankan bukti dan pelaku serah asli. Void dengan bukti tetap boleh. Tugas dibuka kembali hanya tanpa bukti dan tanpa Final lain. Minus historis ditolak.
- Harga modal kosong dapat ditetapkan setelah penerimaan atau pengembalian. Penetapan harga memakai tanggal penetapan dan tidak membuat gerakan stok fisik kedua.
- Daftar/detail/opsi menampilkan jumlah kirim, diterima, sisa, ditutup, status penutupan, alasan Void, tanggal kirim, dan harga snapshot. Cetak Final menampilkan harga dan total bila semua harga tersedia.
- Menu Crew menempatkan Terima Mutasi sesudah Stok Opname. Ikon memakai `PackageOpen`. Design Hub, `workspaces.ts`, `workspaces.test.mjs`, P137, P14z, dan spec P176-G sudah diselaraskan.
- P86 membaca batas tanggal dari respons server dan tetap membuktikan hari ini nonaktif dengan kalender mundur lintas bulan atau tahun WIB.

## Pola yang ditiru

- Daftar meniru Kirim Mutasi dengan `TabelCK`, `RentangTanggal`, `ProductFilter`, pagination bersama, dan `AksiBaris`.
- Detail dan formulir meniru Kirim Mutasi dengan `KepalaDetail`, `KartuCatatan`, `TabelGeser`, `InputAngka`, `PilihTanggal`, `Pilihan`, dialog bersama, dan `BilahAksi`.
- Tutup sisa meniru dialog keputusan pada prototipe Kirim Mutasi. Cetak meniru `TabelCetakPembelian` dengan kop Seblak Ngambek.

## Uji lokal

- `pnpm typecheck` lulus 4 paket.
- `pnpm lint` lulus tanpa error. Ada 3 warning lama pada berkas referensi.
- `pnpm test` lulus 91 tes.
- `SSN_JALUR=4 pnpm jalur test-db` lulus 125 berkas dan 5.181 tes setelah reset database lokal jalur 4.
- `SSN_JALUR=4 node tests/p176g-kunci-bersamaan.mjs` lulus. Dua Final paralel hanya menghasilkan satu penerimaan.
- `SSN_JALUR=4 pnpm jalur build` lulus.
- Playwright Chromium 360 lulus 73 dari 77 tes dengan 4 skip yang memang disaring proyek. Chromium 1280 lulus 74 dari 77 dengan 3 skip. WebKit 360 lulus 23 dari 77 dengan 54 skip karena matriks proyek.
- Screenshot tersimpan di `docs/modul/outlet/qa-screenshot/p176-g/` untuk Chromium 360 dan 1280, terang serta gelap.

## Sisa untuk PM

- Uji iPhone asli, login Google sungguhan, dan CI belum dijalankan.
- Tidak ada perubahan ke Staging, Production, data asli, akun, atau model.
