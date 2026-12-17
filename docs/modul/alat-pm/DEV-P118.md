# DEV P118 · Audit baseline–after kualitas codebase

Awal **A** `3a8a610f14d0290cbff46aa5eb6b6c6e56702871`. Sesudah **B** `3c040d99f886dc054aa1407a023beb08a8cb60fa`. Semua panah A → B memakai SHA tersebut. Acuan Owner [#525 Rapor](referensi-p118/525-rapor.png), [#526 Pemilih tes](referensi-p118/526-pemilih-tes.png), dan [#527 Kerumitan](referensi-p118/527-kerumitan.png). Bagian gambar yang terpotong tidak dipakai. [QA P118](QA-P118.md) memuat cara ulang dan batas bukti.

## Rapor 11 aspek

| Aspek #525 | Awal → sesudah | Status | Dasar dan batas |
| --- | --- | --- | --- |
| Ketepatan tipe data | 4/4 → 4/4 paket, 0 → 0 diagnostik | terukur tidak berubah | Pemeriksaan TypeScript langsung pada empat paket, dengan tipe rute dari build lokal. Cek tambahan runner dan tes Edge masuk CI lewat P112. |
| Kebersihan kode | 0 galat dan 3 peringatan → 0 dan 3 | terukur tidak berubah | ESLint per berkas Git, versi dan konfigurasi sama. Dua berkas JavaScript dokumentasi memuat peringatan. |
| Struktur dependensi | 90 → 90 impor/ekspor jalur internal, 63 → 63 berkas Web menuju Domain lewat jalur sumber | terukur tidak berubah | Parser TypeScript dalam lingkup #527. Pemeriksaan struktur sumber. |
| Ukuran berkas | 8 → 8 berkas di atas 500 baris | terukur tidak berubah | Baris fisik setelah membuang spasi dan baris kosong di akhir berkas. |
| Kerumitan fungsi | 114 → 114 fungsi di atas indikator 20 | terukur tidak berubah | Tambahan percabangan diberikan pada fungsi terdalam. Indikator ini menunjukkan tempat untuk ditinjau. |
| Pengulangan kode | 6 → 6 pasangan berkas | terukur tidak berubah | Jendela 12 baris dan minimal 300 karakter. Pengulangan dengan beda nama atau susunan dapat luput. |
| Pengujian otomatis | 43/69 → 0/69 hubungan impor langsung terlewat | terukur membaik | Pemilih asli, satu sumber per simulasi. Profil, filter lanjutan, dan eksekusi tiap tes diukur terpisah. |
| Perlindungan database | 139/139 → 139/139 nama tabel tercakup instruksi aktifkan RLS | terukur tidak berubah | 105 langsung dan 34 dinamis. Bukti sumber migrasi, dengan uji akses dan isi policy di M5. |
| Stabilitas CI | 4/40 → 4/40 kesimpulan akhir gagal, 0 → 0 dibatalkan | terukur tidak berubah | Dua jendela main berbagi 27 run dan keempat kegagalan. Durasi di bawah. |
| Cadangan dan pemulihan | Cadangan terjadwal terakhir dibatalkan → langkah salin, enkripsi, unggah dan retensi sukses. Run pemulihan terakhir sama. | terukur membaik untuk hasil jadwal, terukur tidak berubah untuk pemulihan historis | Cadangan manual yang sama sukses di kedua batas. Pemulihan #46929211285 historis sukses. Hubungan pemulihan dengan cadangan baru belum terukur, M6. |
| Efisiensi repositori | Byte gambar dokumentasi tetap 281.354.746, proporsi 92,84% → 92,77% | terukur tidak berubah pada byte gambar | Proporsi turun 0,06 poin persentase dari angka tanpa pembulatan karena total snapshot bertambah. Transfer clone belum terukur, M7. |

## Inventaris snapshot

Setiap sel berisi `jalur / byte logis / objek unik / byte unik`. Ukuran memakai byte. Byte logis menjumlah setiap jalur dan byte unik menjumlah satu kali per objek Git. P118 dikeluarkan di kedua sisi.

| Kelompok | A | B | Status |
| --- | --- | --- | --- |
| Seluruh snapshot | 5.817 / 303.063.719 / 5.750 / 298.198.503 | 5.845 / 303.270.480 / 5.778 / 298.405.264 | terukur memburuk dari sisi ukuran, +206.761 byte |
| Berkas kode menurut ekstensi | 1.251 / 8.803.270 / 1.249 / 8.802.984 | 1.253 / 8.824.193 / 1.251 / 8.823.907 | terukur memburuk dari sisi ukuran, +20.923 byte |
| Gambar Git | 3.515 / 281.793.804 / 3.453 / 277.006.702 | sama | terukur tidak berubah |
| Gambar dokumentasi | 3.509 / 281.354.746 / 3.451 / 276.881.474 | sama | terukur tidak berubah |
| Aset sumber Web public | 6 / 314.347 / 6 / 314.347 | sama | terukur tidak berubah |
| Migrasi Supabase | 238 / 1.905.199 / 238 / 1.905.199 | sama | terukur tidak berubah |
| Berkas pgTAP | 104 / 911.791 / 104 / 911.791 | 104 / 918.422 / 104 / 918.422 | terukur membaik pada cakupan sumber, P115 menambah 14 assertion `is` dan `results_eq` di satu berkas |
| Berkas browser `tests/*.spec.ts` | 191 / 2.135.634 / 191 / 2.135.634 | sama | terukur tidak berubah |
| Berkas unit `*.test.{ts,tsx,mjs,js}` di Web dan paket | 39 / 89.553 / 39 / 89.553 | sama | terukur tidak berubah |
| TypeScript lingkup #527 | 466 berkas, 50.275 baris dan 6.542 fungsi berbadan | sama | terukur tidak berubah |
| Transfer clone dan ukuran pack per SHA | satu ukuran pack lokal bersama 407,01 MiB | satu ukuran pack lokal bersama 407,01 MiB | tidak sebanding. Riwayat dan penyimpanan objek bersama berbeda dari snapshot dan transfer clone, M7. |

Di luar dokumentasi, Git mencatat 12 berkas berbeda di CI, tes dan konfigurasi tes. Pohon `apps/`, `packages/`, dan migrasi identik. Tiga berkas tes Node tambahan secara khusus dicatat pada jalur eksekusi di bawah, sehingga ukuran katalog tes aplikasi bisa tetap sama saat cakupan eksekusi bertambah.

## Pemilih tes dan jangkauan eksekusi

| Sumber simulasi | Pasangan langsung terlewat A → B | Browser terpilih A → B | Status |
| --- | --- | --- | --- |
| `supabase/functions/wallet-kirim/kirim.ts` | 5/5 → 0/5 | mati → 10 | terukur membaik |
| `supabase/functions/wallet-kirim/pembayaran.ts` | 2/2 → 0/2 | mati → 10 | terukur membaik |
| `scripts/finance/wallet-tiruan.mjs` | 6/6 → 0/6 | mati → 10 | terukur membaik |
| `packages/domain/src/hrd/tarif-gaji.ts` | 1/2 → 0/2 | 4 → 5, termasuk P101 | terukur membaik |
| `apps/web/app/head-office/checkpoint/layar.tsx` | di luar penyebut impor langsung | 6 → 15, termasuk sembilan spec P91 | terukur membaik |
| `scripts/lokal/port.mjs` | 29/29 → 0/29 | mati → penuh, katalog 191 sebelum filter profil | terukur membaik |
| 15 sumber langsung lain | 0/25 → 0/25 | sesuai jalur masing-masing | terukur tidak berubah |
| P102 dan dua spec P103 | ketiganya terpilih jika spec itu sendiri berubah | Ketiganya masih di luar pilihan sempit ketika sumber halaman Pengaturan Wallet, Pembayaran Supplier, atau Laporan Pembayaran yang diperiksa berubah sendiri. `p44-pengaturan-wallet` yang juga memuat skenario P102 ikut terpilih. | terukur tidak berubah, sisa M1 |

- Node di akhir skrip akar `test` mendaftarkan 9 → 12 berkas. Tiga berkas yang sudah ada menambah 8 kasus (4 impor karyawan, 1 uji mundur gaji, 3 pekerja retensi). QA P110 melaporkan 41 → 49 kasus dan uji pada cache Turbo terisi. **Terukur membaik** pada pendaftaran jalur. P118 memeriksa sumber, dengan eksekusi historis dirujuk ke P110.
- Job `check` menambah 0 → 2 panggilan P55. Satu untuk konflik simpan, satu untuk upgrade P54 ke P55. **Terukur membaik** pada pemasangan pemeriksaan. Lihat QA P111 untuk uji SQL historis.
- Input tes Domain di Turbo bertambah tiga sumber Excel, yaitu `_bersama/template-import.ts`, `bahan-baku/baca-impor.ts` dan `acuan-produksi/baca-impor.ts` di Central Kitchen. **Terukur membaik** pada cakupan kunci cache. Angka hit/miss dua SHA belum terukur, M4.
- CheckPoint masih memiliki spec lintas modul yang dibuka lewat URL tanpa impor relatif langsung dan dapat luput dari pilihan sempit. Contoh `p88-pagination` dan `p99-tabel-kosong`. Jalur panel faktur `faktur-pembelian/pengambilan.tsx` masih memakai keluarga tes Pembelian. [DEV P109](DEV-P109.md)

## Struktur sumber

| Berkas #527 | Baris A → B | Tersentuh dalam 200 commit non-gabungan A → B |
| --- | ---: | ---: |
| `central-kitchen/purchase-order/pembelian.tsx` | 970 → 970 | 4 → 2 |
| `central-kitchen/purchase-order/isian-pembelian.tsx` | 881 → 881 | 3 → 1 |
| `central-kitchen/log-produksi/form-log.tsx` | 679 → 679 | 0 → 0 |
| `central-kitchen/stok-opname/layar.tsx` | 623 → 623 | 0 → 0 |
| `central-kitchen/penjualan-ke-outlet/page.tsx` | 620 → 620 | 0 → 0 |
| `gaya/b/_ui/faceted.tsx` | 585 → 585 | 0 → 0 |
| `head-office/checkpoint/layar.tsx` | 536 → 536 | 20 → 15 |
| `packages/ui/src/components/sidebar.tsx` | 527 → 527 | 0 → 0 |

Jalur Web pada tabel diawali `apps/web/app/`. Seluruh panjang berkas **terukur tidak berubah**. Frekuensi sentuhan memakai jendela bergerak dan **tidak sebanding** sebagai penurunan perawatan. CheckPoint tetap paling sering disentuh dalam lingkup #527.

| Fungsi #527 dan lokasi dari awal fungsi | Panjang / indikator A → B | Status |
| --- | --- | --- |
| Form Log Produksi, `form-log.tsx:62` | 610/215 → 610/215 | terukur tidak berubah |
| Isian Pembelian, `isian-pembelian.tsx:97` | 785/181 → 785/181 | terukur tidak berubah |
| Pengiriman Wallet, `supabase/functions/wallet-kirim/kirim.ts:112` | 185/92 → 185/92 | terukur tidak berubah |
| Pemeriksaan harga faktur, `central-kitchen/faktur-pembelian/layar-cek-harga.tsx:63` | 428/91 → 428/91 | terukur tidak berubah |
| Penjualan, `penjualan-ke-outlet/page.tsx:182` | 439/86 → 439/86 | terukur tidak berubah |
| CheckPoint, `head-office/checkpoint/layar.tsx:143` | 394/85 → 394/85 | terukur tidak berubah |
| Pengelolaan Pembelian, `purchase-order/pembelian.tsx:108` | 804/70 → 804/70 | terukur tidak berubah |

Dari 90 pernyataan bermuatan jalur internal, 88 menuju Domain dari 63 berkas Web dan dua menuju DB. Pembanding duplikasi menemukan satu pasangan kerangka workspace, satu pasangan daftar Pembeli dan Supplier, tiga pasangan di antara filter Inventori, PO dan contoh filter di Gaya, serta satu pasangan Maintenance dan Tugas Maintenance. Seluruhnya kandidat tinjau perilaku dan tanggung jawab.

## CI, hasil build, dan cache

| Ukuran | A → B | Status dan batas |
| --- | --- | --- |
| Run main dengan percobaan ulang | 8/40 → 7/40 | terukur membaik pada jumlah di jendela. Komposisi tumpang tindih dan percobaan ulang dapat memiliki sebab berbeda. |
| Durasi end-to-end median, seluruh run | 1.270,5 → 1.380 detik | terukur memburuk pada median pengamatan. Campuran run berbeda. |
| Durasi end-to-end median, kelas penuh | 1.405 → 1.560 detik | terukur memburuk pada median pengamatan. Ada percobaan ulang dan perubahan isi pekerjaan. |
| Total kerja job unik pada jendela | 122.767 → 119.682 detik | terukur membaik pada total pengamatan. Kelas penuh 27 → 23, dokumentasi 11 → 15, berhenti dini 2 → 2. |
| Median kerja job unik per run penuh | 4.412 → 4.701 detik | terukur memburuk pada median pengamatan. Selisih belum menunjukkan penyebab atau tagihan. |
| Run tepat pada SHA | 1.933 detik end-to-end dan 4.963 detik job → 28 dan 90 detik | tidak sebanding. Run A penuh, run B dokumen. |
| Cadangan dan pemulihan historis | manual #49769871343 sukses di kedua batas, jadwal #49758068638 batal → #49945530641 sukses, pemulihan #46929211285 sama | hasil jadwal terukur membaik, pemulihan historis terukur tidak berubah. |
| Cache instalasi Playwright | langkah restore terlihat, angka hit/miss belum tersedia | belum terukur. Koreksi P117, langkah simpan yang dilewati juga bisa berasal dari syarat shard, cakupan, atau langkah sebelumnya gagal. M4. |
| Cache pnpm, Turbo dan data CK | aturan pemakaian terlihat, hit/miss aktual dua SHA tidak tersedia | belum terukur, M4. |
| Tarif dan biaya CI | data tarif dan pemakaian yang sah tidak tersedia | belum terukur, M8. |

Durasi CI tercatat dalam detik. `createdAt → startedAt` dari metadata punya median 0 detik di kedua sisi, tetapi mencakup jeda antarpercobaan ketika `startedAt` menunjuk percobaan terakhir. Antrean awal yang sebenarnya belum terukur, M8. Empat pengulangan P117 dan dua kegagalan sampel dicocokkan ke metadata langkah di QA.

| Muatan browser dan hasil build | A → B | Status dan batas |
| --- | --- | --- |
| Ekspor statis Web | 792 berkas, 14.258.462 → 14.258.442 byte | terukur tidak berubah pada jumlah berkas. Selisih 20 byte di satu build per SHA belum cukup untuk menilai perubahan ukuran yang konsisten, M2. |
| Aset build PDF | 5.244.845 → 5.244.845 byte | terukur tidak berubah untuk ukuran aset. Transfer setelah aksi PDF belum terukur, M2. |
| Request menuju pintu login | 59–72 → 59–72, jumlah sama pada setiap kondisi | terukur tidak berubah untuk jalur tanpa sesi. |
| Transfer hingga jaringan tenang, tanpa sesi | Muatan awal 700.384–806.008 → 700.379–805.997 byte. Ulang 265.603–298.448 → 265.601–298.448 byte. | tidak sebanding dengan muatan halaman berlogin. Selisih antarsnapshot maksimal 21 byte per kondisi, kedua arah. |
| Cache HTTP lokal | JS/CSS terlihat ditransfer saat muatan awal dan 0 byte pada kunjungan ulang di kedua SHA | terukur tidak berubah dengan header cache server audit. Header deployment belum diuji, M4. |
| Waktu hingga data siap, API dan PDF setelah aksi | Seluruh 96 kunjungan mengarah ke login. Tidak ada permintaan API, jaringan keluar, atau pengunduhan PDF. | belum terukur untuk isi aplikasi. M2. |

Ini pengukuran Chromium lokal dengan gzip setara, dua lebar dan tiga pasangan muatan awal–ulang pada tiap SHA dan rute. Rincian waktu hingga login, permintaan, dan byte ada di QA. Pengukuran waktu isi siap memerlukan sesi fiktif yang disetujui.

## To-Do untuk PM

Usulan di bawah menunggu brief dan Lock tersendiri jika mengubah kode. Biaya perawatan dinyatakan sebagai upaya, tanpa nominal rupiah.

| Urutan | To-Do | Manfaat dan biaya perawatan | Risiko dan tes pelindung | Kriteria selesai |
| --- | --- | --- | --- | --- |
| M1 | Petakan tes lintas modul yang masih luput | Tinggi untuk regresi Wallet, CheckPoint dan gaji. Biaya sedang, biaya jalan bisa naik jika cakupan terlalu lebar. | Tes pemilih satu berkas, cek P102/P103, P91 panel, P101 dan P88. Pertahankan fallback penuh dan pemisahan dokumentasi. | Simulasi terpilih untuk kasus yang disepakati, kemudian bukti langkah menjalankan spec di profil relevan. |
| M2 | Ukur isi browser dengan sesi fiktif untuk Beranda, PO, Penjualan dan gaji | Patokan transfer dan waktu isi siap. Biaya sedang untuk fixture yang representatif. | Minta izin tersendiri bila perlu membuat DB lokal fiktif, atau gunakan backend tiruan yang disetujui. Tetap blokir jaringan keluar dan catat login, API, PDF terpisah. | 3 pasangan awal–ulang per rute, lebar dan SHA, dengan median dan rentang, marker isi siap, request dan byte per kategori. |
| M3 | Lengkapi bukti eksekusi pengujian | Membedakan daftar tes dari kasus yang benar-benar jalan. Biaya sedang untuk suite DB/browser. | Gunakan ringkasan CI aman atau jalur uji isolasi yang disetujui. Cocokkan empat paket, lint, 8 kasus Node, 2 langkah P55 dan regresi P115. | Ada SHA, versi alat, profil, jumlah lulus/gagal/dilewati, serta alasan bagian yang tidak dijalankan. |
| M4 | Ukur hit/miss cache per lapisan | Menilai biaya waktu dan risiko data lama. Biaya sedang untuk instrumentasi. | Akses hanya ringkasan yang disetujui. Pakai cache terisolasi untuk putaran dingin/hangat. Uji perubahan ketiga sumber Excel, kedaluwarsa data CK, dan aturan shard. | Penyebut jelas dan hit/miss eksplisit untuk HTTP, pnpm, Turbo, browser install dan data CK. Simpan-lewati tidak dihitung sebagai hit. |
| M5 | Verifikasi RLS per peran bila audit akses dibuka | Bukti perilaku akses, biaya sedang karena perlu fixture. | Perlu izin DB lokal fiktif terisolasi. Uji operasi yang harus diizinkan/ditolak dan akses silang per peran. | Setiap tabel yang relevan punya matriks operasi/peran dengan hasil dan versi skema. |
| M6 | Periksa kesegaran bukti pemulihan | Tahu seberapa baru cadangan yang dapat dipulihkan. Biaya sedang untuk bukti periodik. | PM minta ringkasan yang telah disamarkan dari pengelola. Pengujian pemulihan baru memerlukan izin terpisah. | Bukti mencocokkan tanggal cadangan, tanggal pemulihan, verifikasi isi dan selang waktunya. |
| M7 | Ukur transfer dan rujukan gambar | Menilai dampak clone dan lokasi dokumentasi terbesar. Biaya rendah untuk hitung, sedang untuk tinjau rujukan. | Perlu jatah disk dan izin transfer kalau mengukur clone bersih. Cek tautan sebelum mengusulkan perubahan. | Byte transfer protokol/pack per SHA, median ulangan, serta daftar rujukan tervalidasi. |
| M8 | Lengkapi waktu tunggu awal dan tarif CI | Memahami latensi dan biaya per jenis runner. Biaya rendah–sedang. | Ambil waktu percobaan dan start job dari metadata aman, deduplikasi job. Tarif perlu sumber sah yang disetujui. | 40/40 per sisi dengan antrean, kerja unik, pembatalan, rerun dan kelas. Rupiah hanya dihitung jika tarif dan pemakaian tersedia. |
| M9 | Tinjau tanggung jawab CheckPoint dan PO/Faktur sebelum refaktor | Menarget bagian sering berubah dan berat dibaca. Biaya sedang–tinggi. | Lindungi antrean offline/kirim ulang, hitung harga, stok, Void dan konflik simpan dengan tes perilaku yang ada. | Peta batas tanggung jawab, tes pelindung lulus, diff terpisah, dan ukuran yang sama dihitung ulang. |

Orchestrator dapat meninjau dua laporan ini sebelum memperbarui laporan akhir G1–G4.
