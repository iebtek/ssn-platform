# QA-BUG-77 · Popup detail Pengajuan saya

## Kriteria brief

| Kriteria | Hasil | Bukti |
|---|---|---|
| Kepala berisi judul, status berikon, dan X | Lulus | P127 menguji X 36×36, fokus awal, Escape, dan pemulihan fokus. Tangkapan tiga pemakai menunjukkan judul, status berikon, dan X sesuai susunan mockup. |
| Rincian memakai pasangan label-nilai dan urutan yang diminta | Lulus di tes browser | P127, P40, dan P57 memeriksa urutan dan pasangan `dt`/`dd` untuk data skenario masing-masing. |
| Alasan pengaju berada di kotak muted | Lulus | P127 memeriksa label Alasan pengaju. Tangkapan terang dan gelap menunjukkan kotak alasan dibedakan dari latar dialog, seperti pada mockup. |
| Informasi pengajuan, catatan pemeriksa, dan Bukti terkelompok pada mode lihat/keputusan | Lulus | P127 memeriksa judul `Informasi pengajuan` dan isi setiap kotak bergaris pada mode lihat dan keputusan. Blok tidak muncul saat `ajuan.info` kosong. Kelompok Bukti hanya tampil pada mode lihat saat ada berkas. |
| Mode keputusan mempertahankan isian dan kaki aksi | Lulus | P127 memeriksa tombol bukti langsung, galat saat berkas gagal dibuka, isian catatan, dan Setujui/Batal. P89 memeriksa Tolak, isian penerima, pengiriman satu kali, dan posisi bilah aksi. Tangkapan mencakup Setujui. |
| Pemakai Pengajuan saya, Verifikasi pengajuan, dan Finance tercakup | Lulus di tes browser | P127 memeriksa Pengajuan saya dan Verifikasi pengajuan. P40 dan P57 memeriksa detail Kompensasi di Finance. |
| Hub diperbarui | Lulus | `docs/panduan/design-system/index.html` memuat pola popup dan tautan mockup BUG-77. |
| Tes P40 dan P57 memeriksa label serta nilai | Lulus di tes browser | P40/P57 memeriksa seluruh `dt` dan `dd` dengan `toHaveText`, termasuk Tanggal, Yang tidak masuk, Penerima, dan Nominal. |
| Isi panjang bergulir pada HP 360×520 | Lulus | P127 mengukur bahwa isi lebih tinggi dari area gulir, mencapai teks terakhir sepenuhnya, dan memeriksa X tetap terlihat. |

## Tes wajib

- `pnpm typecheck` lulus, 4 paket berhasil.
- `pnpm lint` lulus dengan 3 peringatan lama di dokumen mockup yang tidak terkait BUG-77.
- `pnpm test` lulus, 451 tes lulus dan 2 dilewati.
- `pnpm build` lulus, 75 rute berhasil dibuat.
- `pnpm test:e2e:cepat` di jalur C1 lulus 33 skenario, dengan tiga skenario tangkapan dilewati saat `P127_GAMBAR` kosong. Cakupan mencakup `p127-popup`, `p40-kompensasi-wallet`, `p57-transfer-karyawan`, `p89-popup`, `p89-revisi`, dan `p47-riwayat-banding`.
- Enam berkas yang sama lulus 30 skenario di Chromium 1280 dan 30 di WebKit 360. Pada masing-masing profil itu, tiga skenario Wallet khusus Chromium 360 dan tiga skenario tangkapan dilewati.
- Pengambilan gambar lewat `P127_GAMBAR` lulus 11 skenario, termasuk tiga skenario tangkapan. Tiga kombinasi ukuran dan profil yang tidak cocok dilewati. Build khusus C1 memakai konfigurasi Supabase lokal. Storage diaktifkan untuk unggah bukti pembayaran P40.
- `git diff --check` lulus.

## CI 51058336950, percobaan 1

Chromium 1280 terhenti sebelum Playwright berjalan. Saat mengunduh `public.ecr.aws/supabase/edge-runtime:v1.79.5`, registry mengembalikan `toomanyrequests: Data limit exceeded`. Percobaan berikutnya ke endpoint token registry habis waktu. Tahap unggah juga gagal karena `blob-report/chromium-1280.zip` belum terbentuk. Ketiga bagian WebKit 360 lulus pada commit `835f525e`.

## Tangkapan dan perbandingan mockup

30 PNG sintetis di [bukti-bug-77-info](bukti-bug-77-info/). Tangkapan lama tanpa blok info tetap berada di [bukti-bug-77](bukti-bug-77/). Dimensi tiap PNG diverifikasi. Data tangkapan memakai nilai sistem sintetis `Sakit ke-2 bulan ini`. Pembanding utama adalah [galeri mockup BUG-77](referensi-mockup/batch-22des/bug-77/mockup-popup-pengajuan.html). Pada ukuran atau tema yang tidak punya pasangan mockup setara, susunan dibandingkan dengan contoh terdekat.

| Tampilan | 1280×720 | 360×800 | 360×520 |
|---|---|---|---|
| Pengajuan saya · Kompensasi | [terang](bukti-bug-77-info/pengajuan-kompensasi-1280x720-terang.png) · [gelap](bukti-bug-77-info/pengajuan-kompensasi-1280x720-gelap.png) | [terang](bukti-bug-77-info/pengajuan-kompensasi-360x800-terang.png) · [gelap](bukti-bug-77-info/pengajuan-kompensasi-360x800-gelap.png) | [terang](bukti-bug-77-info/pengajuan-kompensasi-360x520-terang.png) · [gelap](bukti-bug-77-info/pengajuan-kompensasi-360x520-gelap.png) |
| Pengajuan saya · Banding satu bukti | [terang](bukti-bug-77-info/pengajuan-banding-1280x720-terang.png) · [gelap](bukti-bug-77-info/pengajuan-banding-1280x720-gelap.png) | [terang](bukti-bug-77-info/pengajuan-banding-360x800-terang.png) · [gelap](bukti-bug-77-info/pengajuan-banding-360x800-gelap.png) | [terang](bukti-bug-77-info/pengajuan-banding-360x520-terang.png) · [gelap](bukti-bug-77-info/pengajuan-banding-360x520-gelap.png) |
| Verifikasi · Setujui dan Tolak | [terang](bukti-bug-77-info/verifikasi-setujui-1280x720-terang.png) · [gelap](bukti-bug-77-info/verifikasi-setujui-1280x720-gelap.png) | [terang](bukti-bug-77-info/verifikasi-setujui-360x800-terang.png) · [gelap](bukti-bug-77-info/verifikasi-setujui-360x800-gelap.png) | [terang](bukti-bug-77-info/verifikasi-setujui-360x520-terang.png) · [gelap](bukti-bug-77-info/verifikasi-setujui-360x520-gelap.png) |
| Finance · Kompensasi | [terang](bukti-bug-77-info/finance-kompensasi-1280x720-terang.png) · [gelap](bukti-bug-77-info/finance-kompensasi-1280x720-gelap.png) | [terang](bukti-bug-77-info/finance-kompensasi-360x800-terang.png) · [gelap](bukti-bug-77-info/finance-kompensasi-360x800-gelap.png) | [terang](bukti-bug-77-info/finance-kompensasi-360x520-terang.png) · [gelap](bukti-bug-77-info/finance-kompensasi-360x520-gelap.png) |

| Bagian | Sama dengan mockup | Perbedaan yang terlihat |
|---|---|---|
| Kepala | Judul, status dengan ikon, dan X di kanan atas. Pada popup sempit, status bisa turun ke baris berikutnya. | Banding sintetis berstatus Disetujui pada semua ukuran. Contoh laptop di galeri berstatus Ditolak. Finance sintetis berstatus Disetujui, sedangkan contoh Finance di galeri berstatus Menunggu HRD. |
| Rincian | Label di kolom kiri, nilai di kanan, dan urutan tetap saat teks Jenis membungkus di HP. | Kompensasi Pengajuan saya tidak memuat Penerima karena fixture belum punya penerima. Banding memuat Jam dari fixture. Tanggal, nomor, nama, dan nominal mengikuti data sintetis. |
| Alasan dan catatan | Alasan dikelompokkan dalam kotak muted pada keempat tampilan. | Panjang teks sintetis berbeda, sehingga tinggi kotak dan tinggi popup ikut berubah. Contoh Banding laptop memiliki Catatan pemeriksa. Fixture tangkapan Banding hanya berisi alasan dan satu bukti. |
| Bukti | Banding hanya-lihat menampilkan judul Bukti dan tombol di bawahnya. Kompensasi Pengajuan saya dan Finance tidak menampilkan kelompok kosong. | Banding sintetis mempertahankan satu bukti pada semua ukuran, sementara mockup laptop menampilkan dua. Setujui menampilkan tombol bukti langsung karena fixture berisi satu berkas. Contoh Setujui di galeri tidak punya berkas. |
| Informasi pengajuan | Judul dan nilai sistem tampil dalam kotak yang sama pada mode lihat, Setujui, Tolak, dan Finance. | Judul ini menggantikan judul pada mockup dan brief sesuai keputusan Owner 22 Des 2026. Berkas mockup acuan dan brief tidak diubah. |
| Kaki keputusan dan layar pendek | Batal di kiri dan Setujui di kanan. Mode hanya-lihat memakai X tanpa kaki aksi. | Di 360×520, sebagian isian Setujui berada di bawah batas gulir isi dan bilah aksi tetap terlihat. Tangkapan Setujui menunjukkan garis fokus pada Batal. |
| Tema | Susunan dan ukuran mengikuti pola yang sama pada tema terang dan gelap. | Warna latar, teks, garis, dan badge mengikuti tema. Galeri menampilkan tema gelap pada skenario Sakit dengan Catatan pemeriksa, sedangkan tangkapan gelap di sini memakai empat skenario tanpa info. |

## Belum terbukti

Tampilan iPhone asli dan login Google sungguhan belum diuji. CI Chromium 1280 pada percobaan 1 belum berjalan karena unduhan `public.ecr.aws/supabase/edge-runtime:v1.79.5` dibatasi registry. Uji lokal Chromium 360/1280 dan WebKit 360 lulus. Keputusan Owner 22 Des 2026 mengganti judul blok info menjadi `Informasi pengajuan` karena isinya catatan sistem. Mockup acuan dan brief sengaja tidak diubah.
