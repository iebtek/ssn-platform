# QA P14c-6 — Cek harga Faktur

| Butir | Bukti lulus |
| --- | --- |
| Selisih nol | Playwright memeriksa **sama dengan PO** dan **sama dengan Faktur** berwarna netral. |
| Perlu cek manual | Playwright memeriksa barang hilang dan tak terbaca, lalu mengganti harga untuk memeriksa selisih rupiah dengan chip barang tetap tampil. |
| Total | Playwright memeriksa selisih total, selisih PO tetap tampil, dan **sesuai nota** hanya ketika perbandingan lengkap. Tes domain memeriksa total yang sama pada tiap jenis kendala. |
| Peringatan | Playwright memeriksa hitungan barang hilang, tambahan, dan tak terbaca. |
| Alasan | Playwright memeriksa pesan saat alasan kosong untuk ketiga tindakan. pgTAP memeriksa penolakan melalui server, persetujuan dengan alasan, harga nota yang boleh disimpan tanpa alasan ketika lengkap, serta **Tanpa nota**. |

## Pemeriksaan lokal

- Typecheck, lint, tes unit, dan build lulus.
- SQL lulus 1.687 tes dalam 43 berkas pada database lokal baru. Pengulangan ini mengisolasi sisa data uji di jalur 2.
- Playwright Chromium HP menjalankan tes terkait Cek harga dan regresi BUG-6. Sebanyak 17 tes lulus dan satu tes khusus mode tanpa konfigurasi penyedia dilewati pada putaran mode Contoh.
- Dua tes P14c-6 lulus di setiap proyek Chromium 360 px, Chromium 1280 px, dan WebKit 360 px. Total enam tes lulus.

## Perbandingan mockup Owner v4

| Lebar | Terang | Gelap |
| --- | --- | --- |
| HP 360 px | [Banding terang](qa-screenshot/p14c-6/banding-360-light.png) | [Banding gelap](qa-screenshot/p14c-6/banding-360-dark.png) |
| Laptop 1280 px | [Banding terang](qa-screenshot/p14c-6/banding-1280-light.png) | [Banding gelap](qa-screenshot/p14c-6/banding-1280-dark.png) |

Tangkapan memakai data nota fiktif dengan barang hilang, barang tambahan, dan total berbeda. Layar HP tetap menampilkan tabel barang tambahan dan tombol Batal dari layar yang sudah ada. Uji lokal memakai mode Contoh dan data rekaan. CI, Staging, pembacaan AI sungguhan, dan perangkat fisik belum diverifikasi.
