# DEV P9r — Inventori Stok

- Inventori Stok memakai tampilan dan perilaku daftar persediaan yang sudah ada. Perubahan meliputi nama menu CK, hasil pencarian, judul, label tabel, rute, tautan kembali, dan teks pada panduan. Tautan yang relevan di Beranda, Bahan Baku, Acuan Produksi, Pembelian, Penjualan, Opname, dan Terbuang mengarah ke rute atau istilah terbaru sesuai konteks.
- Ekspor Next.js menyalin `apps/web/public/central-kitchen/daftar-stok/index.html` ke folder aset Cloudflare. Halaman kecil itu meneruskan query string dan fragmen dengan `location.replace`, sehingga tombol Kembali browser melewati halaman pengalih. Halaman menyediakan tautan manual ke daftar untuk browser tanpa JavaScript.
- Identitas internal tabel dan RPC, termasuk `ck_daftar_stok`, tetap sama. Parameter aplikasi tetap diteruskan, termasuk `?stok=` yang dipakai Detail Stok.

## Sisa untuk PM

- `apps/web/app/gaya/b/pie-graph.tsx:27`, `apps/web/app/gaya/b/stok/page.tsx:12`, dan `apps/web/app/gaya/stock-table.tsx:155` adalah contoh gaya lama. Label di situ disimpan karena rute tersebut tidak muncul di menu CK atau pencarian CK.
- `tests/p9d-beranda.spec.ts:109` merujuk area daftar milik kartu **Stok perlu dibeli**. Frasa itu dibentuk dari awalan aksesibilitas **Daftar** dan judul kartu yang berbeda dari Inventori Stok.
- `scripts/ck/ukur-kecepatan.mjs:21,172` masih menunjuk alamat lama. Pengalihan akan tetap bekerja, dan pengukuran berikutnya perlu langsung memakai rute baru agar waktu pengalihan tidak ikut terukur.
- `scripts/ci/checks.py:16` dan `scripts/ci/test_checks.py:80` masih memetakan folder lama. Folder baru masuk jalur regresi penuh bawaan CI sampai pemetaan diperbarui.
- Foto di panduan pengguna dan laporan lama bisa menampilkan nama sebelum P9r. Teks panduan aktif sudah diperbarui.
