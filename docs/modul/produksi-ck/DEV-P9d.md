# DEV P9d · Beranda Central Kitchen

Beranda menampilkan **Perlu tindakan hari ini** lalu **Ringkasan CK**, dengan urutan sama untuk Owner, Manager, dan Inventory. Data fase 2 mengambil sesi prototipe yang juga dipakai oleh Rencana Produksi, Log Produksi, dan Penjualan. Angkanya diberi label `[Contoh]`.

## Pola tampilan

| Bagian | Contoh yang dipakai |
| --- | --- |
| Kartu angka | `gaya/b/section-cards.tsx`, dengan gradien, `CardAction`, lencana, dan `CardFooter` dua baris |
| Daftar tindakan | `gaya/b/recent.tsx` untuk baris berinisial. Kaki memakai tautan, dengan jumlah dan petunjuk gulir saat isi melewati batas kartu |
| Penjualan vs pembelian | `gaya/b/area-graph.tsx` untuk area dan pola titik, `@ssn/ui/components/chart` untuk grafik dan tooltip, serta `toggle-group` untuk rentang. Rentang tiga bulan merangkum titik per tujuh hari |
| Harga bahan, Waste, dan audit | Kartu dari `gaya/b/_ui/card.tsx` dan `Empty` dari template. Batang dan garis toleransi mengikuti mockup |
| Status | `_bersama/status.tsx` untuk tahap produksi dan stok minus, dengan lencana template berikon untuk status khusus Beranda |

Grafik area dimuat setelah kartu tampil. Cache sesi mengikuti `useMuatDaftar`: kunjungan ulang menampilkan data terakhir sambil mengambil data segar. Template `/gaya` tetap utuh.

## Sumber angka dan jadwal

- Satu fungsi baca `ck_beranda()` memasok saldo di bawah Min atau minus, jadwal dan opname final terakhir, penyesuaian Telat Input dari kartu stok, nilai stok, pembelian final, dan kenaikan harga. Akses memakai pemeriksaan peran CK dan izin harga. Argumen JSON opsional menjaga kompatibilitas dengan pemeriksaan izin RPC CK.
- Nilai stok mengalikan saldo yang dipotong minimum nol dengan harga modal. Pembanding tujuh hari lalu memakai pergerakan bertanggal sebelum atau pada hari pembanding dan riwayat harga saat itu. Harga modal awal dipakai bila belum ada riwayat. Nominal Terbuang bulan berjalan memakai harga modal tersedia saat Beranda dibuka.
- Daftar belanja menempatkan kebutuhan contoh dari Rencana hari ini dan besok di atas stok asli di bawah Min atau minus. Pencocokan Bahan Baku memakai nama setelah awalan `[Contoh]` dilepas. Prototipe belum punya ID master bersama.
- Waste diringkas per produk dengan membagi total waste dengan total hasil standar. Kartu angka memakai rerata persentase produk agar satuan seperti gram dan pcs tidak dicampur.
- Jadwal baru atau yang diubah menyimpan `mulai` sebagai tanggal ISO WIB di JSONB `frekuensi_opname` yang sudah ada. Menerapkan ulang jadwal yang sama mempertahankan patokan sebelumnya. Jadwal lama setiap lebih dari satu hari, pekan, atau bulan memakai Senin 5 Januari 2026 sebagai patokan tetap. Pengulangan setiap satu periode mengikuti kalender biasa. Bulan tanpa tanggal atau urutan hari yang dipilih dilewati.
- Opname hari ini menghitung bahan yang jadwalnya jatuh hari ini. Baris dengan hitungan fisik pada dokumen final hari ini dianggap sudah, termasuk hitungan nol. Peringatan terlewat hilang saat bahan dihitung pada atau setelah tanggal jadwal, atau saat tanggal jadwal berikutnya tiba.
