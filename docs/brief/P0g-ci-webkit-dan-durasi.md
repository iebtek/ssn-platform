# P0g: Stabilkan dua tes WebKit dan tampilkan 10 tes browser terlama

Keputusan Owner 6 Des 2026, opsi 1 A. Hasil yang dituju adalah dua alur HP yang lulus pada percobaan pertama dan laporan yang menunjukkan di mana waktu pengujian habis. Cabang implementasi `codex/p0g`. Gunakan versi yang sudah memuat perbaikan P14z2 (`4b95514` atau turunannya). Perubahan jumlah runner, worker, dan pembagian tes merupakan pekerjaan terpisah.

## Bukti awal

Pada [CI P14z2 nomor 47562123456](https://github.com/iebtek/ssn-platform/actions/runs/47562123456), durasi dari pemicu sampai selesai adalah 19 menit 40 detik. Langkah utama Playwright memakan 16 menit 6 detik dengan 3 worker. Dari 1.081 kasus terdaftar, 995 lulus langsung, 2 lulus setelah diulang, dan 84 dilewati. Kedua kasus di bawah mencapai batas **120 detik untuk keseluruhan tes** pada percobaan pertama. Waktu yang tersisa ketika tindakan terakhir dimulai belum diketahui.

| Skenario `webkit-360` | Bukti dan titik mulai |
|---|---|
| Alur satu hari, peran Manager | `tests/p11l-alur-satu-hari.spec.ts`, baris 194 pada `4b95514`. Saat waktu tes habis, Playwright sedang mencari tombol `Lihat rencana <tanggal>` pada baris produk uji di tabel Rencana Produksi. Ukur waktu sejak pembuatan data uji, pencarian produk, munculnya baris, hingga tombol siap diklik. Periksa juga berapa waktu yang sudah terpakai pada langkah sebelumnya. |
| Faktur tanpa PO dan filter Tanpa nota | `tests/p14z-cek-harga.spec.ts`, tes mulai baris 135 pada `4b95514`. Log mencatat timeout dan lokasi `error-context.md`. Aksi yang macet belum teridentifikasi. Telusuri urutan buat Faktur, simpan final, cek harga, dan cari nomor Faktur lewat filter. Tambahkan penanda `test.step` seperlunya agar percobaan berikut menunjukkan langkah terakhir. |

## Pekerjaan Codex

1. Jalankan kedua skenario pada data contoh lokal dan rekam percobaan pertama secara terpisah dari retry. Cari penyebab yang dapat dibuktikan, termasuk apakah waktu habis pada satu aksi atau terakumulasi dari beberapa langkah. Terapkan perbaikan sekecil yang menjawab bukti. Pertahankan pemeriksaan hak Manager, hasil produksi, status Faktur, harga, dan hasil filter. Pertahankan batas waktu, kebijakan retry, dan tiga profil browser yang dipakai CI. Jika bukti menunjukkan masalah aplikasi, catat langkah serta dampaknya untuk PM; hasil diagnosis yang belum pasti tetap dilaporkan sebagai temuan terbuka.
2. Perluas reporter `scripts/ci/playwright-ci-reporter.ts` dan helper `scripts/ci/playwright-ci.mjs`. Dalam satu pemanggilan Playwright, urutkan hingga 10 kasus terlama berdasarkan **jumlah durasi semua percobaan yang dijalankan**, termasuk percobaan yang gagal sebelum retry. Satu baris mewakili satu kasus dan satu profil browser. Tampilkan profil, berkas relatif, judul kasus, detik total, dan jumlah percobaan. Abaikan kasus yang dilewati tanpa dijalankan. Gunakan urutan sekunder yang konsisten jika durasi seri.
3. Tampilkan tabel di log dan ringkasan GitHub Actions bersama ringkasan tes yang lulus setelah retry. Beri label bahwa detik per kasus adalah waktu kerja tes; beberapa tes berjalan serentak. Bedakan laporan suite utama dari pemanggilan singkat `alamat kosong` bila keduanya tampil pada satu run. Gunakan metadata tes saja, tanpa isi permintaan jaringan atau isi data uji.

## Cara uji dan kriteria selesai

- Tambahkan contoh terukur di `scripts/ci/playwright-ci.test.mjs` untuk peringkat, batas 10, retry yang ikut dijumlah, judul sama pada dua profil, kasus dilewati, dan suite kecil atau kosong. Jalankan `node --test scripts/ci/playwright-ci.test.mjs`.
- Jalankan masing-masing skenario sasaran **5 kali di WebKit 360 tanpa retry** setelah perbaikan. Catat jumlah lulus pada percobaan pertama, durasi tiap percobaan, jumlah worker, dan kondisi data. Usahakan ada pengujian bersama tes lain agar perilaku saat CI sibuk ikut terwakili. Bila kendala belum terulang atau penyebab belum terbukti, bedakan hasil pengamatan dari dugaan.
- Verifikasi CI cabang pada commit akhir sesuai alur PM. Periksa hasil kedua skenario di suite, tabel 10 terlama pada ringkasan, dan apakah langkah browser lebih cepat pada run dengan cakupan sebanding. Catat durasi langkah browser dan durasi CI keseluruhan secara terpisah. Satu run cukup sebagai pengukuran awal; besarnya penghematan dinilai dari hasil aktual.
- Serahkan perubahan, `docs/modul/platform/DEV-P0g.md` dan `docs/modul/platform/QA-P0g.md` berisi bukti sebelum/sesudah, perintah uji, commit yang diuji, serta temuan tersisa. PM mencocokkan hasil dengan run CI sebelum menyatakan selesai.

## Revisi dari tinjauan PM 6 Des atas `a8b2553`

1. **Manager.** Di CI 47567741061, pemeriksaan baris Rencana berhenti setelah 5 detik pada percobaan pertama. Tunggu daftar siap setelah pencarian dan buka baris yang cocok dengan produk serta tanggal uji. Pertahankan batas waktu tes dan buktikan Manager lulus pada percobaan pertama di suite CI.
2. **Faktur.** Siapkan dua Faktur yang terlihat bersama sebelum filter dipilih, satu dengan nota dan satu tanpa nota. Setelah memilih **Tanpa nota**, periksa bahwa Faktur tanpa nota masih terlihat dan Faktur dengan nota menghilang. Pencarian nomor lengkap saat ini sudah menyisakan satu Faktur sebelum filter dipilih.
3. **Laporan durasi.** Hitung waktu percobaan yang menjalankan langkah uji lalu dilewati. Bedakan dua kasus di lokasi yang sama bila susunan grup dan judulnya berbeda tetapi teks gabungannya sama. Tambahkan contoh uji untuk kedua keadaan.
4. **Bukti QA.** Perbarui QA-P0g dengan tautan CI awal dan CI revisi, hasil percobaan pertama kedua skenario, durasi dan jumlah worker. Catat temuan lama pencarian stok Inventory dan kemungkinan perbedaan tanggal saat lewat tengah malam WIB secara terpisah dari kegagalan Manager yang teramati.
