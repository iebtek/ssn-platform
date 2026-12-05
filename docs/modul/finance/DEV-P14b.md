# DEV P14b — Foto nota dan cek harga Faktur

- Faktur Draf boleh disimpan tanpa foto. Saat Final, RPC mengunci Faktur yang ada dan memvalidasi satu sampai lima objek nyata di bucket privat `ck-nota`. Lampiran Draf dapat dipertahankan oleh operator CK lain. Foto untuk Faktur berbeda perlu diunggah terpisah.
- Server memakai harga baris PO untuk semua peran, termasuk saat klien mengirim harga atau nominal berbeda. Untuk Faktur tanpa PO, harga dari nota bisa diganti dan harga yang belum terbaca dapat diisi manual. Faktur Final lama mendapat `siap_bayar` dan tanda `tanpa nota`. Stok mengikuti jumlah diterima saat Final.
- Edge Function `nota-baca` memeriksa identitas melalui Supabase Auth, kemudian meminta hak baca dan klaim pekerjaan di database. Klaim ganda dan penulisan hasil lama ditolak. Hasil mentah, model, waktu, serta penanda Contoh dicatat terpisah dari harga Faktur. Hanya peran layanan yang dapat menulis pembacaan.
- Fungsi murni `cocokkanNota` memakai nama + satuan. Baris yang tidak diterima serta barang PO lain diabaikan. Lembar nota dijumlahkan dan harga baris berulang dibobot sesuai jumlah. Pembacaan yang gagal atau kurang yakin masuk `perlu_cek` untuk ditinjau manual atau dibaca ulang.
- Sesudah simpan dokumen baru, label pencatat mengikuti peran sesi sambil menunggu daftar terbaru. Ini menjaga Cetak tetap tersedia ketika penyegaran status pembayaran selesai lebih dulu.
- Form memicu pembacaan Tanpa PO saat foto diunggah. Hasil terakhir yang cocok dengan kumpulan foto dapat dipakai ulang saat Final. Faktur dari PO mulai dibaca ketika layar mengirim permintaan setelah simpan berhasil. Edge Runtime menjalankan pekerjaan di latar. Jika pemicu atau penyimpanan hasil gagal dan dua menit berlalu, Faktur terlihat di Perlu cek harga agar Purchasing dapat memilih Baca ulang.
- Ubah harga mengunci saldo bahan, memperbarui harga peristiwa Faktur, lalu memakai fungsi buku stok yang sama untuk menghitung ulang harga modal dan Riwayat Harga Beli. Urutan mutasi, jumlah stok, dan cuplikan HPP versi lama tetap mengikuti data masing-masing. Keputusan cek menggunakan ID pembacaan untuk menolak simpan jika ada bacaan baru.
- Rute Cek harga memakai parameter `?cek=…` pada halaman Faktur, seperti rute detail yang memakai parameter `?id=…`. Pemeriksa peran ada di halaman dan RPC.
- Foto nota mengikuti kompresi dan dialog Foto Stok Terbuang. Ringkasan Faktur memakai KartuRingkasHariIni seperti PO belum difakturkan. Form Faktur dan layar Cek harga memakai BilahAksi P14t. Cek harga mengikuti pola form Faktur untuk menaruh ringkasan di atas tombol pada HP. Setujui dan Harga nota berada dalam satu baris.

## Setelan AI di Staging untuk Owner

1. Di Dashboard Supabase, buka **Account → Access Tokens** dan pilih **Generate new token**. Beri nama yang mudah dikenali dan pilih proyek **ssn-staging**. Beri akses baca dan tulis untuk **Edge Functions** dan **Edge function secrets**. Bila token ini juga mengganti token alur Auth Staging, sertakan akses baca **Project settings** dan akses baca dan tulis **Auth config**. Buat dan salin token. [Panduan token Supabase](https://supabase.com/docs/guides/platform/personal-access-tokens)
2. Di repositori GitHub, buka **Settings → Secrets and variables → Actions → Secrets**. Pilih **New repository secret**, isi nama `SUPABASE_ACCESS_TOKEN`, tempel token ke kolom **Secret**, lalu pilih **Add secret**. Bila nama itu sudah ada dan token perlu diperbarui, pilih **Update** pada entri tersebut. [Panduan secret GitHub Actions](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets)
3. Sesudah migrasi Staging berhasil, workflow men-deploy `nota-baca` dan membaca variabel repo `NOTA_AI_MODE`. Bila variabel kosong atau bernilai `contoh`, workflow menyetel secret Edge `NOTA_AI_MODE=contoh`. Hasil baca dan riwayatnya berlabel **Contoh**. Jika token kosong, langkah deploy dilewati dengan peringatan setelah migrasi.
4. Untuk memakai AI sungguhan, pasang `ANTHROPIC_API_KEY` di **Edge Functions → Secrets** pada proyek Supabase **ssn-staging**. Di GitHub, buka **Settings → Secrets and variables → Actions → Variables** dan isi variabel repo `NOTA_AI_MODE` dengan `asli`. Pada deploy Staging berikutnya, workflow menghapus secret Edge `NOTA_AI_MODE`. Buka Faktur uji dan pilih **Baca ulang** bila pembacaan sebelumnya gagal. Untuk kembali ke mode Contoh, setel variabel repo ke `contoh` dan jalankan deploy Staging berikutnya.

Kedua workflow memakai CLI Supabase 3.4.0 dari lockfile yang sama dengan CI. Deploy Prod berjalan setelah migrasi di bawah gerbang `PROD_AKTIF`, memakai token Prod yang sudah dipisah sebagai `SUPABASE_PROD_ACCESS_TOKEN`. Mode Contoh hanya disetel di Staging.

Acuan integrasi [Claude Messages API](https://platform.claude.com/docs/en/api/http/messages), [Supabase Edge Background Tasks](https://supabase.com/docs/guides/functions/background-tasks) dan [Supabase Edge Function Secrets](https://supabase.com/docs/guides/functions/secrets).

## Mode Contoh lokal

Jalankan `SSN_JALUR=1 NOTA_AI_MODE=contoh pnpm jalur start`, build dengan `SSN_JALUR=1 pnpm jalur build`, lalu jalankan `SSN_JALUR=1 NOTA_AI_MODE=contoh pnpm jalur test tests/p14b-nota-cek-harga.spec.ts`. Jalur lokal mengaktifkan Storage dan menjalankan Edge Function dengan setelan Contoh sementara. CI mengaktifkan setelan yang sama dari langkah Playwright.

Untuk memeriksa kondisi penyedia belum dikonfigurasi, layani Edge Function lokal tanpa setelan Contoh dan jalankan tes bernama “tanpa mode contoh” dengan `SSN_JALUR=1 P14B_TANPA_KUNCI=1`.

## Penyesuaian regresi

- `scripts/ck/uji-bersamaan.mjs` menyiapkan dua foto terpisah sebelum kedua transaksi. Klon skema membuat ulang kebijakan bucket nota setelah migrasi.
- SQL `p4_pembelian`, `p9d_beranda`, `undangan`, dan `p14a_peran_purchasing` memasukkan lampiran fiktif untuk Faktur Final. Matriks P14a memeriksa harga PO yang terkunci dan tetap memeriksa harga Faktur manual.
- Fixture browser `fixture-produksi-db` dan `p11f-fixture` memasang foto pada Faktur penyiapan stok. `akses-peran-ck`, `alur-stok`, `p5-stok`, `p7f-galat-stok`, `p7t-telat-input`, `p9d-beranda`, `p9t-konfirmasi-di-daftar`, `p10c-detail-stok`, dan `p10f-jarak-kolom-angka` menyiapkan foto sebelum Final. `inventori-stok-fixture` menunggu kepala Faktur siap setelah permintaan baris selesai.
- `alur-pembelian`, `p4-pembelian`, `p11l-alur-satu-hari` beserta `p11l-fixture`, `p13e-po-belum-difaktur`, dan `p14a-peran-purchasing` mengunggah foto melalui formulir. Skenario penerimaan PO memeriksa harga terkunci. P11l memindahkan harga yang semula diketik saat penerimaan ke harga PO agar asersi stok dan modal tetap sama. Tes modal rata-rata Faktur mundur tetap memakai harga Faktur manual.
- Rebase ke P14t menggabungkan impor helper BilahAksi dan fixture nota di `alur-pembelian`, `alur-stok`, `p11l-alur-satu-hari`, `p14a-peran-purchasing`, `p4-pembelian`, `p5-stok`, dan `p7f-galat-stok`. Cek harga memakai pengukur pasangan tombol yang sama dengan tes P14t di skenario P14b yang sudah menyiapkan Faktur berselisih.
- Regresi CI 47363203070 memperbarui `p10b-kolom-barang-pembelian` untuk memeriksa kolom Pembayaran sesudah Status, termasuk setelah Barang dan Total barang disembunyikan. Faktur Draf menambah satu sel “—” ketika fallback kolom Barang dipakai. Ekspektasi PO tetap sama.

## Sisa untuk PM

- Uji kamera HP, nota nyata yang buram atau lebih dari satu lembar, dan konfigurasi AI di Staging memakai akun Owner.
