# QA P9t B — Konfirmasi daftar dan Faktur Dari PO

- Enam skenario baru lulus di Chromium 360 dan 1280. PO dan Faktur tetap di daftar saat Hapus, Void, dan Simpan Final dibuka, dibatalkan, atau diterapkan. Pemeriksaan mencakup URL, posisi gulir, pencarian yang tetap terisi, alasan Void, pesan hasil, dan baris yang hilang atau berubah status. Cetak PO membuka dialog di daftar dan memakai data PO yang dipilih.
- Pada uji Dari PO, permintaan pilihan ditahan sejak form dibuka dan permintaan barang PO kedua juga ditahan. Pemantau DOM memastikan kerangka penuh dan kartu kosong tidak muncul. Posisi dan tinggi kartu tetap selama barang PO kedua dimuat. Isi lama bertahan hingga isi baru tampil. Membuka ulang form dan mengubah draf manual memakai pilihan dari cache.
- Typecheck, lint, unit, dan build lulus. Lint melaporkan satu peringatan lama pada spec WhatsApp. Regresi PO dan Faktur lulus 14 skenario di Chromium 360/1280, termasuk tes P9j yang diselaraskan. Sesuai arahan lanjutan, pengujian browser dibatasi ke wilayah Bagian B.
- Tangkapan terang 360 dan 1280 ada di [folder P9t](qa-screenshot/p9t/).
- Supabase Staging dan perangkat fisik belum diuji.

## Waktu Faktur

Median tiga sampel per build. Pengukuran ulang berurutan memakai salinan sementara `scripts/ukur/menu-p9h.mjs` yang diarahkan ke jalur 1, satu menu Faktur, dan pemasok serta bahan fiktif yang sama. Profil Chromium 360 × 800, simulasi 4G dan CPU 4× tetap mengikuti skrip P9h. Pengukuran memakai data jalur 1 yang sudah ada.

| Ukuran | Sebelum | Sesudah |
| --- | ---: | ---: |
| Buka daftar | 1.494 ms | 1.468 ms |
| Pindah pertama melalui menu | 487 ms | 481 ms |
| Pindah ulang melalui menu | 151 ms | 146 ms |
| Simpan Final sampai pesan tampil | 529 ms | 521 ms |
| Permintaan API saat membuka daftar | 4 | 4 |

Beban satu menit berada di 3,41–4,04 selama pengukuran ulang. Pada pengukuran awal saat laptop jauh lebih sibuk, buka 2.017 → 2.539 ms dan simpan 976 → 1.525 ms. Angka itu tidak dipakai untuk menyimpulkan pengaruh kode karena beban berubah besar antarputaran.
