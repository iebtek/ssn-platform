# P146 bagian Produk · Produk Utama, Ekstra, Paket, dan Master Resep (cabang `codex/p146-produk`)

**Tujuan:** menyediakan pengaturan menu jual, harga enam saluran, pilihan outlet jual, versi terjadwal, serta Master Resep di modul Outlet (PRD O6), terpisah dari produk dan resep Central Kitchen (`ck.*`). Dibangun paralel terhadap `P146-1b` dengan memisahkan bagian mandiri dari bagian yang menunggu tabel Bahan Baku Outlet.

## Bacaan
Dokumen dan mockup hanya ada di laptop (jangan disalin ke repo, repo publik):
- `/Users/iebtek/Documents/claude-project/ssn-platform/docs/modul/outlet/PRD-O6-pengaturan.md` (revisi 6, seluruh bagian 2, 4, dan 7)
- `/Users/iebtek/Documents/claude-project/ssn-platform/docs/modul/outlet/PRD-O1-inventory.md` bagian 2.1 (urutan grup) dan 2.3 (pilihan outlet navbar)
- Mockup yang sudah di-ACC: `/Users/iebtek/Documents/claude-project/acuan-p146/kode-prototipe/outlet/_layar/produk/` (`utama/`, `ekstra/`, `paket/`, `master-resep/`, `_bersama/`) dan `_data/produk.ts`
Di repo: `apps/web/app/outlet/_bersama/data-outlet.ts`, `apps/web/app/outlet/_bersama/pilih-outlet-navbar.tsx`, `apps/web/app/central-kitchen/_bersama/` (pola tabel, formulir, dan dialog Atur Kategori), serta `supabase/migrations/20261201000100_ck_acuan_tabel.sql` (acuan versi resep).

## Diminta
1. **Rute dan layar di `apps/web/app/outlet/`** (seluruh formulir Produk Utama, Ekstra, dan Paket berbentuk **Bertahap**, bilah bawah Hapus / Kembali / Lanjut / tombol merah di kanan):
   - `/outlet/produk-utama/` · Produk Utama (info, deskripsi, foto dikecilkan di klien, kategori lewat dialog Atur kategori…, satuan lewat Atur satuan…, SKU otomatis bila kosong, harga 6 saluran, kelompok Ekstra, resep dasar, **Pilih Outlet**, Produk Favorit, sakelar **Tampil di kasir**, serta ringkasan nama produk dan perkiraan margin kotor). Tidak ada bagian Varian.
   - `/outlet/produk-ekstra/` · Produk Ekstra (kelompok bebas, Wajib/Opsional, Pilih Salah Satu/Beberapa, daftar pilihan bertipe **Buat baru** atau **Pilih dari inventori** dengan harga 6 saluran dan resep langsung di formulir, **Pilih Outlet**, sakelar **Tampil di kasir**, tombol **Salin kelompok** di daftar dan bilah bawah).
   - `/outlet/produk-paket/` · Produk Paket (nama, kode otomatis, foto, kategori, harga 6 saluran, Produk Favorit, **Pilih Outlet**, isi paket berupa daftar produk utama dan jumlah, sakelar **Tampil di kasir**).
   - `/outlet/master-resep/` · Master Resep (kode otomatis, nama, hasil resep berupa jumlah dan satuan dari daftar satuan yang sama dengan Produk Utama, daftar bahan, tombol merah **Terapkan**, dan daftar menu terdampak sebelum menerapkan perubahan).
2. **Kategori dan Satuan sendiri:**
   - Satu daftar Kategori untuk Produk Utama dan Paket (terpisah dari `ck.kategori`), menampilkan kolom Dipakai dan menolak hapus saat masih dipakai.
   - Satu daftar Satuan untuk Produk Utama dan Master Resep, menolak hapus saat masih dipakai.
3. **Harga 6 saluran dan Pilih Outlet (US-6, US-9):**
   - Saluran Kasir, GrabFood, GoFood, ShopeeFood, QPON, TikTok. Kosong berarti mengikuti harga Kasir; `0` berarti gratis dan disimpan terpisah dari kosong.
   - Pilihan **Semua** disimpan sebagai penanda tersendiri (agar outlet baru otomatis ikut) dan **Sebagian** sebagai daftar outlet spesifik. Minimal satu outlet harus dipilih.
   - Kolom **Dijual di outlet** di daftar menampilkan kode outlet (mis. `02, 03`), nama lengkap saat disorot atau diketuk.
   - Validasi server US-9: ekstra wajib yang tidak dijual di outlet produk ditolak; paket hanya bisa dijual di outlet yang menjual seluruh isinya; melepas outlet dari produk isi paket atau ekstra wajib ditolak beserta daftar yang harus dibereskan.
4. **Tampilkan, Terapkan, jadwal WIB, dan riwayat (US-7, US-10):**
   - Tombol merah **Tampilkan** (Utama, Ekstra, Paket) membuka popup **Tampilkan sekarang**, **Jadwalkan** (tanggal & jam WIB masa depan), atau **Simpan tanpa ditampilkan**. Di Master Resep bernama **Terapkan**.
   - Versi terjadwal disimpan terpisah dari versi berlaku. Mengubah isian saat ada jadwal tetap menjaga jadwal lama; versi berlaku baru berganti saat waktu jadwal tiba atau jadwal dijalankan.
   - Satu jadwal per item. Ikon jadwal kuning tampil di kanan nama pada daftar; berubah merah beserta sebab di popup bila validasi US-9 gagal saat jadwal dijalankan. Label jadwal tampil di samping judul formulir.
   - Saat sakelar **Tampil di kasir** dimatikan, tombol merah menjadi **Simpan** tanpa pilihan jadwal dan jadwal aktif ikut dibatalkan setelah konfirmasi.
   - Riwayat perubahan mencatat pelaku, peran, waktu, nilai lama, dan nilai baru (termasuk pembuatan, ubah, batal, dan eksekusi jadwal).
   - Produk yang pernah terjual tidak bisa dihapus (disembunyikan lewat **Tampil di kasir**). Produk dengan resep dasar kosong belum bisa ditampilkan di kasir.

## Pemeriksaan ketergantungan terhadap `P146-1b`
**Ya, bagian Produk bergantung pada `P146-1b` di empat titik berikut:**
1. **Master bahan dan satuan** (`outlet.bahan`, `outlet.bahan_satuan`): resep di Master Resep, Produk Utama, dan pilihan Ekstra tipe **Pilih dari inventori** merujuk ke ID bahan baku outlet beserta konversi satuannya.
2. **Aturan berlaku di outlet** (`outlet.bahan_outlet`): validasi server US-9 wajib menolak produk/ekstra tampil di outlet yang belum mengaktifkan bahan resepnya, serta menolak penonaktifan/pelepasan bahan di 1b bila masih dipakai resep.
3. **Harga modal (HPP) per outlet** (`outlet.stok_saldo`): perhitungan harga modal resep, rentang HPP di bilah bawah formulir, perkiraan margin kotor, dan peringatan harga jual di bawah HPP membaca `harga_modal` per outlet dari 1b.
4. **Cek hapus bahan di 1b**: PRD O1 US-1 menuntut hapus bahan ditolak jika masih dipakai resep.

**Bagian yang tetap bisa dikerjakan paralel sekarang (tanpa menunggu 1b):**
- Skema dan layar Kategori Produk, Satuan Produk/Master Resep, serta penyimpanan foto.
- Skema, fungsi server, dan layar penuh **Produk Utama** (kecuali baris bahan resep nyata), **Produk Ekstra** (termasuk tipe **Buat baru**, **Salin kelompok**, validasi ekstra wajib terhadap outlet), dan **Produk Paket** (termasuk validasi isi paket terhadap outlet).
- Harga 6 saluran (membedakan kosong dan `0`) dan aturan **Pilih Outlet** (`Semua` vs `Sebagian`).
- Mesin **Tampilkan / Terapkan**, versi berlaku vs versi terjadwal WIB, edit versi terjadwal, sakelar **Tampil di kasir**, ikon jadwal kuning/merah, dan tabel riwayat perubahan.
- UI seluruh formulir bertahap, ringkasan, tabel geser HP, mode terang dan gelap, memakai data tiruan di tes terisolasi.

**Bagian yang disambung setelah `P146-1b` digabung ke `main`:**
- Foreign key baris resep ke `outlet.bahan` dan `outlet.bahan_satuan`, validasi server US-9 terhadap `outlet.bahan_outlet`, dan cek balik hapus/lepas bahan terhadap `outlet.resep_baris`.
- Pembacaan HPP nyata dari `outlet.stok_saldo` (selama belum tersambung, harga modal tampil "Belum ada harga" dan margin kotor tampil `—`).
- Pendaftaran grup menu **Produk** di empat berkas bersama (lihat Koordinasi paralel).

## Koordinasi paralel (dengan `P146-1b`)
- **Rentang nomor migrasi milik Produk:** `20261227020000` sampai `20261227029999`. Gunakan `create schema if not exists outlet;`.
- **Berkas bersama selama paralel:** **jangan disentuh** (`apps/web/app/gaya/workspaces.ts`, `apps/web/app/gaya/workspaces.test.mjs`, `apps/web/app/gaya/menu-ikon.ts`, `tests/p137-menu-samping.spec.ts`, `apps/web/app/_kerangka/workspace-shell.tsx`, `apps/web/app/outlet/_bersama/data-outlet.ts`, `apps/web/app/outlet/_bersama/pilih-outlet-navbar.tsx`).
- **Aktivasi menu Produk:** setelah `P146-1b` digabung, rebase cabang ini ke `main`, lalu tambahkan satu commit sambungan yang mendaftarkan grup **Produk** (Produk Utama, Produk Ekstra, Produk Paket, Master Resep) di antara **Stok** dan **Pengadaan** pada keempat berkas bersama serta mengaktifkan foreign key + cek `outlet.bahan` / `outlet.stok_saldo`.
- Semua fungsi RPC baru ditaruh di `apps/web/app/outlet/_bersama/data-produk.ts` atau di folder fitur Produk.
- Mengikuti kontrak tabel bahan pada `P146-1b` bagian *Kontrak tabel lintas pekerjaan*.

## Hak akses (diperiksa di menu, tautan langsung, tombol, dan fungsi server)
| Aksi | Boleh | Ditolak |
|---|---|---|
| Lihat produk, harga jual, resep, dan harga modal | Purchasing, Manager, Owner | Crew, Finance, HRD, Logistik, Inventory CK, Freelance |
| Tambah, ubah, salin, hapus (bila belum terjual), Tampilkan, Terapkan, atur jadwal, kelola kategori dan satuan | Manager, Owner | Purchasing, Crew, Finance, HRD, Logistik, Inventory CK, Freelance |

- **Resep dan harga modal adalah rahasia usaha:** fungsi server tidak boleh mengirim data resep maupun harga modal ke akun Crew, Finance, HRD, Logistik, Inventory CK, maupun Freelance.

## Aturan database
- Migrasi baru bernomor di rentang `20261227020000`–`20261227029999`.
- **Skema `ck.*` tidak disentuh.** Data `hrd.outlet`, jam kerja, titik lokasi, dan `hrd.wallet_outlet` tidak diubah.
- Semua tabel produk di skema `outlet` mengaktifkan RLS dan `revoke all` dari `public, anon, authenticated`; akses hanya lewat fungsi `security definer` dengan `set search_path = ''`.
- Versi berlaku dan versi terjadwal disimpan terpisah. Waktu jadwal memakai jam server (`Asia/Jakarta` / WIB), bukan jam perangkat.
- Master Resep menolak referensi ke Master Resep lain dan menolak hapus saat masih dipakai produk atau pilihan ekstra.
- Harga per saluran menyimpan `null` untuk kosong dan `0` untuk gratis secara eksplisit.
- Riwayat perubahan hanya-tambah (trigger menolak `update`, `delete`, `truncate`).
- Nama dan SKU/kode unik untuk item aktif (case-insensitive, `btrim`). Kode/SKU otomatis dibuat bila kosong.

## Skenario wajib (pgTAP dan browser)
- **Lulus:**
  - Manager membuat Kategori dan Satuan sendiri, lalu membuat Produk Utama baru; bawaan dijual di Semua Outlet dan menambah outlet baru kelak otomatis ikut tercakup.
  - Harga saluran kosong mengikuti Kasir, sementara harga saluran `0` tersimpan dan terbaca sebagai Rp0.
  - Menjadwalkan perubahan pada produk yang sudah tampil menjaga versi lama tetap berlaku sampai waktu jadwal tiba; menyunting ulang isi terjadwal tidak mengubah jadwal.
  - Mematikan sakelar **Tampil di kasir** membatalkan jadwal aktif setelah konfirmasi dan menghentikan produk di kasir tanpa menghapus isinya.
  - **Salin kelompok** Ekstra membuat salinan belum tampil dan belum terpasang di menu mana pun.
  - Produk Paket hanya memperbolehkan outlet yang menjual seluruh isi paketnya.
  - Purchasing dapat membuka halaman Produk dan melihat harga jual serta resep, namun semua tombol ubah disembunyikan dan panggilan fungsi tulis ditolak.
  - *(Tahap sambungan setelah 1b masuk)* Produk yang memakai bahan belum berlaku di outlet `04` ditolak tampil di `04`, rentang HPP dan margin kotor terhitung per outlet, dan hapus bahan di 1b ditolak saat masih dipakai resep.
- **Gagal yang harus ditolak:**
  - Crew, Finance, HRD, Logistik, Inventory CK, atau Freelance memanggil fungsi baca maupun tulis Produk/Resep.
  - Purchasing memanggil fungsi tambah, ubah, Tampilkan, Terapkan, atau jadwal.
  - Memasang kelompok Ekstra wajib yang tidak dijual di outlet produk; melepas outlet dari produk yang masih menjadi isi Paket; melepas outlet dari kelompok Ekstra wajib yang masih terpasang pada produk.
  - Menghapus kategori atau satuan yang masih dipakai; memasukkan Master Resep ke dalam Master Resep lain; menjadwalkan waktu WIB yang sudah lewat; menampilkan Produk Utama tanpa resep dasar (saat sambungan resep aktif).
  - `update`, `delete`, atau `truncate` langsung pada tabel riwayat perubahan produk.
- **Regresi:**
  - `supabase/tests/p146_outlet.test.sql` dan tes menu/CK yang ada tetap lulus (sebelum dan sesudah rebase dengan 1b).

## Keputusan tambahan
- **Pilih Outlet** memuat outlet `Buka` dan `Belum lengkap`; outlet `Tutup` tidak bisa dipilih (Owner 26 Des).
- Master Resep ikut menampilkan pilihan outlet navbar (harga modal per outlet).
- Jadwal Tampilkan/Terapkan dievaluasi di server saat data dibaca atau ditulis; tanpa penjadwal atau layanan baru.
- Foto produk memakai bucket privat baru.
- Cek balik hapus bahan terhadap resep dikerjakan di commit sambungan, sesudah 1b masuk.

## Tidak termasuk
Layar kasir/POS (O2), struk, printer, pembayaran, harga berbeda per outlet, harga berdasarkan jam, tombol "habis", layar Impor Excel, skrip pemindahan satu kali dari Majoo (US-8 menunggu berkas Excel Owner dan 1b), sinkronisasi ke aplikasi pesan antar, serta resep atau harga asli (semua tes memakai data buatan).

## Cara uji Owner
*(Setelah cabang Produk di-rebase bersama 1b di Staging)*: buat satu Kategori dan Satuan coba, buat satu Master Resep, satu Produk Ekstra wajib lalu **Salin kelompok**, satu Produk Utama dengan harga saluran kosong dan Rp0, lalu jadwalkan perubahan untuk beberapa menit ke depan dan periksa ikon jadwal kuning. Uji paket dengan satu isi yang hanya dijual di `02`. Buka dari akun Purchasing (pastikan lihat saja) dan akun Crew (pastikan ditolak). Uji laptop dan HP, mode terang dan gelap.

## Bukti
pgTAP untuk seluruh aturan US-6, US-7, US-9, US-10, hak akses, dan penolakan data resep untuk Crew. Tes browser 360 dan 1280 (terang dan gelap, data buatan). Typecheck, lint, dan build hijau. Tangkapan layar serta catatan `DEV-P146-produk` dan `QA-P146-produk` di `docs/modul/outlet/` (seperti tahap 1a, hanya data buatan). Satu commit per butir, push sekali.

