# DEV P44 · Pemulihan kiriman Wallet

## Implementasi

- `20261211000100_fin_wallet_kategori_outlet.sql` menambah ID kategori di Supplier dan pembayaran. Nama lama tetap disimpan untuk riwayat. Nama lama dipetakan hanya ketika tepat satu ID cocok. Pengaturan kategori supplier dan form Supplier membaca sumber kategori yang sama. Akun transfer memakai kunci Outlet 00–05 dan HO.
- Pengaturan Wallet memakai saklar akun supplier, dialog Putuskan, dan tiga tab bergaris bawah. Filter kategori hanya tampil di tab supplier. Simpan tab akun tidak menyentuh sambungan atau saklar supplier.
- `20261211000200_fin_biaya_admin.sql` dan kedua dialog pembayaran menyiapkan biaya admin bulat nonnegatif, bawaan nol. Penyimpanan nominal terpisah dari nilai faktur dan kompensasi.
- Adaptor DELETE memeriksa referensi per ID melalui `GET /v1/api/records/references`, memakai badan `{"ids":[...]}` untuk `DELETE /v1/api/records`, dan hanya menerima hasil sukses yang cocok. ID yang tidak ditemukan memerlukan peninjauan. Tiruan HTTP dipakai untuk tes. [OpenAPI Wallet 2.1.1](https://rest.budgetbakers.com/wallet/openapi/ui)

- `20261211000300_fin_wallet_antrean.sql` memisahkan status, klaim, jadwal ulang, dan ID transaksi utama serta admin. Pekerja mencocokkan nomor tepat di akun sumber. Catatan lama masih bisa dicocokkan berdasarkan catatan, nominal, dan waktu. Pembanding lama hanya dipakai untuk pengakuan kiriman, sementara penghapusan memerlukan ID tersimpan atau nomor unik yang cocok.
- `20261211000400_fin_wallet_pemulihan.sql` menambahkan pemulihan per pembayaran, coba lagi massal supplier, pencatatan manual, dan pembatalan oleh Owner atau Manager. Riwayat batal menyimpan pelaku, waktu, dan alasan. Faktur kembali Siap dibayar dan kompensasi kembali Disetujui. Jika respons kirim tiba saat pembayaran sudah dibatalkan, ID yang dikonfirmasi masuk antrean hapus. Bayar ulang kompensasi menambahkan akhiran pada nomor catatan Wallet.
- `20261211000500_fin_wallet_laporan.sql` menghubungkan laporan, detail Faktur, daftar Kompensasi, dan peringatan pengaturan ke status antrean. Total admin mengabaikan pembayaran yang dibatalkan. Laporan memakai TabelCK dan AksiBaris. Pemilih akun dan kategori memakai pola dialog Bayar. Status baru dicatat di hub design system.

## Pemulihan dan pemeriksaan Owner

- Hasil POST yang ambigu dicari kembali dengan nomor yang sama dan jeda bertambah sampai 24 jam. Selama belum ada kepastian, pekerja menahan POST berikutnya untuk mencegah transaksi ganda. Setelah Gagal, Finance dapat menelusuri nomor di Wallet sebelum memakai Coba lagi untuk pencocokan ulang atau menandai pencatatan manual yang sudah diverifikasi.
- Hasil DELETE yang tidak pasti tetap memerlukan pemeriksaan. Owner atau Manager dapat membuka Wallet, memeriksa nomor pembayaran, lalu memakai **Tandai sudah dihapus di Wallet** setelah memastikan catatan sudah hilang.
- Uji Owner memakai workflow resmi **Wallet ssn-staging**. Batas sesi berlaku untuk kirim utama, admin, dan hapus. Langkah uji ada di QA.
- PM memilih menu sesuai mockup P44. Ganti bukti mengikuti P57.

## Tindak lanjut tinjauan

- `20261211000600`–`20261211000900` menambah perbaikan berurutan tanpa mengubah migrasi sebelumnya, supaya tetap berlaku bila versi awal sudah terpasang di Staging. Status pemasangan di Staging tidak diperiksa.
- Transfer lama tanpa antrean ditempatkan sebagai manual dengan catatan pemeriksaan. Salinan yang belum diklaim ikut diperbaiki. Jika respons kirim sebelumnya masih belum pasti, pencocokan tetap dipertahankan.
- Laporan Pembayaran dan Kompensasi mengikuti jumlah aksi tertinggi dari seluruh baris yang dimuat. Hanya tabel yang punya baris dengan lebih dari dua aksi memakai menu titik tiga.
- Alasan Gagal membedakan nama kategori ganda, nominal nol, hierarki kategori yang belum diketahui, dan ID hapus yang tidak valid. Ringkasan dan jadwal pekerja mengabaikan kiriman di luar sesi tes.
- Coba lagi menolak perubahan akun atau kategori jika salah satu catatan pasangan telah tercatat. Akun sumber diperiksa terhadap akun kirim catatan tersebut.

## Batas pemulihan

- Catatan lama tanpa nomor BYR masih dapat dicocokkan untuk mengakui kiriman. Jika ID Wallet belum tersimpan dan nomor unik tidak bisa dicocokkan, aplikasi tidak menghapus berdasar kemiripan. Setelah status **Gagal hapus**, Owner memeriksa Wallet dan menandai penghapusan secara manual.
- Selama `protokol_p44=false`, pembatalan menunggu jika pekerja lama masih memegang klaim. Setelah klaim lama lepas tetapi sebelum pekerja P44 pertama aktif, pembatalan bisa menyiapkan antrean hapus yang belum dapat diproses pekerja lama. PM perlu memastikan pekerja P44 sudah aktif sebelum uji Owner.

## Regresi

- P14c dan P28 mengikuti menu AksiBaris di Laporan Pembayaran sambil tetap memeriksa peran, bukti, status, dan kirim ulang.
- P37 mempertahankan cek bukti transfer wajib. P40 menjalankan pekerja P44 pada antrean terisolasi, memeriksa lencana dan sebab galat secara terpisah, lalu membuktikan kirim ulang tidak membuat POST kedua.

## Integrasi P45 dan penemuan tes CI

- Merge P45 memakai `TabelCK` dan `AksiBaris` yang sama. Setiap tabel menghitung satu nilai `jumlahMaks` dari aksi nyata semua baris yang dimuat sebelum filter dan pagination. P37 menguji baris satu aksi dalam tabel yang masih punya tiga aksi, lalu ikon langsung sesudah tidak ada baris dengan lebih dari dua aksi.
- Run CI `48687016486` berhenti sebelum menjalankan skenario karena penemuan tes Playwright juga mengambil `tests/p44-wallet-hapus.test.mjs` milik `node:test`. Di Node 26, memilih file itu bersama `p40-kompensasi-wallet.spec.ts` saja sudah memunculkan kegagalan impor `walletTiruan`. Ekspor ada di berkas checkout. Pemindahan sementara file `node:test` dari cakupan Playwright membuat daftar tes kembali terbaca.
- Ketiga cek adaptor dipindah ke `p44-wallet-hapus.spec.ts` dan didaftarkan dengan runner Playwright, satu kali di Chromium 360 sebagaimana tes HTTP Wallet yang lain. Asersi tetap sama. Tes kontrak Edge P14c-3 sekarang memeriksa klaim dan penyelesaian RPC P44.

## Sisa untuk PM

- Verifikasi integrasi Staging dan respons DELETE Wallet sebenarnya pada akun tes. CI dan pemasangan fungsi ditangani PM.
