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
