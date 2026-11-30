# QA P9f · Database Acuan

| Kriteria | Hasil |
| --- | --- |
| Migrasi dari nol | Lulus. Reset Supabase lokal jalur 1 menjalankan kedua migrasi Acuan bersama migrasi fase 1. |
| Regresi SQL | Lulus 522/522 dari 15 berkas. Termasuk tes lama impor awal, stok, dan akses. |
| Hak per peran dan RLS | Inventory bisa menyimpan Draf. Aktivasi, Acuan Baru, hapus, nonaktif, dan impor dibatasi. HRD ditolak dan anon tanpa hak eksekusi. Klien tidak diberi hak tabel baru. |
| Siklus versi dan Packing | Draf tidak digandakan. Aktivasi membuat satu versi Aktif dan memindahkan versi lama ke Diganti. Aktif dan Diganti menolak perubahan lewat RPC Draf. Packing yang dipakai menolak hapus dan Varian terbentuk tanpa duplikasi. |
| Impor | Impor ulang melewati resep yang sudah diimpor, termasuk Draf yang sudah dibuang. Usulan packing lengkap tertaut, dan rincian yang belum lengkap tersedia untuk peninjauan. |
| Perhitungan | 25 kasus SQL identik dengan subset hitungan pada fixture `produksi-acuan.json`. Termasuk pecahan berulang, modal resep tiga tingkat, harga packing dan kemasan, serta penolakan putaran dan tingkat keempat. Tes RPC juga memeriksa perubahan harga kini dan harga beku versi Diganti. |
| Cek kode | Typecheck, lint, unit, dan build lulus. Layar tetap memakai prototipe sehingga tidak ada skenario browser baru. |

Impor Excel asli ke database bersama, penyambungan layar, dan perubahan audit T4 belum diuji. Cabang masih ditahan.
