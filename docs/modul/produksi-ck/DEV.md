# DEV P0e — Faktur Pembelian

Dua kartu bagian memakai warna menu samping. Tiap blok barang memakai warna halaman dan garis tepi. Tambahan 1 memakai komponen dan ukuran bawaan tombol Buat faktur di Daftar Stok untuk keempat tombol aksi. Tingginya 36 px dengan huruf 14 px. Tambah dan Hapus memakai ikon 16 px dan jarak tepi 12 px. Kedua tombol Simpan memakai jarak tepi 16 px. Titik tengah Hapus berada 4 px di bawah titik tengah judul barang. Nilai Subtotal dimulai tepat di bawah labelnya dan tetap sejajar tengah dengan kotak Harga.

Atas permintaan Owner, Ringkasan menyimpang dari template B. Total dan tombol simpan menempel di bawah area gulir agar tetap terjangkau saat memeriksa banyak barang. Bilah tetap mengambil ruang sesuai tinggi isinya, termasuk saat pesan validasi atau status tampil. Di laptop lebarnya mengikuti formulir hingga 1100 px. Di HP bilah selebar layar memperhitungkan area aman bawah. Pilihan **1 B** menempatkan total di baris pertama dan dua tombol berdampingan di baris kedua untuk semua nominal. Label dan nominal tebal masing-masing berukuran 14 dan 20 px di HP, serta 16 dan 24 px di laptop. Di laptop, keduanya sejajar tengah dengan tombol simpan.

Setelah konfirmasi final, isian dan tombol simpan terkunci. Ringkasan bisa menerima fokus keyboard sehingga pengguna masih bisa menggulir faktur. Perubahan memakai paket yang sudah ada.

Untuk mengulang bukti P0e, jalankan `pnpm build` lalu `P0E_SCREENSHOTS=1 pnpm test:e2e`. [Tes tata letak faktur](../../../tests/faktur.spec.ts) · [Bukti visual](qa-screenshot/p0e/)

---

# DEV P0d — Revisi tampilan gaya B

Halaman awal membuka Beranda Central Kitchen. Pemilih workspace membawa pengguna ke Beranda Outlet, Beranda Central Kitchen, atau Dashboard Head Office. Membuka tautan langsung atau menyegarkan halaman mempertahankan konteks workspace dari alamat halaman. Alamat lama gaya B untuk stok dan faktur tetap bisa dibuka.

## Revisi Owner P0d

- Menu samping dan pemilih area kerja mengikuti `SN-Sistem/src/ui/css.html` baris 62–121 serta `src/ui/js-kerangka.html` baris 5 dan 206–232, sesuai ukuran yang disalin PM ke brief. Warna hover, grup terbuka, halaman aktif, dan label berhasil memakai token terang dan gelap. Pencarian tetap di header. [Brief P0d dan tabel ukuran](../../brief/P0d-revisi-owner-gaya-b.md) · [Acuan visual](referensi-gaya/p0d/)
- Pemilih terbuka 12 px dari tepi kanan panel pada lebar mulai 1200 px. Di bawah lebar itu, pemilih terbuka 8 px di bawah tombol. Subjudul mengikuti area kerja aktif, termasuk “HRD & Logistik” untuk Head Office.
- Daftar menu yang sama menyediakan nama grup untuk jejak halaman. Komponen `BreadcrumbLink` dari B memakai tautan ke Beranda area kerja. Halaman terakhir memakai teks tebal. [Komponen sumber](https://github.com/Kiranism/next-shadcn-dashboard-starter/blob/89f4e257650905a3a206f8449757f981bb811306/src/components/ui/breadcrumb.tsx)
- Faktur memakai tiga komponen `Card` dari B dengan lebar paling besar 1100 px. Pada laptop, lima isian tiap barang menempati satu baris. Tombol Hapus memakai warna galat yang dicampur dengan warna teks untuk keterbacaan. Kedua status stok memakai bentuk pil yang sama.
- P0d memakai paket yang sudah ada. Playwright menjalankan hasil build cabang ini pada port lokal 4174, terpisah dari pratinjau manual.

## Dasar tampilan P0c

Dasarnya revisi `89f4e25` Next Shadcn Dashboard Starter, sama dengan P0b. Bentuk kartu, tabel, formulir, panel samping, pola grafik, jenis huruf Geist, dan jarak komponen mengikuti B. Opsi A dan C beserta lisensi dan tangkapan layar P0b masing-masing dihapus. [Sumber template](https://github.com/Kiranism/next-shadcn-dashboard-starter/tree/89f4e257650905a3a206f8449757f981bb811306) · [Lisensi B](../../../apps/web/app/gaya/b/LICENSE.txt) · [Catatan implementasi P0b](https://github.com/iebtek/ssn-platform/blob/b42c286/docs/modul/produksi-ck/DEV.md)

| Bagian | Adaptasi dan alasan |
| --- | --- |
| Panel samping dan pemilih organisasi | Mengikuti `app-sidebar.tsx` dan `org-switcher.tsx`. Daftar organisasi diganti tiga workspace lokal. Logo diberi tautan sendiri karena fungsinya membuka beranda. Di laptop yang menampilkan ikon saja, submenu terbuka di sebelah kanan. Di HP, submenu dan pemilih tersedia di panel geser. |
| Menu dan pencarian | Daftar halaman per workspace menghasilkan tautan, isi pencarian, jejak halaman, serta halaman statis. Grup halaman aktif terbuka otomatis saat navigasi. Label “di aplikasi lama” menandai menu Apps Script. Baris menu dapat bertambah tinggi agar nama panjang dan label tetap terbaca. |
| Tema | Mengikuti tombol ikon, pintasan Ctrl/⌘ + Shift + D, dan transisi lingkaran dari template. Tema awal terang. Browser menyimpan pilihan lokal dan menerapkannya sebelum tampilan pertama. Animasi mengikuti preferensi pengguna untuk mengurangi gerakan. |
| Warna | Token tema memakai tabel P0c. Seri pertama grafik merah sesuai keputusan Owner. Label stok yang perlu perhatian memakai kuning. Warna galat dan warna seri tambahan grafik mengikuti tema Vercel bawaan B. Label sumbu memakai token teks redup. Angka pada diagram lingkaran memakai garis latar tipis untuk menjaga keterbacaan. Nilai kartu angka memakai lebar penuh baris kedua agar nominal dan label tidak terpotong saat panel samping terbuka. |
| Beranda dan halaman kosong | Outlet memakai kartu angka, grafik batang dua seri, dan daftar aktivitas dengan data contoh. Head Office memakai kartu grup untuk mengakses enam menunya. Komponen `empty.tsx` dari B menampilkan nama menu, “Segera hadir”, dan keterangan Apps Script bila berlaku. |
| Teknologi | Komponen bersama yang sudah ada menangani panel geser, dialog, dan pemilih. Data dan tema berjalan di browser tanpa penambahan paket npm. Seluruh halaman diekspor menjadi HTML statis. |

Pada revisi Tambahan 2, tombol Hapus di setiap blok barang memakai ukuran `xs` template B. Tombol dan baris judul sama-sama setinggi 24 px. Keduanya berada di baris yang sama dengan judul di kiri dan tombol di kanan.

## Logo dan ikon

Tambahan 2 memakai PNG asli 920 × 470 di `docs/bahan-desain/logo-seblak-ngambek.png` sebagai masukan. Untuk menghasilkan `apps/web/public/brand/logo.png`, baca piksel RGBA dengan Sharp, lalu lakukan langkah berikut.

1. Mulai dari semua piksel tepi kanvas yang alfa-nya nol. Telusuri tetangga atas, bawah, kiri, dan kanan yang juga beralfa nol. Tandai hasilnya sebagai latar luar.
2. Kelompokkan sisa piksel beralfa nol menurut sambungan empat arah. Beri putih penuh pada kelompok yang seluruh koordinat x-nya kurang dari 260, termasuk lubang kecil pada maskot. Pertahankan piksel asli pada lubang huruf A dan B. Untuk menghaluskan tepi, perluas kedua penanda dari piksel nol ke tetangga beralfa 1–254 secara berlapis menurut jarak empat arah. Saat jaraknya sama, dahulukan latar luar.
3. Pada tepi yang termasuk lubang maskot, campur tiap kanal warna asli di atas putih dengan rumus `bulatkan((warna × alfa + 255 × (255 − alfa)) / 255)`, lalu setel alfa ke 255. Pertahankan nilai piksel asli pada sisi luar, bagian yang sudah buram, dan seluruh area huruf mulai x = 260.

Untuk menghasilkan maskot, mulai dari **logo yang sudah diisi putih**. Terapkan masker poligon berikut memakai komposisi `dest-in` di atas kanvas 920 × 470. Koordinat dihitung dari kiri atas.

```text
M20 16 H241 V211 L253 234 L236 258 L218 280 L195 288 V319
L158 318 L146 320 L127 321 L102 330 L89 328 V300 L20 294 Z
```

Setelah itu potong dari (24, 18) selebar 234 dan setinggi 310 piksel. Paskan hasilnya ke tengah kanvas transparan 192 × 192 dengan Sharp (`fit: "contain"`, interpolasi `kernel: "linear"`, warna pengisi dengan `alpha: 0`). Simpan sebagai `apps/web/public/brand/maskot.png`. Ikon aplikasi dan menu yang diperkecil memakai hasil yang sama. Latar menu terlihat melalui bagian transparan kedua logo, termasuk di mode gelap.

## Menjalankan pratinjau

Dari akar worktree, jalankan `pnpm install --frozen-lockfile`, `pnpm build`, lalu `pnpm preview`. Untuk mengulang pengujian dan menyimpan tangkapan, gunakan `P0D_SCREENSHOTS=1 pnpm test:e2e` setelah build. [Beranda lokal](http://127.0.0.1:4173/)
