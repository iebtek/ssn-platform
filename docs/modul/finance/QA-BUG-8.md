# QA BUG-8 — Catatan Wallet ringkas

| Kriteria | Bukti lokal |
| --- | --- |
| Catatan Wallet berisi barang, supplier, dan BYR | Uji SQL dan HTTP tiruan memeriksa isi persis, termasuk pembayaran gabungan. Nomor Faktur, tautan, dan nama pengguna tidak dikirim. |
| Batas 255 karakter | pgTAP memakai ringkasan Unicode lebih dari 255 karakter dan memastikan supplier contoh serta nomor BYR utuh. |
| Pencocokan pembayaran lama | Simulasi migrasi dengan `LOAD 'safeupdate'` mempertahankan snapshot lama persis dan tidak mengubah catatan dari record yang sudah tercatat. Wallet tiruan menemukan record versi lama tanpa POST baru. Jika keduanya kosong, POST memakai catatan baru. Respons putus kemudian ditemukan tanpa POST kedua. Dua record yang cocok menahan pengiriman ulang. |
| Sesi TES | Tes SQL sesi TES tetap lulus. Pratinjau dan catatan pendek mempertahankan nama supplier contoh yang memuat kata TES. |
| Dialog Bayar | Playwright memeriksa gabungan dua Faktur melalui RPC lokal. Kotak Akan dicatat menampilkan barang, supplier, dan `BYR-…`. [360 px](qa-screenshot/bug-8/catatan-360.png) · [1280 px](qa-screenshot/bug-8/catatan-1280.png) |

Lulus 1.711 pgTAP, uji bersamaan dengan `safeupdate`, 10 tes pembayaran pada Chromium 360/1280, dan 8 tes Wallet tiruan serta dialog label pada Chromium 360. Dua kegagalan awal pratinjau memakai nomor Faktur tiruan `FP-UJI-…`, yang tidak pernah dibentuk database. Fixture kini memakai `ck.nomor` dan kedua profil lulus. Typecheck, lint, unit, dan build lulus.

Reset database jalur 3 selesai. Seed CK opsional sesudah reset masih berhenti pada fixture PO lama. Tes terkait memakai fixture sendiri. Staging dan Wallet asli tidak dihubungi.
