# P1b bagian 4c · Kebijakan Privasi

Halaman publik `/privasi/` dapat dibuka langsung dari Masuk dan Team Outlet/CK. Konten ikut dalam HTML ekspor statis dan dapat dibaca sebelum pemeriksaan sesi. Tanggal berlaku mengikuti tanggal brief, 26 November 2026. Pengaturan Branding di Google Cloud dikerjakan Owner.

# P1b · Area kerja per peran

Team Outlet/CK terbuka lewat `/outlet/`. Beranda awal memeriksa sesi P1. Pengunjung masuk ke Team Outlet/CK. Owner, Manager dan Inventory mulai di Central Kitchen. HRD dan Logistik mulai di Head Office. Sesudah login dari tautan langsung, aplikasi kembali ke tujuan semula dan memeriksa peran.

Pemilih area, kartu, pencarian dan menu samping memakai daftar grup yang sama. Halaman Head Office juga mencocokkan jalurnya dengan daftar itu sebelum menampilkan konten. Halaman Masuk memakai komponen tombol dan token peringatan yang sudah ada. Menu akun menggunakan footer sidebar, tombol menu dan dropdown dari paket UI. Tidak ada paket tambahan.

Isi variabel build `NEXT_PUBLIC_APLIKASI_LAMA_URL` di Cloudflare dengan alamat awal aplikasi lama, lalu bangun ulang. Kartu dan menu berlabel “di aplikasi lama” membuka alamat tersebut di tab baru. Alamat kosong menonaktifkan kartu. CI memakai alamat contoh, lalu membuat build kedua dengan variabel kosong.

**Pratinjau lokal.** Jalankan server ekspor di port 4189 pada 127.0.0.1. Dengan konfigurasi Supabase QA lokal yang sama dengan build, jalankan `node tests/pratinjau-area.mjs`. Chrome membuka enam tab dengan sesi terpisah per alamat lokal. Di luar Chrome uji, tautan terbuka sebagai pengunjung. Data dan sesi uji dibuat dengan alat QA P1.

# P1 · Login Google, peran dan Staging

## Akses aplikasi

Owner mengundang alamat lengkap akun Google pribadi atau Google Workspace. Database merapikan spasi tepi dan huruf besar. Alias dan domain tetap bagian dari alamat. Peran yang tersedia adalah Owner, Manager, HRD, Logistik, dan Inventory. Undangan dicatat di database tanpa mengirim email. Owner mengabari orang yang diundang secara langsung.

Supabase memanggil `periksa_undangan_baru` sebelum membuat akun. Fungsi memeriksa penyedia Google dan alamat pada daftar undangan. Saat Auth menyimpan akun, pemicu database memeriksa kembali undangan dalam transaksi yang sama dan membuat profil. Custom Access Token memeriksa akun lama setiap kali Auth menerbitkan atau memperbarui token. Kegagalan membatalkan transaksi. [Before User Created](https://supabase.com/docs/guides/auth/auth-hooks/before-user-created-hook)

Profil terhubung ke satu undangan. Fungsi `peran_saya()` membaca peran terbaru berdasarkan identitas sesi. Setiap permintaan tabel menjalankan aturan akses database (RLS). Pencabutan langsung menutup data. Layar memeriksa peran lagi saat tab aktif dan setiap 60 detik selama terlihat. Fungsi `boleh_lihat_harga()` tersedia untuk P2. Penurunan atau pencabutan Owner aktif terakhir ditolak, termasuk ketika dua Owner mencoba bersamaan.

**Pemicu Auth di cloud.** Supabase mendokumentasikan pemicu setelah insert pada `auth.users` untuk membuat profil melalui fungsi milik peran migrasi. Dukungan khusus untuk pemasangan pemicu pada `auth.sessions` di proyek hosted belum terkonfirmasi. Migrasi P1 langsung memakai jalur cadangan untuk sesi. Before User Created memeriksa undangan saat pendaftaran, Custom Access Token menolak token untuk akun yang dicabut, dan RLS memeriksa undangan pada setiap permintaan data. Aktifkan kedua hook di Staging sebelum membuka login Google. [Pengelolaan pengguna Supabase](https://supabase.com/docs/guides/auth/managing-user-data) · [Custom Access Token](https://supabase.com/docs/guides/auth/auth-hooks/custom-access-token-hook)

## Konfigurasi Owner dan PM

| Tempat | Nama | Kegunaan |
| --- | --- | --- |
| Lokal, Supabase CLI | `SUPABASE_AUTH_EXTERNAL_GOOGLE_ENABLED` | Isi `true` ketika menyalakan Google. |
| Lokal, Supabase CLI | `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID`, `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET` | Identitas aplikasi OAuth yang dibuat Owner di Google Cloud. |
| Build web lokal, Worker Staging dan pratinjaunya | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Alamat API dan kunci **publik/publishable** dari proyek yang dituju. Nilai masuk saat build. |
| Repo GitHub → Settings → Secrets and variables → Actions → Variables | `SUPABASE_STAGING_PROJECT_REF` | Referensi proyek yang Owner salin dari dasbor **ssn-staging**. |
| Repo GitHub → Settings → Secrets and variables → Actions → Secrets | `SUPABASE_STAGING_DB_URL` | URI koneksi database proyek yang sama. Pilih **Session pooler** port 5432 untuk runner GitHub IPv4. |

**Login lokal.** Di Google Cloud pilih klien OAuth jenis Web. Daftarkan alamat kembali Supabase lokal `http://127.0.0.1:54321/auth/v1/callback`. Pada instans QA P1 di laptop ini port API adalah 55321. Isi tiga variabel lokal Supabase melalui lingkungan terminal pribadi Owner. Mulai ulang Supabase CLI lokal agar konfigurasi Google terbaca. Di Studio lokal, buka Table Editor → undangan → Insert. Isi alamat akun sendiri dan peran `owner`, biarkan aktif. Pada terminal web, isi kedua variabel publik sesuai instans lokal, jalankan `pnpm build` lalu `pnpm preview` dan buka [halaman masuk](http://127.0.0.1:4173/masuk/). Google mengembalikan browser ke aplikasi dan aplikasi membuka halaman asal. [Konfigurasi lingkungan CLI](https://supabase.com/docs/guides/local-development/local-and-hosted-projects) · [Login Google](https://supabase.com/docs/guides/auth/social-sign-in/auth-google)

**Staging.** Sebelum menyambungkan build, PM memandu Owner memindahkan cabang terbit Worker app ke prod dan mematikan preview untuk Worker itu. Pada ssn-staging, terapkan migrasi melalui alur GitHub di bawah. Di Authentication → Hooks, pilih Before User Created dan fungsi Postgres `public.periksa_undangan_baru`. Pasang juga Custom Access Token dengan `public.periksa_token` agar Auth mengirim alasan pencabutan saat masuk kembali atau memperbarui sesi. Nyalakan penyedia Google saja dan isi kredensial di dasbor. Daftarkan callback Supabase yang ditampilkan di Google Cloud. Atur Site URL ke `https://stag.sngroup.workers.dev`, tambahkan alamat kembali dengan jalur `/masuk/` untuk Staging, pratinjau cabang Worker stag yang dipercaya, dan lokal. Tambahkan undangan Owner pertama lewat Studio seperti di atas.

**Workers Builds.** Hubungkan dua Worker ke akar repo. Di Settings → Build → Branch control pilih cabang sesuai tabel. Untuk stag nyalakan Preview builds, gunakan Worker Previews, isi variabel build publik untuk build cabang utama dan preview. Gunakan Node 26 dan pnpm sesuai packageManager repo. Perintah berikut untuk dasbor masing-masing Worker. [Pengaturan Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/) · [Cabang dan Worker Previews](https://developers.cloudflare.com/workers/ci-cd/builds/build-branches/)

| Worker | Cabang terbit | Build | Deploy | Preview cabang |
| --- | --- | --- | --- | --- |
| stag | main | `pnpm build` | `npx wrangler deploy --env staging` | `npx wrangler preview --env staging` untuk cabang pengembangan termasuk codex/* |
| app | prod, setelah izin Owner | `pnpm build` | `npx wrangler deploy` | Nonaktif |

Kedua Worker melayani aset `apps/web/out`. Nama Worker staging pada Wrangler adalah `stag`. Gunakan Wrangler 4.135 atau lebih baru untuk Worker Previews. Bila dasbor Worker stag lama masih memakai Version URLs, periksa mode preview yang tercantum sebelum PM mengubahnya. Perpindahan mode tersebut bersifat permanen. Log kegagalan preview sebelumnya masih menunggu PM. [Perbandingan mode preview](https://developers.cloudflare.com/workers/previews/compare-workflows/)

**Migrasi Staging.** Setiap push ke main menjalankan workflow Migrasi ssn-staging. Jika salah satu pengaturan repo kosong, GitHub menampilkan peringatan, melewati migrasi dan menyelesaikan workflow dengan status hijau. Jika keduanya terisi, workflow memeriksa referensi proyek di alamat koneksi, port dan nama database sebelum menjalankan `supabase db push`. GitHub mengantrekan migrasi agar dua push tidak berjalan bersamaan.

## Uji lokal

Gunakan Docker dan proyek CLI lokal untuk data uji. Jalankan `pnpm install --frozen-lockfile`, `pnpm exec supabase start`, lalu `pnpm exec supabase test db`. Atur dua variabel publik untuk build web. Jalankan `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build` dan `pnpm test:e2e`. Tambahkan `P1_SCREENSHOTS=1` untuk membuat bukti Chromium. Alamat pada tangkapan disamarkan.

Alat QA di tests/ membuat identitas fiktif lewat Docker dan menukar sesi awal lewat Supabase Auth lokal. Browser menggunakan sesi yang diterbitkan Auth, dan semua permintaan tabel melewati RLS. Alat hanya menerima alamat loopback instans lokal yang dikenal. Sesi uji dikirim melalui memori proses. Alat ini berada di luar aplikasi dan ekspor statis. P1 memakai paket workspace yang sudah ada.

---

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

## P1d — Alamat setelah masuk di Staging

Owner melaporkan bahwa browser kembali ke `/masuk/%2C`. Kode `%2C` mewakili koma di jalur alamat. Asal karakter itu pada transaksi Google pertama belum dapat dipastikan dari bukti yang tersedia. Halaman Masuk membentuk alamat dari `location.origin + "/masuk/"`, dan `masukGoogle` meneruskannya langsung ke Supabase. Tes tombol Google di `tests/akses.spec.ts` memeriksa parameter keluar `redirect_to` dan mengharapkan jalur persis `/masuk/`.

Konfigurasi Auth Staging berisi tiga alamat callback (Staging tetap, pratinjau cabang, dan lokal), masing-masing berakhir dengan `/masuk/`. Dalam `scripts/auth-staging/apply.py`, koma berasal dari penggabungan daftar untuk kolom `uri_allow_list`. Saat membaca balik, skrip membelah daftar di setiap koma. Tidak ditemukan koma pada masing-masing entri. Bukti ini menjelaskan format konfigurasi, tetapi belum mengungkap pengalihan mana yang pertama kali menghasilkan koma di browser Owner.

Penyebab salah layar terkonfirmasi di `apps/web/app/masuk/akses.tsx`. Sebelumnya pintu login hanya mengenali dua ejaan persis halaman Masuk. Setelah sesi aktif, jalur berkoma dianggap area kerja yang hilang, lalu tampilan penolakan peran memakai area kerja pertama sebagai judul. Sekarang pintu login membersihkan koma biasa, koma terenkode, dan garis miring berlebih sebelum Supabase membaca hasil login. Parameter dan fragmen diteruskan ke halaman Masuk. Setelah peran terverifikasi, aplikasi membuka halaman asal yang diizinkan atau beranda pertama sesuai peran.

Pemeriksaan halaman memakai daftar menu yang juga membentuk navigasi. Alamat asing mendapat layar 404 dengan tautan kembali. Pesan penolakan peran tetap tersedia untuk halaman terdaftar. Tidak ada paket baru.
