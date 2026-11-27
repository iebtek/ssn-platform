# Fondasi layar CK untuk gelombang 1

## Wilayah kerja

| Agent | Folder di `apps/web/app/central-kitchen/` | Alamat |
| --- | --- | --- |
| C#1 · Data induk | `bahan-baku/`, `supplier/` | `/central-kitchen/bahan-baku/`, `/central-kitchen/supplier/` |
| C#2 · Pembelian | `purchase-order/`, `faktur-pembelian/` | `/central-kitchen/purchase-order/`, `/central-kitchen/faktur-pembelian/` |
| C#3 · Stok | `daftar-stok/`, `stok-opname/`, `stok-terbuang/` | `/central-kitchen/daftar-stok/`, `/central-kitchen/stok-opname/`, `/central-kitchen/stok-terbuang/` |

Ganti isi halaman di folder sendiri. Letakkan komponen khusus layar di folder itu. Sepakati dulu perubahan ke `_bersama/`, `packages/db` atau konfigurasi bersama dengan PM. Rute di atas memakai pintu peran P1 untuk Owner, Manager dan Inventory. Produksi dan Penjualan ke Outlet masih memakai halaman dinamis. Contoh lengkap komponen ada di `/central-kitchen/contoh-komponen/`. Cari “Contoh” dari menu CK untuk membuka contoh komponen atau prototipe gaya B.

## Menyalakan jalur

Gunakan Docker Desktop, Node 26 dan pnpm sesuai versi di package.json. Jalankan dari akar worktree masing-masing. Satu jalur dimiliki satu agent. Untuk menggunakan aplikasi lama dalam uji regresi, siapkan alamat publik fiktif seperti pada CI sebelum build dan saat tes.

```sh
export SSN_JALUR=1
export NEXT_PUBLIC_APLIKASI_LAMA_URL=https://example.org/
pnpm install --frozen-lockfile
pnpm jalur start
pnpm jalur seed
pnpm jalur build
pnpm preview
```

Buka alamat pratinjau pada tabel. Di terminal kedua worktree yang sama, ekspor nomor jalur dan alamat aplikasi lama yang sama. Jalankan `pnpm jalur test tests/p3a-fondasi.spec.ts`. Untuk regresi dengan alamat aplikasi lama terisi, gunakan `pnpm jalur test --grep-invert "alamat kosong"`. Set `P3A_SCREENSHOTS=1` untuk merekam tangkapan Chromium. Akhiri pratinjau dengan Ctrl+C dan jalankan `pnpm jalur stop` untuk menghentikan layanan jalur itu.

| Jalur | Project Docker | Port API / Postgres | Pratinjau | Playwright |
| --- | --- | --- | --- | --- |
| 1 | ssn-ck-jalur-1 | 60101 / 60102 | http://127.0.0.1:4210 | 4211 |
| 2 | ssn-ck-jalur-2 | 60201 / 60202 | http://127.0.0.1:4220 | 4221 |
| 3 | ssn-ck-jalur-3 | 60301 / 60302 | http://127.0.0.1:4230 | 4231 |

Jalur memulai Postgres, Auth, REST dan gateway lokal. Build memakai konfigurasi publik jalurnya. Tiap worktree memiliki hasil build sendiri di `apps/web/out`. Tanpa pilihan jalur, pratinjau memakai 4173 dan Playwright memakai 4174. Untuk login uji panggil `storagePeran("inventory")` dari `tests/local-auth.mjs` saat membuat konteks Playwright. Gunakan nama peran huruf kecil. Pembuatan sesi dibatasi ke Supabase lokal.

## Data contoh

`pnpm jalur seed` memuat satu transaksi SQL atomik lewat fungsi P2b. Supplier dan bahan memakai awalan [C#1]. SKU P3A-CONTOH memiliki satuan gram, pak (500 gram), dan dus (5.000 gram). PO dan faktur terkait berisi 2 pak, lalu opname menghitung 990 gram. Pemuatan ulang melewati paket contoh yang sudah ada sehingga nomor dokumen dan stok tidak berlipat. Data yang disunting saat mencoba layar tetap tersimpan. Untuk mengulang dari kondisi awal, periksa nomor jalur lalu jalankan `pnpm jalur reset-jalur`. Perintah ini mengosongkan seluruh database lokal jalur tersebut termasuk akun uji, menjalankan migrasi, lalu memuat contoh baru.

## Memakai komponen

Impor komponen klien dari `../_bersama/dokumen` dan `../_bersama/isian`. Halaman contoh memperlihatkan sambungan antara data, tombol, dan isian.

- `DaftarDokumen` menerima judul, aksi `buat`, daftar status dan baris berisi id, nomor, tanggal ISO dan status. Untuk kolom khusus pasangkan judul di `kolom` dengan isi di `sel`. Filter tanggal inklusif dan status bekerja atas daftar yang diberikan. Ambil semua halaman data yang dibutuhkan dari database. Kirim `memuat` atau `galat` selama permintaan.
- `FormDokumen` menerima tanggal beserta fungsi pengubah, nomor, status, kepala tambahan, baris barang sebagai children, dan ringkasan. Hubungkan `simpan(draf)` serta `batalkan(alasan)` ke fungsi simpan layar. Hilangkan aksi yang tidak berlaku untuk status dokumen. Selama permintaan berlangsung, kirim `sibuk`. Tampilkan peringatan dari hasil RPC lewat `peringatan`.
- `Pemilih` untuk Bahan atau Supplier menerima pilihan ber-ID, nama, SKU dan satuan bila ada. `pilih(id)` mengembalikan ID pilihan. `JumlahSatuan` menerima satuan dasar dan konversi langsung ke dasar dari domain, teks jumlah Indonesia, satuan aktif, serta `ubah(jumlah, satuan)`.
- Gunakan `formatTanggal` untuk tanggal database berbentuk YYYY-MM-DD, `formatNumber` untuk jumlah, dan `formatRupiah` untuk harga. Beri `Harga` nilai `boleh` dari `await bolehLihatHarga()`. Mulai dengan false selama izin belum diketahui. Untuk tabel, sembunyikan juga definisi kolom harga. Proteksi harga di database tetap berlaku.

## Membaca dan menyimpan

`@ssn/db` mengekspor `bacaCK("ck_bahan")` dan view CK lain dengan tipe baris sesuai nama view. Gunakan filter dan pagination PostgREST sebelum await. Gunakan `rekapStok(mulai, akhir)` untuk rekap periode. Untuk keduanya periksa `error` dan tampilkan `pesanGalatCK(error)`.

```ts
const hasil = await jalankanCK("ck_simpan_faktur", {
  tanggal, supplier_id, draf, baris: [{ bahan_id, satuan, qty, harga_satuan }],
});
```

`jalankanCK` memeriksa bentuk input saat typecheck, mengembalikan id, nomor, status dan daftar peringatan, serta melempar Error berbahasa Indonesia saat gagal. Tampilkan `error.message` pada layar lalu biarkan pengguna memperbaiki isian. Untuk Void kirim id dan alasan_void. Rincian STOK_MINUS memuat dokumen, barang, jumlah tersedia, jumlah diminta, dan padanan satuan. Kontrak SQL selengkapnya ada di DEV-P2b.md.
