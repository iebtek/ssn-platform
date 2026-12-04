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

1. Pilih proyek **ssn-staging** di Dashboard Supabase. Terapkan migrasi P14b sesuai alur rilis dan deploy Edge Function `nota-baca` dari cabang yang disetujui.
2. Untuk mencoba alur dengan data uji, buka **Edge Functions → Secrets**. Tambahkan setelan `NOTA_AI_MODE` dengan nilai `contoh`. Hasil baca, termasuk riwayatnya, diberi label **Contoh**.
3. Untuk mengakhiri mode contoh, hapus setelan `NOTA_AI_MODE`. Bila akan mencoba layanan asli, Owner menambahkan rahasia server `ANTHROPIC_API_KEY` melalui halaman yang sama. Nilainya disimpan langsung di Dashboard.
4. Buka satu Faktur uji dan pilih **Baca ulang** bila pembacaan sebelumnya gagal. Staging tanpa mode Contoh dan tanpa konfigurasi penyedia menampilkan **Nota belum terbaca**.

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

## Sisa untuk PM

- Uji kamera HP, nota nyata yang buram atau lebih dari satu lembar, dan konfigurasi AI di Staging memakai akun Owner.
