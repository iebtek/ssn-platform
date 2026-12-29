# QA P181-C · Pemilih Central Kitchen

Jalur resmi C#5. Bukti lokal dengan data uji dan tema terang disimpan di [qa-screenshot/p181-c](qa-screenshot/p181-c/).

| Kriteria | Bukti |
| --- | --- |
| Pilih satu per satu, Batal menjaga pilihan awal | P4 UI memeriksa pemilihan melalui filter dan pembatalan. P5 memeriksa centang satu bahan, Escape, buka lagi, dan Terapkan. P8a dan P8b mengganti centang massal dengan centang per baris. |
| Kolom lama, Kategori, pagination, dan jumlah terpilih | P4 UI, P8a dan P8f memeriksa kolom atau jumlah terpilih. P88 menguji pagination Stok Opname untuk 10, 11, dan 117 baris serta memastikan tombol Terapkan masih dapat diklik. |
| Cari SKU bahan | P8a menemukan Segel Botol dan Bahan tanpa harga melalui SKU dan menerapkannya. |
| Tema oranye dan lebar popup | Tangkapan 360/1280 dan asersi batas horizontal dari `tests/p181-c-bukti.ts`. Tabel lebar dapat digulir di dalam popup. |
| Seluruh popup memakai kerangka P181-A serta tombol Terapkan (n) | Tertahan pada dukungan kerangka bersama dan kelengkapan data. Rincian ada di DEV. |
| Hak akses, pola Outlet, dan harga saluran | Di luar fase C. Bukti pgTAP 94/94 untuk harga saluran tercatat pada QA P181-A. |

Belum diuji pada iPhone fisik atau melalui login Google sungguhan. Bukti ini mencakup perubahan parsial P181-C pada popup yang dipakai saat ini.

## Hasil pemeriksaan

- `pnpm typecheck`, `pnpm lint`, `pnpm test`, pemeriksaan tipe tambahan CI, dan `pnpm build` lewat `pnpm jalur build` lulus. Unit mencatat 929 lulus dan 4 dilewati.
- Chromium 360 dan 1280 px masing-masing 11 skenario lulus berdasarkan hasil akhir per skenario. Putaran awal masing-masing 9 lulus dan 2 terhalang HTTP 503 pada unggahan foto uji. Setelah penyimpanan lokal dinyalakan, empat skenario yang diulang di tiap ukuran lulus, termasuk kedua skenario yang sempat terhalang. Hasil awal yang lulus untuk pagination dan Acuan digabung dengan hasil ulangan akhir.
- [CI cabang](https://github.com/iebtek/ssn-platform/actions/runs/52459889163) dijalankan pada commit kode `438bcb56`. Cabang dipilih untuk pemeriksaan kode dan web. Cakupan database bernilai `false`, sehingga tes P179 di workflow CI dilewati. CI masih berjalan saat QA lokal dicatat.
