# QA P14c-4 — Revisi pembayaran

| Butir | Bukti |
| --- | --- |
| BUG-3 · Termin Supplier | Tes memeriksa pilihan aktif dan membandingkan warnanya dengan pilihan lain. Bukti 360/1280 terang dan gelap. |
| BUG-4 · Dialog Bayar | Tangkapan pilihan A dan regresi bayar dari daftar serta detail Faktur. Metode, tanggal, akun, pilihan bukti, dan Simpan tetap dipakai pada alur uji. |
| BUG-5 · Bukti di dialog | Laporan dan Faktur Lunas memakai dialog yang sama. Foto tampil dengan nomor, supplier, dan total. Menutup dialog mempertahankan halaman asal. |
| BUG-2 · Pesan galat | Tes memakai respons teknis tiruan pada pilihan Bayar, rincian metode Supplier, dan simpan Wallet. Pesan aturan pembayaran dan pengaturan yang dikenal tetap tampil. |

[Tangkapan banding](qa-screenshot/p14c-4/) memakai pilihan A yang disetujui Owner. Mockup hanya menyediakan tema terang, sehingga pasangan bertanda gelap membandingkan bentuk mockup terang dengan aplikasi gelap.

## Uji lokal jalur 1

- Checkout terpisah dari commit `1b1f33c` dimulai tanpa hasil build dan tanpa `node_modules`. `pnpm install --frozen-lockfile`, typecheck, lint, tes unit, dan `pnpm jalur build` dengan Turbopack lulus.
- Modul dan worker PDF di hasil ekspor byte demi byte sama dengan aset legacy dari paket. Komponen penampil terpisah dari bundel yang dimuat HTML awal.
- Empat spes regresi Finance mencatat 63 lulus, masing-masing 21 di Chromium 360, Chromium 1280, dan WebKit 360. Tes PDF dan foto lulus di ketiganya. Tangkapan `pdf-halaman-2-*` menunjukkan halaman kedua dari build statis.
- Tes PDF memakai fixture dua halaman. Playwright memeriksa piksel isi kedua halaman, navigasi, dan permintaan modul serta worker yang baru muncul sesudah PDF dibuka. Tes foto memeriksa gambar dimuat dan tidak ada permintaan ke aset PDF.
- Penampil bawaan browser kosong di Chromium 360 dan hanya memperlihatkan halaman pertama di WebKit 360. Worker yang diproses bundler juga gagal. Aset legacy asli disalin ke hasil ekspor agar perilakunya dapat ditinjau dari build statis.

CI, Staging, Safari/Chrome pada HP fisik, dan kiriman Wallet sungguhan belum diuji.
