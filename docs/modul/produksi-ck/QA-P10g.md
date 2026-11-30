# QA P10g · Kartu barang stok di HP

| Kriteria | Pemeriksaan |
| --- | --- |
| Kartu 360 px | P5 UI memastikan kartu muat tanpa gulir mendatar, label mengikuti posisi visual, Tab mengikuti urutan isian, serta tombol hapus berada di kanan bawah. |
| Konversi | P5 UI memasukkan dua satuan pada Opname dan memilih satuan alternatif di Terbuang. Hasil konversi terlihat di bawah isian jumlah. |
| Detail baca | P5 UI membuka dokumen tersimpan dan Void pada kedua menu, lalu memeriksa kartu, lebar, dan keadaan baca saja. |
| Tampilan 1280 px | P5 UI menjalankan cek tabel dan jarak sel. Tangkapan dari cabang awal dan hasil P10g dibandingkan dengan data uji yang sama. |

Perbandingan tangkapan memakai build awal dan build P10g dengan data dan ukuran layar yang sama. Pada 1280 px, PO, Faktur, dan Stok Opname identik piksel demi piksel. Selisih gambar Stok Terbuang 1280 dan PO/Faktur 360 masing-masing di bawah 0,03%, dengan susunan yang sama.

Typecheck, lint, tes unit, dan build lulus. Seluruh skenario P4 UI, P4 Pembelian, Alur Stok, P5 Stok, P5 UI, dan Keseragaman Daftar lulus di Chromium 360 dan 1280 px. Tes kartu khusus HP berjalan pada 360 px. Alur P5 sempat berhenti saat membaca daftar Stok Terbuang karena migrasi view P10a (`20261129000500`) belum terpasang di backup jalur 2. Setelah migrasi diterapkan lokal, P5 Stok dan P4 Pembelian lulus ulang 10/10 pada kedua lebar.

| Layar | 360 px | 1280 px |
| --- | --- | --- |
| Stok Opname | [Tangkapan](qa-screenshot/p10g/stok-opname-360.png) | [Tangkapan](qa-screenshot/p10g/stok-opname-1280.png) |
| Stok Terbuang | [Tangkapan](qa-screenshot/p10g/stok-terbuang-360.png) | [Tangkapan](qa-screenshot/p10g/stok-terbuang-1280.png) |
| Purchase Order | [Tangkapan](qa-screenshot/p10g/purchase-order-360.png) | [Tangkapan](qa-screenshot/p10g/purchase-order-1280.png) |
| Faktur Pembelian | [Tangkapan](qa-screenshot/p10g/faktur-pembelian-360.png) | [Tangkapan](qa-screenshot/p10g/faktur-pembelian-1280.png) |

Tes kartu lulus ulang di Chromium dan WebKit 360 px. Chromium memeriksa seluruh urutan Tab. WebKit tetap memeriksa Tab antarisian teks Opname dan memakai fokus langsung pada kontrol yang mengikuti preferensi fokus sistem.

Timeout CI saat klik pertama Hapus Bahan Baku tidak muncul dalam delapan pengulangan WebKit di cabang P10g. Tes Bahan Baku dipertahankan. Penyebab timeout di CI belum terkonfirmasi.

Perangkat fisik, login Google, dan pratinjau cabang belum diuji.
