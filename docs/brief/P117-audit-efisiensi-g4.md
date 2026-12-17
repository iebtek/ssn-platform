# P117 · Audit efisiensi Gelombang 4

**Tujuan:** mengetahui bagian yang paling membebani waktu tunggu dan perawatan tanpa mengorbankan bukti uji. Pisahkan ukuran berkas, biaya yang benar-benar terjadi, dan peluang penghematan yang belum terbukti. Audit sumber dan catatan yang sudah ada, bukan implementasi optimasi.

## Yang dibuat

Satu paket dokumentasi: `docs/modul/alat-pm/DEV-P117.md` (temuan, perbandingan, prioritas) dan `docs/modul/alat-pm/QA-P117.md` (metode, rincian sampel, pemeriksaan, kegagalan dan batas). Enam area wajib:

1. **Dokumentasi dan gambar.** Hitung jumlah dan byte per jenis serta kelompok terbesar lewat metadata Git. Pisahkan jalur, objek unik, ukuran logis, pointer dan ukuran transfer Git. Cek rujukan dari brief, QA, Markdown dan HTML sebelum mengusulkan penghematan. Jangan membuka atau menyalin gambar mentah. Dua jalur dengan objek sama tidak berarti Git menyimpan dua salinan.
2. **Dependensi dan batas paket.** Bandingkan manifest akar dan workspace, `pnpm-workspace.yaml`, lockfile, `exports` dan impor nyata. Bedakan langsung, transitif, peer, tipe, runtime, build dan tes. Periksa alias dan impor dinamis. Lanjutkan DEV-P116 §4, termasuk impor langsung Domain dari CheckPoint dan PO, serta arah Web ke UI dan DB. Jangan simpulkan paket tak dipakai hanya dari pencarian nama.
3. **Muatan browser.** Pisahkan aset terlacak, keluaran ekspor statis, transfer per rute dan jumlah permintaan. Periksa `apps/web/next.config.ts`, `apps/web/siapkan-pdf.mjs`, pemanggil PDF dan pemuatan awal vs setelah aksi. Gunakan hanya hasil yang sudah ada dan terbukti SHA, rute, browser, kompresi, serta kondisi cache-nya. Tanpa bukti setara, tandai belum terukur dan beri rancangan pengukuran lokal yang aman. Ukuran artefak Playwright bukan muatan aplikasi.
4. **Cache.** Petakan cache pnpm, browser Playwright, tugas Turbo, HTTP, dan data aplikasi termasuk `apps/web/app/central-kitchen/_bersama/cache-ck.ts`. Catat kunci, kapan dipakai ulang, kapan dibuang, bukti hit/miss bila ada, dan potensi hasil basi. Bedakan cache instalasi browser dengan cache HTTP. Periksa input lintas paket dari G1 dan cakupan Wallet P102/P103 dari P116 di `scripts/ci/checks.py`.
5. **Stabilitas dan durasi CI.** Pakai maksimal 30 run CI `main` terakhir sampai dan termasuk #49992669834, urut menurut waktu dibuat, tanpa memilih hanya yang hijau. Catat ID, SHA, event, status, percobaan, runner dan langkah yang benar-benar dijalankan. Pisahkan dokumen saja, sempit, penuh, dan tak terklasifikasi. Untuk kelompok sebanding laporkan n, median, rentang, gagal/batal/timeout dan pengulangan dengan penyebut. Bedakan waktu tunggu total, antrean dan jumlah waktu job paralel. Periksa `scripts/ci/playwright-ci-reporter.ts` dan workflow. Rerun bukan otomatis tes tidak stabil. Jangan menganggap langkah yang dilewati lulus. Bila metadata tidak tersedia, gunakan subset yang bisa diverifikasi dan jelaskan batasnya.
6. **Biaya perawatan.** Rangkum waktu runner, pengulangan instalasi/build, volume dan retensi artefak, waktu tunggu dan beban pemeliharaan yang terbukti. Jangan menyamakan durasi job dengan tagihan. Tanpa tarif dan pemakaian sah tulis biaya rupiah belum terukur, bukan nol. Setiap perkiraan wajib menyebut dasar, asumsi dan rentang.

## Tidak termasuk

- Tidak mengubah aplikasi, tes, skema, migrasi, dependensi, lockfile, workflow, aturan bisnis, UI, akses, akun, konfigurasi, cache bersama, data asli, Staging atau Production. Jangan menambah biaya atau mengakses rahasia, isi lingkungan privat, log mentah berdata pribadi, akun penagihan maupun layanan aplikasi.
- Tidak menghapus bukti, mengunduh artefak mentah, menginstal paket, menjalankan build aplikasi, server, browser, SQL, pengujian aplikasi atau memicu CI sendiri. Verifikasi dokumen dan angka secara lokal. CI dokumen setelah push dipantau Orchestrator secara terpisah. Bila pemeriksaan lain membutuhkan efek di luar lingkup, laporkan batasnya, jangan lakukan.
- Bukan implementasi optimasi, perubahan alat izin atau laporan akhir lintas gelombang. Hanya dua laporan di atas yang boleh ditambahkan. Tidak ada salinan chat, jalur privat, kontak atau data personal dalam publikasi.

## Keputusan Owner yang dipakai

Owner meminta lanjut Gelombang 4 sesudah P116. Audit hanya membaca sumber dan bukti yang tersedia. Kandidat lanjutan adalah usulan dengan dampak, biaya perawatan, tes pelindung, dan kriteria gagal/lulus, bukan izin pelaksanaan. Laporan akhir Markdown dan PDF disusun terpisah setelah seluruh gelombang terverifikasi.

## Dependensi dan patokan tetap

- Awal: `3a8a610f14d0290cbff46aa5eb6b6c6e56702871`. Akhir: `b8eadb67644aba26ebf4603ddd50c818a5fc8e21` (P116). Jangan ikut mengukur brief/laporan P117. P116 sudah ditinjau, CI main #49992669834, migrasi #49992669747 dan build Staging berhasil. Baca DEV/QA P116 dan tindak lanjut G1 dari sumber Git, bukan salinan akar yang mungkin tertinggal.
- Contoh kontrol untuk dihitung ulang: `git ls-tree -rlz` di kedua SHA untuk `docs/` dan `apps/web/public`. Markdown 844 → 865 jalur. PNG/JPG/JPEG/WebP/GIF/SVG di docs: 3.509 jalur dan 3.451 objek unik pada kedua titik. Aset public terlacak: 6 berkas, 314.347 byte. Cocokkan ekstensi tanpa membedakan kapital. Nyatakan bila metode lain menghasilkan selisih.
- Contoh CI: #49818575424 dan #49972073272 dibandingkan dengan konteks perubahan cakupan, bukan klaim percepatan. #49986341335 dan #49992669834 adalah contoh dokumentasi. Gunakan `git show`, `git grep`, `git diff`, `gh run list/view` dan metadata GitHub Actions baca-saja dari repo bila tersedia. Jangan menampilkan identitas pribadi. Batas API atau izin tidak boleh diakali.

## Cara uji Owner

Baca kedua laporan. Cocokkan satu angka gambar dan satu durasi CI dengan SHA atau nomor run, satuan, langkah dan cara hitung. Pastikan ada pemisahan bukti terukur, asumsi, dan yang belum diketahui. Tidak perlu login, uji HP, atau mengubah data.

## Skenario gagal dan kriteria selesai

- Salah SHA, artefak kedaluwarsa, data hilang, cache berbeda, sampel kecil atau runner berbeda: jangan mencampur kelompok. Laporkan yang bisa dibuktikan, batas dan langkah verifikasi berikutnya.
- Sajikan perbandingan rapor engineering sebelum/sesudah untuk perilaku dan tes, data dan akses, struktur, kebersihan dan biaya. Rujuk `file:baris`, simbol atau ID run. Jangan menciptakan skor bila bukti tak setara. Ukuran besar, duplikasi dan celah bukti bukan dengan sendirinya bug.
- QA memuat waktu, sumber, cakupan, metode yang dapat diulang dan daftar pemeriksaan lulus/gagal/dilewati. Hitung silang setidaknya satu metrik Git dan satu durasi CI jika tersedia. Urutkan rekomendasi menurut manfaat operasional, biaya total dan risiko kehilangan bukti.
- Pastikan diff dari pangkal cabang hanya dua laporan, periksa whitespace serta privasi. Periksa identitas Git eksplisit penulis dan pembuat commit secara privat serta metadata objek sebelum push cabang tugas. Jangan masukkan berkas lain atau menulis ulang riwayat.
