# P7u · Inventaris tes CI

Sampel 30 run CI dari `45958126033` sampai `46086968170`. Saat daftar diambil, 17 lulus, 11 gagal, dan 2 masih berjalan. Percobaan pertama run `46085613972` juga dibaca karena sedang diulang. Angka di tabel menghitung skenario yang dilaporkan gagal per proyek, tanpa menghitung ulang baris ringkasan atau percobaan ulang di dalam satu run.

| Tes | Proyek | Galat | Frekuensi | Dugaan sebab dan tindak lanjut |
| --- | --- | --- | --- | --- |
| `area.spec.ts` · area HRD | WebKit 360 | Judul Dashboard Head Office belum terlihat setelah 5 detik. Browser sedang bernavigasi ke `/outlet/`. | 1 di percobaan awal `46085613972` | Akun uji sebelumnya dipakai kembali antarpercobaan. Tes kini memakai akun unik, memeriksa respons peran, dan menunggu URL tujuan. Penyebab navigasi ke Outlet di CI belum terkonfirmasi. |
| `p4-pembelian.spec.ts` · pembelian | Chromium 360/1280, WebKit 360 | Pesan “Dokumen berhasil di-Void.” belum terlihat | 10 per proyek, 30 total di 5 run | Pesan tampil setelah muat ulang baris. Basis langkah 15b sudah menunggu respons baris sebelum memeriksa pesan. |
| `p4-pembelian.spec.ts` · pembelian | Ketiga proyek | `FOTO_TERBUANG_WAJIB` | 6 per proyek, 18 total di 3 run | Fixture lama membuat Terbuang tanpa foto. Fixture di basis sekarang mengunggah foto uji. |
| `p5-stok.spec.ts` · alur stok dan Void patokan | Ketiga proyek | `FOTO_TERBUANG_WAJIB` atau pesan yang diharapkan tak muncul | 9 per proyek, 27 total di 3 run yang sama | Fixture lama dan kontrak foto baru bertabrakan. Basis sekarang memakai fixture foto serta menjaga tes penolakan foto kosong. |
| `bersama-komponen.spec.ts` · rentang, baca saja, aksi | Chromium 360, WebKit 360 | Catatan belum ditemukan saat `toBeDisabled` | 1 Chromium, 2 WebKit di 2 run | Fixture sebelumnya masih dikompilasi saat halaman dibuka. Basis sudah membundel fixture lebih dulu dan menunggu judul React. |
| `p5-ui.spec.ts` · kesamaan komponen | Chromium 360/1280 | Selisih posisi 3,5 px, batas 1 px | 2 per proyek pada `45999152048` | Perbandingan prototipe lama. Langkah 15b mengganti pembanding. Berkas di wilayah C#2. |
| `p5-ui.spec.ts` · kesamaan komponen | Chromium 360/1280, WebKit 360 | Locator status kalender cocok dengan dua elemen | 1/2/1 pada `46085617370` | Locator status terlalu umum pada versi cabang C#2. Temuan untuk C#2. |
| `gaya.spec.ts` · tiga workspace | Chromium 360, WebKit 360 | Hasil audit aksesibilitas berbeda dari daftar kosong | 1 per proyek pada `46085617370` | Perlu bedakan perbedaan kontras saat transisi dari pelanggaran tetap pada cabang C#2. Temuan untuk C#2. |
| `p6k-cache.spec.ts` · data sesi stok | Chromium 1280, WebKit 360 | Sel “Tepung Sesi Uji” belum terlihat | 1 per proyek pada `46085617370` | Urutan pemulihan data sesi atau kesiapan fixture perlu ditelusuri di cabang C#2. |
| pgTAP · hak hapus draf PO/Faktur | SQL | Gagal pada pemeriksaan peran HRD, Logistik, dan akun baru | 8 pemeriksaan pada `45977516978` | Selisih harapan akses pada basis lama. Di luar lingkup tes browser. |

Run lama untuk baris P4 pesan Void adalah `45978965602`, `45984725993`, `45993329558`, `45993831933`, dan `45999152048`. Run foto adalah `45995998128`, `45996021021`, dan `45999140169`. Baris Catatan berasal dari `45999140169` dan `46001899982`. Tiga kegagalan lokal WebKit saat pengukuran 15b sudah ditangani di basis dan lulus uji ulang seperti dicatat di [QA langkah 15b](QA-P345-pangkas.md).

## Bukti yang perlu diketahui PM

Di `46085613972` percobaan pertama, kegagalan terjadi saat membuka akar untuk akun HRD. Pintu aplikasi bisa masuk ke jalur tamu ketika sesi kosong atau pemeriksaan akses gagal. Potongan log tidak memuat respons akses saat kejadian. Perubahan tes mempertahankan akses nyata dan kini membedakan respons peran yang salah dari kegagalan pengalihan yang terjadi sesudahnya.

## Tindak lanjut tinjauan PM

Pemeriksaan sesi dan peran yang gagal saat membuka halaman menampilkan galat koneksi dengan tombol Coba lagi. Tombol menjalankan pemeriksaan yang sama pada halaman tersebut. Sesi kosong yang berhasil diperiksa mengikuti jalur tamu. Peran kosong dengan sesi yang ada mengikuti jalur pencabutan akses.

Galat setelah pengguna aktif mempertahankan peran terakhir dan komponen layar yang sudah tampil. Pemeriksaan berikutnya tetap berjalan pada interval 60 detik. Pemeriksaan awal dilakukan langsung sehingga peristiwa `INITIAL_SESSION` dapat dilewati.

Tes membaca isi respons layanan peran sebelum meneruskannya ke peramban. Chromium dapat membuang isi respons ketika halaman segera berpindah setelah menerima peran.

Pemeriksaan akses membedakan galat sementara dari penolakan sesi. Gangguan jaringan, timeout, dan respons 5xx memakai pesan koneksi. PostgREST melaporkan kegagalan fetch sebagai status 0. Penolakan refresh token atau respons seperti 401 dari pemeriksaan peran di akar dan halaman terbatas mengarahkan pengguna ke Masuk sambil menyimpan jalur, parameter, dan fragmen halaman asal. Halaman publik Outlet dan 404 tampil sebagai tamu saat pemeriksaan menghasilkan penolakan sesi. Perlindungan layar yang sudah aktif berlaku untuk gangguan sementara.
