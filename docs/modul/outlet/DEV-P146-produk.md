# DEV P146 bagian Produk · Produk Utama, Ekstra, Paket, dan Master Resep

Cabang `codex/p146-produk`. Implementasi bagian mandiri PRD O6 (Produk Outlet) yang berjalan paralel terhadap `P146-1b`, terpisah dari `ck.*` dan tidak menyentuh berkas bersama yang dipegang `P146-1b`.

## Perubahan

1. **Logika murni dan tes unit** (`apps/web/app/outlet/_bersama/produk-logika.ts`, `apps/web/app/outlet/_bersama/produk-logika.test.mjs`):
   - Harga 6 saluran (membedakan `null` = ikut Kasir dan `0` = gratis).
   - Kode otomatis (`PU-xxx`, `PP-xxx`, `RS-xxx`) yang melewati kode terpakai tanpa membedakan huruf besar/kecil.
   - Cakupan Pilih Outlet (`Semua` sebagai penanda tersendiri agar outlet baru otomatis ikut, vs `Sebagian`) dan deteksi outlet terhalang.
   - Validasi/format waktu WIB dan rentang harga modal/margin kotor (mengabaikan `null` agar tidak dihitung Rp0).
2. **Database dan bucket foto privat** (`supabase/migrations/20261227020000_p146_produk.sql`):
   - Skema `outlet` (pakai `create schema if not exists outlet;`) dengan tabel `kategori_produk`, `satuan_produk`, `master_resep`, `master_resep_versi`, `produk_ekstra`, `produk_ekstra_versi`, `produk_ekstra_pilihan`, `produk_utama`, `produk_utama_versi`, `produk_paket`, `produk_paket_versi`, `produk_paket_isi`, `resep_baris`, dan `produk_riwayat`.
   - Seluruh tabel mengaktifkan RLS dan `revoke all` dari `public, anon, authenticated`; akses hanya lewat RPC `security definer` dengan `set search_path = ''`.
   - Riwayat `outlet.produk_riwayat` hanya-tambah lewat trigger penolak `UPDATE`, `DELETE`, dan `TRUNCATE`.
   - Bucket privat `outlet-produk` (baca: Owner/Manager/Purchasing; unggah/hapus: Owner/Manager).
   - Validasi server US-9 (ekstra wajib vs outlet produk, paket vs outlet seluruh isinya, lepas outlet isi paket/ekstra wajib ditolak beserta daftar yang harus dibereskan, outlet `Tutup` ditolak, outlet `Buka` dan `Belum lengkap` diperbolehkan).
   - Mesin versi berlaku/draf/terjadwal WIB (`Asia/Jakarta`) dievaluasi di server lewat `outlet.evaluasi_jadwal_produk()` saat data dibaca atau ditulis; kegagalan US-9 saat waktu tiba ditandai pada `jadwal_gagal`.
   - Guard `outlet.bahan_terhubung()` memakai `to_regclass` agar tetap aman sebelum maupun sesudah `P146-1b` digabung (saat `1b` tersedia, Produk Utama tanpa resep dasar ditolak tampil dan Master Resep tanpa bahan ditolak diterapkan).
   - Validasi isi paket menolak `produk_utama_id` yang tidak ada atau sudah dihapus lunak.
   - Tidak menyentuh skema `ck.*`, `hrd.outlet`, jam kerja, titik lokasi, maupun `hrd.wallet_outlet`.
3. **Tes pgTAP** (`supabase/tests/p146_produk.test.sql`):
   - Menguji skema, RLS, bucket privat, trigger append-only riwayat, penolakan baca/tulis untuk Crew/Finance/HRD/Logistik/Inventory CK/Freelance, mode lihat saja Purchasing, harga `null` vs `0`, `jual_semua`, outlet `Tutup` ditolak (memakai `05` agar sesuai constraint `hrd.wallet_outlet`), Master Resep bersarang ditolak, hapus kategori/satuan/master resep terpakai ditolak, US-9 ekstra wajib dan paket, Salin kelompok, jadwal WIB (tolak lampau, edit isi tetap menjaga jadwal, promosi jatuh tempo, ubah/batal jadwal, `jadwal_gagal`, dan matikan `Tampil di kasir`), serta penolakan hapus produk yang pernah terjual.
4. **Lapisan klien RPC dan UI bersama Produk** (`apps/web/app/outlet/_bersama/data-produk.ts`, `apps/web/app/outlet/_produk/*`):
   - Pembungkus `rpcProduk`, helper `storageFotoProduk`, pemilih kategori (`AturKategori` CK) dan satuan (`AturSatuanDialog`), pengunggah foto privat yang dikecilkan di klien, dialog harga 6 saluran, tabel `DijualOutlet`, ikon/label/dialog jadwal WIB (`terbit-ui.tsx`), tabel `RiwayatPerubahan` hanya-baca, `TataLetakRingkas`, `FormulirBagian` bertahap, dan `PenyuntingResep` (baris Master Resep; pengingat sambungan `P146-1b` untuk baris bahan).
   - Seluruh sakelar terkunci/lihat saja dibungkus `<fieldset disabled>` agar nonaktif secara bawaan HTML.
5. **Empat layar Produk Outlet**:
   - `apps/web/app/outlet/produk-utama/{page.tsx,form.tsx,ekstra.tsx}`
   - `apps/web/app/outlet/produk-ekstra/{page.tsx,form.tsx}`
   - `apps/web/app/outlet/produk-paket/{page.tsx,form.tsx,isi.tsx}`
   - `apps/web/app/outlet/master-resep/{page.tsx,form.tsx}`

## Pola yang diikuti

- Tabel daftar meniru `apps/web/app/outlet/daftar-outlet/page.tsx` (`TabelCK`, `AksiBaris`, `ProductFilter`, `DialogHapus`, `GalatMuat`).
- Kontrak RPC `rpcProduk` meniru `rpcOutlet` pada `apps/web/app/outlet/_bersama/data-outlet.ts`.
- Formulir bertahap, kartu ringkasan kanan, `DialogTerbit`, `LabelJadwalKepala`, `DijualOutlet`, `DialogHargaSaluran`, dan `RiwayatPerubahan` mengikuti mockup ACC `acuan-p146/kode-prototipe/outlet/_layar/produk/`.
- Isian angka memakai `Angka` dari `apps/web/app/central-kitchen/bahan-baku/angka.tsx` (pembungkus `InputAngka`).

## Batas paralel (tidak disentuh)

- `apps/web/app/gaya/workspaces.ts`, `apps/web/app/gaya/workspaces.test.mjs`, `apps/web/app/gaya/menu-ikon.ts`, `tests/p137-menu-samping.spec.ts`, `apps/web/app/_kerangka/workspace-shell.tsx`, `apps/web/app/outlet/_bersama/data-outlet.ts`, dan `apps/web/app/outlet/_bersama/pilih-outlet-navbar.tsx`.

## Sisa untuk PM dan commit sambungan pasca-P146-1b

Selesai pada commit sambungan pasca-merge `origin/main` (`fd63fb49`):

1. **Aktivasi menu Produk**: grup **Produk** (Produk Utama, Produk Ekstra, Produk Paket, Master Resep) didaftarkan di antara **Stok** dan **Aktivitas** pada `workspaces.ts`, `workspaces.test.mjs`, `menu-ikon.ts`, dan `tests/p137-menu-samping.spec.ts`. `produkBelumDiMenu` di `tests/p14z-bilah-penjaga.spec.ts` dihapus dan keempat rute Produk kini diuji penuh.
2. **Sambungan tabel bahan & HPP (`P146-1b`)**: migrasi `supabase/migrations/20261227020100_p146_produk_sambung_bahan.sql` mengaktifkan foreign key `outlet.resep_baris` ke `outlet.bahan` dan `outlet.bahan_satuan`, validasi US-9 terhadap `outlet.bahan_outlet` (produk utama dan ekstra inventori termasuk lewat Master Resep), pembacaan `harga_modal` per outlet dari `outlet.stok_saldo`, serta penolakan hapus/nonaktif/hapus satuan/lepas outlet pada `outlet_hapus_bahan` dan `outlet_simpan_bahan` (berbasis versi terbaru dengan seluruh perbaikan koreksi 1b dipertahankan).
3. **UI HPP & peringatan bawah HPP**: `PenyuntingResep`, `produk-utama`, `produk-ekstra`, `produk-paket`, dan `master-resep` tersambung ke `data.bahan`, rentang modal, margin kotor, serta peringatan harga jual Kasir di bawah harga modal.
4. **Tes pgTAP & browser**: `supabase/tests/p146_produk.test.sql` diperbarui memakai fixture bahan 1b, ditambah `tests/p146-produk.spec.ts` dan tangkapan layar di `docs/modul/outlet/qa-screenshot/p146-produk/`.

### Sisa untuk PM

1. **Teks deskripsi dialog kategori** (`apps/web/app/central-kitchen/_bersama/atur-kategori.tsx`): untuk `jenis="produk"`, kalimat bawaan masih berbunyi `Kategori untuk Acuan Produksi.`. Di luar wilayah cabang ini; pertimbangkan penambahan prop deskripsi di tugas terpisah.

## Koreksi 1

- Master Resep mengecek bahan usulan terhadap cakupan outlet versi Produk Utama dan pilihan Ekstra yang tampil atau menunggu jadwal. Pesan penolakan menyebut pemakai, bahan, dan outlet. Pengecekan yang sama diulang saat jadwal tiba.
- Evaluasi jadwal mengambil kunci transaksi Produk sebelum membaca antrean. Simpan dan hapus bahan mengambil kunci yang sama lalu kunci 1b untuk menjaga urutan perubahan bahan dan resep.
- Form membuka draf terbaru jika jadwal gagal. Membatalkan jadwal gagal mempertahankan draf baru. Penyimpanan dan penerbitan jadwal menyaring outlet Tutup atau terhapus, dengan minimal satu outlet layak untuk cakupan Sebagian.
- Jika simpan atau mati mengganti versi berlaku Produk Utama, server memeriksa bahwa cakupan outlet paket pemakai tetap terpenuhi. Penyimpanan draf untuk produk yang tampil mempertahankan versi berlaku.

