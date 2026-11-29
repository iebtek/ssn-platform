# QA P9q — InputAngka ketat sebagai bawaan

- Typecheck, lint, unit test, dan build lulus. Lint masih melaporkan satu peringatan lama pada `tests/p8g3-kelompok-wa.spec.ts`. Unit menguji penolakan huruf, spasi, minus, simbol dan koma bilangan bulat, serta penerimaan Rp dan opsi `bolehNegatif`. Tes penjaga P9o lulus dan kini juga menolak kedua prop lama.
- Matriks menguji 31 jenis isian di tiap ukuran Chromium. Ke-25 jenis dari P9p aktif bersama enam jenis dari Acuan. Matriks akhir lulus 31/31 di Chromium 360 dan 31/31 di Chromium 1280, tanpa `test.fail` atau `test.fixme`. Batch Rencana, Batch Masak, Dipacking, Tidak lolos QC, dan Jumlah Botol 150 ml masing-masing mempertahankan `12` saat koma diketik.
- Matriks menguji pembentukan ribuan, Backspace, huruf, spasi, tempelan `12a`, koma, dan minus. Uji tempel memastikan peristiwa paste benar-benar terjadi.
- Regresi P9o, P8e3, PO, Faktur, Stok Opname/Terbuang, Rencana, Log, dan Penjualan lulus di Chromium 360/1280. Dari 50 skenario, 44 lulus di putaran awal. Enam skenario yang memakai foto lulus saat diulang setelah Storage diaktifkan di Supabase lokal jalur 1.
- Enam skenario Rencana dan Log kembali lulus di kedua ukuran sesudah perubahan empat isian bilangan bulat.
- Staging dan perangkat fisik belum diuji.
