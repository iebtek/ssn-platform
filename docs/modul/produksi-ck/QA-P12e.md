# QA P12e · Gabungan P12a, P12b, P12c

| Kriteria | Bukti |
| --- | --- |
| Migrasi dan kompatibilitas | Reset Supabase jalur 3 memasang `20261202000100` sebelum `20261202000500`. Seluruh pgTAP lulus (27 berkas, 846 cek), termasuk rekap packing dan larangan Void yang membuat stok minus. |
| Cetak Opname dan Log | Opname memakai baris bahan/varian yang sama pada layar dan cetakan. Tes cetak memeriksa kop, tabel, dan warna lembar saat aplikasi bertema gelap. |
| Beranda | Teks status dan jumlah batch pada **Produksi hari ini** utuh. Tes mengukur area teks di dalam kaki kartu dan memastikan lebar dokumen sama dengan lebar layar. [1280 px](qa-screenshot/p12e/beranda-1280.png) · [360 px](qa-screenshot/p12e/beranda-360.png). |
| Cek proyek | Typecheck, lint, unit, dan build lulus. |
| Playwright terkait | 55 kasus lulus gabungan di Chromium 360/1280 dan WebKit 360. Lima kasus dilewati sesuai kondisi spec (benchmark opsional dan peran operator pada proyek laptop). |

Alur unggah foto memakai Storage sungguhan di Supabase lokal jalur 3. Satu kasus P12a kehilangan sambungan WebKit saat beban laptop tinggi dan lulus pada pengulangan terarah dengan satu pekerja.

Staging, HP fisik, dan hasil printer fisik belum diuji. CI seluruh suite dijalankan oleh PM.

## Tindak lanjut CI 46830376650

- Asersi Acuan Packing memeriksa pasangan Nomor–PK-003, Satuan kemasan–botol, dan Status–Aktif pada lembar baku P12b. Waktu cetak, peran Owner di blok tanda tangan, persetujuan, dan komposisi masih diperiksa.
- Tes konversi Faktur menunggu respons baris untuk ID Faktur uji. Tes stabilo Rencana menunggu daftar ringkas dan katalog produksi sebelum mencari Kencur. Pemeriksaan ukuran, stabilo, dan nilai kolom tetap dijalankan.
- Ketiga spec lulus 42/42 pada Chromium 360, Chromium 1280, dan WebKit 360. Typecheck, lint, unit, dan build lokal lulus.
- Pengulangan terarah lulus 3/3 untuk P8c di Chromium 360 dan 3/3 untuk P10a di WebKit 360. CI ulang belum dijalankan.
