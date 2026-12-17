# P118 · Audit baseline–after kualitas codebase

**Tujuan:**
Menghasilkan perbandingan before–after yang dapat diulang untuk indikator pada tiga tabel acuan audit codebase Owner, lalu membuat daftar perbaikan berdasarkan bukti, bukan dugaan.

## Yang dibuat

1. `docs/modul/alat-pm/DEV-P118.md`: hasil pengukuran, definisi metrik, perbandingan SHA, temuan dan daftar To-Do.
2. `docs/modul/alat-pm/QA-P118.md`: perintah, waktu, sumber, cakupan, hasil silang, kegagalan dan batas.
3. Tabel before–after memakai definisi yang sama pada:
   - ukuran repositori, berkas kode, baris TypeScript, fungsi dan migrasi;
   - tes database, browser dan unit;
   - impor internal paket, berkas besar, kerumitan fungsi dan pengulangan;
   - RLS/tabel, stabilitas CI, cadangan/pemulihan dan efisiensi repositori;
   - muatan browser, cache dan waktu CI bila datanya tersedia.
4. Setiap baris diberi status **terukur membaik**, **terukur tidak berubah**, **terukur memburuk**, **belum terukur**, atau **tidak sebanding**, dengan SHA, metode dan batas.
5. Daftar To-Do perbaikan terurut dengan manfaat, biaya perawatan, risiko, tes pelindung dan kriteria selesai. Daftar ini bukan izin implementasi.
6. Laporan G1–G4 Markdown dan PDF diperbarui setelah hasil P118 diverifikasi.

## Tidak termasuk

- Perubahan aplikasi, UI, aturan bisnis, database, migrasi, RLS, dependensi, lockfile atau workflow.
- Penghapusan atau pemindahan kode, gambar, dokumentasi, artefak atau bukti.
- Optimasi langsung, refaktor, perubahan konfigurasi, perubahan cache bersama atau perubahan pemilih CI.
- Tanpa akses Staging maupun Production, data asli, akun, perubahan izin, layanan berbayar, rahasia, atau pengaturan keamanan. Jangan memicu cadangan, uji pemulihan nyata, transaksi atau notifikasi.
- Klaim biaya rupiah tanpa tarif dan pemakaian yang sah.
- Menyebut ukuran atau kerumitan sebagai bug tanpa bukti perilaku.

## Keputusan Owner yang dipakai

- Owner mengunci P118 pada 17 Desember 2026.
- Tiga gambar acuan Owner menjadi referensi visual, tetapi angka before wajib divalidasi ulang dari sumber Git.
- Baseline utama: `3a8a610f14d0290cbff46aa5eb6b6c6e56702871`.
- Kondisi sesudah: `3c040d99f886dc054aa1407a023beb08a8cb60fa`.
- P117 menjadi sumber hasil G4, dengan koreksi klaim cache 72/72.
- Hasil belum terukur wajib memiliki To-Do pengukuran.
- Perbaikan kode berikutnya dibuat sebagai kartu dan Lock terpisah setelah P118.

## Dependensi

- Laporan P109–P117 dari `origin/main`.
- Acuan Owner di `docs/modul/alat-pm/referensi-p118/`: [#525 · Rapor](../modul/alat-pm/referensi-p118/525-rapor.png), [#526 · Pemilih tes](../modul/alat-pm/referensi-p118/526-pemilih-tes.png), [#527 · Kerumitan](../modul/alat-pm/referensi-p118/527-kerumitan.png). Gambar adalah acuan, bukan pengganti hasil ukur. Bagian yang terpotong tidak boleh ditebak.
- Alat static scan, Git, GitHub Actions metadata dan browser lokal yang sudah tersedia.
- Tidak memakai Production atau data asli.
- G4 selesai dan Night Mode v4 sudah OFF. P118 berjalan dalam mode biasa. Jangan memasukkan brief, gambar atau laporan P118 ke pengukuran kedua titik.
- Tujuh fungsi pembanding dari audit awal (panjang/indikator percabangan): Form Log Produksi 610/215, Isian Pembelian 785/181, Pengiriman Wallet 185/92, Pemeriksaan harga faktur 428/91, Penjualan 439/86, CheckPoint 394/85, Pengelolaan Pembelian 804/70. Laporkan hasil hitung ulang meski urutan berubah.

## Metode pembanding dan syarat bukti

- Acuan #525: cocokkan seluruh 11 aspek rapor awal. Hitung ulang inventaris sumber, migrasi, tes dan gambar; pisahkan jumlah jalur, byte logis dan objek unik. Catat satuan MB atau MiB. Periksa tipe empat paket dan lint, bukan hanya warna CI dokumen. Cari instruksi RLS langsung dan dinamis di migrasi; bukan pembuktian akses nyata. Tinjau riwayat CI dan cadangan dari metadata yang tersedia, bukan dari status nama workflow. Pisahkan hasil pemulihan dari keberhasilan mencadangkan.
- Acuan #526: pada tiap SHA baca pemilih asli `scripts/ci/checks.py` dengan daftar satu sumber berubah di cabang Codex simulasi. Dari `tests/*.spec.ts` telusuri impor relatif langsung `../` termasuk `import()` literal, tanpa impor murni tipe. Resolusi berurutan apa adanya, `.ts`, `.tsx`, `.mjs`, `/index.ts`, di apps, packages, scripts dan supabase. Dedup pasangan sumber–spec. Browser nonaktif atau daftar terbatas tanpa spec = terlewat; browser aktif dengan daftar kosong = penuh. Ulangi angka kontrol 43 dari 69, tampilkan sisa per sumber serta lima kasus pengiriman dan pembayaran Wallet, tarif gaji, CheckPoint dan port. Bedakan terpilih vs dijalankan. Cek juga P102/P103, delapan tes Node, dua panggilan P55 dan tiga input Excel.
- Acuan #527: gunakan parser TypeScript versi sama. Lingkup `.ts`/`.tsx` di `apps/web/app`, `packages/{db,ui,domain}/src`, `supabase/functions`, kecuali `.test`, `.generated`, `.spec`. Baris sesudah trim akhir. Bandingkan delapan berkas >500, tujuh fungsi utama, dan frekuensi perubahan 200 commit non-gabungan tiap titik. Fungsi dengan badan mulai dari 1, tambah satu untuk if, while, do, for, for-of, for-in, case, kondisi ternary, catch, &&, ||, ?? pada fungsi terdalam. Ambang >20 (kontrol 114). Duplikasi: pasangan berkas berbeda berbagi jendela 12 baris yang sudah dipangkas, tanpa baris kosong, komentar // dan baris import, panjang gabungan minimal 300 karakter. Hitung impor/ekspor dengan jalur memuat `packages/` atau `apps/web` terpisah dari jumlah berkas Web ke Domain. Jangan paksa hasil sesuai acuan 90 dan 6 bila metodenya berbeda.
- CI: 40 run `ci.yml` main sampai masing-masing titik, bukan 40 lawan 30. Identifikasi tumpang tindih, tanggal batas, pembatalan, ulang dan pekerjaan yang dilewati. Pisahkan durasi tunggu, kerja mesin unik dan tarif. Periksa empat pengulangan serta dua kegagalan sampel P117 lewat metadata/ringkasan aman tanpa log pribadi. Jangan menganggap langkah simpan cache yang dilewati sebagai hit.
- Browser: dua salinan lokal bersih, alat dan kompresi sama, data fiktif, tanpa jaringan keluar aplikasi. Gunakan hanya alat dan paket yang sudah tersedia. Pengukuran berurutan untuk Beranda, PO, Penjualan dan halaman gaji yang dapat diuji secara sah. Chromium 360 dan 1280, tiga pasang muatan awal dan kunjungan ulang per kondisi; catat median, rentang, waktu sampai isi benar-benar siap, permintaan dan byte transfer. Pisahkan pengalihan login, kegagalan, HTML, JS, CSS, API dan aksi PDF. Jangan menyamakan pratinjau lokal dengan HP asli. Bedakan cache HTTP, pnpm, Turbo, instalasi browser dan data CK; jangan bersihkan cache bersama.
- Saat bukti tidak tersedia, tulis alasan, metode, kebutuhan izin dan ukuran lulus To-Do. Laporkan selisih, bukan skor rekaan. Jika ruang penyimpanan tidak memadai, hentikan bagian build tanpa menghapus apa pun. Jangan menambah dependensi. Agent hanya menambah DEV/QA, memeriksa privasi Git dan diff sebelum push cabang. Orchestrator meninjau dan memperbarui laporan akhir. Tidak ada perubahan otomatis dari temuan.

## Cara uji Owner

1. Cocokkan minimal lima angka before–after dengan SHA dan metode.
2. Pastikan angka belum terukur memiliki To-Do dan alasan.
3. Pastikan status membaik hanya dipakai saat bukti before dan after sebanding.
4. Pastikan daftar perbaikan tidak ditulis sebagai pekerjaan yang sudah selesai.
5. Pastikan diff hanya laporan DEV/QA, status administratif dan laporan akhir.
6. Pastikan tidak ada perubahan aplikasi, Production, data asli, akses atau settings keamanan.

## Aturan setelah di-Lock

- P118 adalah audit dan pengukuran baca-saja.
- Lock P118 tidak mengubah Night Plan v4 dan tidak menyalakan Night Mode.
- Jika dijalankan dalam Night Mode, setelah v4 ditutup peluncuran menunggu rencana baru dikunci dengan `LOCK NIGHT-PLAN`, lalu `/night-mode on` terpisah. Di luar Night Mode tidak perlu Lock tugas kedua.
- Agent tidak boleh mengubah aplikasi berdasarkan temuan P118.
- Setiap perbaikan setelah P118 memerlukan brief dan Lock sendiri.
