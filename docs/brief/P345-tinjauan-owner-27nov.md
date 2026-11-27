# Brief P3/P4/P5 Tambahan 3 — Tinjauan owner di pratinjau (27 Nov)

> Dari PM, 27 Nov 2026. Untuk C#1 (P3), C#2 (P4), C#3 (P5). Lanjutan Tambahan 2 di brief masing-masing.
> Mulai dengan `git fetch origin && git merge origin/main`. Cabang belum digabung ke main sampai owner menyetujui (owner 1 B).
> Gambar owner: `docs/modul/produksi-ck/referensi-owner-tinjauan-27nov/` (nama berkas = nomor butir).
> Acuan desain Apps Script yang sudah disetujui owner (baca saja, jangan diubah):
> `~/Documents/claude-project/SN-Sistem/.claude/worktrees/ck-fase-1/src/ui/` (`js-pembelian-ck.html`, `js-dokumen-stok-ck.html`, `js-persediaan-ck.html`, `js-data-stok-ck.html`, `css.html`) dan brief revisinya di `docs/modul/produksi-ck/BRIEF-REVISI-7-*.md`, `-8-*.md`, `-10-*.md` folder yang sama.

**Aturan prioritas:** keputusan owner di brief ini **mengalahkan** prototipe gaya B bila bentrok (tombol Kembali, pesan sukses, Catatan, Atur Barang, warna status, tabel opname). Selebihnya tetap sama 100% dengan prototipe. Butir bertanda **[U]** berlaku di semua layar ketiga agent dan jadi pola menu berikutnya.

## Aturan bersama [U]

- **U1. Format angka di isian dan tampilan** (aturan Apps Script R7-2). Uang: `Rp111.213` (Rp, tanpa spasi, titik ribuan) di isian maupun tampilan, termasuk saat diketik dan saat isian berisi nilai tersimpan. Jumlah, konversi, berat, Min: `10.000` dan `1.250,5`. Nol tampil `0`, bukan `-0`; minus memakai `−`. Nilai yang dikirim dan disimpan tetap angka murni. Validasi tetap jalan. Audit **semua** isian angka dan teks angka: form, tabel, ringkasan, popup, laporan impor, dan cetak.
- **U2. Kembali = tautan teks di atas judul** (acuan `p4-2c-tombol-kembali-acuan-appscript.png`). Ikon panah kiri + "Kembali ke <halaman asal>" (mis. "Kembali ke Purchase Order"), teks kecil abu, berubah gelap saat hover. Tombol "Kembali" di kanan judul dihapus. Tujuan = halaman asal (Detail Stok → Daftar Stok; dokumen dibuka dari Detail Stok → kembali ke Detail Stok itu). Berlaku di semua halaman form dan detail. Dokumen yang dibuka dari Detail Stok memakai `?id=<id-dokumen>&stok=<id-barang>`; bila `stok` ada, Kembali menuju `/central-kitchen/daftar-stok/?stok=<id-barang>` berlabel "Kembali ke Detail Stok" (jawaban PM atas pertanyaan C#3, berlaku untuk PO, Faktur, Opname, Terbuang).
- **U3. Pesan sistem dalam kotak di bawah judul** (`p4-2b-*.png`). Sukses: kotak hijau (latar hijau muda, teks hijau tua, ikon centang, sudut dan jarak setara kartu prototipe), mis. "PO-20261127-002 tersimpan." Galat simpan: kotak merah di tempat yang sama dengan sebab yang jelas; galat isian tetap di isiannya. Pesan hilang begitu pengguna pindah halaman (termasuk buka detail lalu kembali). Teks polos di bilah bawah dihapus. Tidak boleh ada simpan yang gagal tanpa pesan terlihat.
- **U4. Catatan masuk ke form, paling bawah** (`p4-2d-*.png`, `p4-3a-*.png`; pola Apps Script `js-pembelian-ck.html`). Tidak ada tautan/popover "Catatan" atau "Sumber & catatan" di kanan atas kartu. Catatan = textarea lebar penuh setinggi ±4 baris, di bagian paling bawah form (sesudah daftar barang, sebelum bilah Ringkasan). Di Detail Dokumen, Catatan tampil baca saja di posisi yang sama bila ada.
- **U5. Atur Barang = tabel** (`p4-2a-*.png`; pola Apps Script `stkBeliPilihHasil` dan `stkP5PilihHasil`). Dialog lebar, cari "Cari nama atau SKU" + filter Kategori, tabel gaya B dengan kolom: centang (judulnya centang "pilih semua hasil"), Nama, SKU, Kategori, Satuan (daftar satuan dipisah koma). Opname menambah Jenis dan Stok Sistem; Stok Terbuang menambah Jenis dan Stok Tersedia. Teks jumlah terpilih ("2 dipilih"). Di HP tabel bergulir ke samping dengan kolom centang + Nama beku (U7).
- **U6. Warna status** (desain Apps Script `css.html` baris 767–770, 843–845). Draf abu netral, Menunggu kuning, Diproses biru, Diterima hijau, Tersimpan hijau, Void merah; Normal hijau, Menipis kuning, Minus merah. Pakai badge prototipe; bila nada abu atau biru belum ada, buat varian lokal dengan pola kelas yang sama (latar lembut + tinta), terang dan gelap.
- **U7. Kolom beku pada tabel bergulir** (`p5-4a-*.png`; aturan Apps Script R10-1). Kolom paling kiri diam saat tabel digulir ke samping; **bayangan tipis** di tepi kanannya hanya saat tabel sedang digulir (tidak tampil di posisi awal); latar sel beku tidak tembus pandang dan ikut latar baris termasuk hover. Berlaku di semua tabel yang bisa digulir: daftar, tabel isian opname/terbuang, Atur Barang, Detail Stok, Detail Dokumen.
- **U8. Filter tanggal = satu tombol di baris filter + kalender rentang** (owner 1 A; pola Apps Script `stkP5Periode`, `stkP5Preset`, `stkP5Kalender` di `js-persediaan-ck.html`).
  - Tombol bergaya filter faceted prototipe, di baris yang sama dengan cari dan filter lain (urutan: cari, Tanggal, filter lain, lalu Kolom di kanan). Label "Tanggal" saat kosong; saat terisi menampilkan rentangnya, mis. "1 Nov 2026 – 27 Nov 2026".
  - Klik membuka pemilih rentang (popover di laptop, dialog di HP): pilihan cepat **Hari Ini, Kemarin, 7 Hari Terakhir, Minggu Ini, Minggu Lalu, 30 Hari Terakhir, Bulan Ini, Bulan Lalu**; kalender **2 bulan** di laptop (1 bulan di HP) dengan klik tanggal awal lalu akhir; ringkasan rentang; tombol Batal, Terapkan, dan Hapus filter. Minggu mulai Senin, nama bulan bahasa Indonesia, zona WIB.
  - Dua isian tanggal terpisah dan popover "Periode dan jenis barang" di subjudul dihapus. Daftar Stok: bawaan Bulan Ini, subjudul jadi teks biasa "Pergerakan barang · <rentang>", dan Jenis jadi filter faceted sendiri di baris filter. Daftar dokumen: bawaan semua tanggal.
  - Tanpa paket npm baru (buat lokal di folder layarmu). Berlaku di semua daftar yang punya tanggal: PO, Faktur, Daftar Stok, Stok Opname, Stok Terbuang.
- **U9. Kolom Aksi** (owner 2 A): Daftar Stok memakai **tombol ikon mata** langsung (tombol ikon ghost prototipe, `aria-label` "Lihat stok <nama>") yang membuka Detail Stok; menu ⋯ di Daftar Stok dihapus. Daftar dokumen (PO, Faktur, Opname, Terbuang) tetap memakai menu ⋯ karena aksinya banyak.
- **Migrasi SKU satuan** (owner 3 A): PM memeriksa lalu menggabungkan migrasi C#1 itu saja ke main lebih dulu supaya masuk `ssn-staging`; tampilan tetap menunggu persetujuan owner. C#1: taruh migrasi di **commit tersendiri** yang hanya berisi berkas migrasi.

## C#1 — P3 Data induk

1. **1a, 1b**: U1 di form Bahan Baku (Harga beli, Konversi, Min, Harga modal), Supplier, dan laporan impor.
2. **1c**: Monitor (dan semua isian hidup/mati lain) memakai **sakelar** (switch, `role="switch"`), pola Apps Script `stk-switch` di `js-data-stok-ck.html`, bukan pil teks "ON". Boleh memakai Switch dari `radix-ui` yang sudah terpasang, atau versi lokal.
3. **1d, simpan gagal**: temuan PM, isian SKU satuan berstatus `required` (`bahan-baku/form.tsx` baris 163), padahal PRD keputusan 66 menyebut SKU satuan **opsional**; browser menahan simpan tanpa pesan yang terlihat. Perbaiki: SKU satuan opsional, cek juga SKU bahan terhadap keputusan 45, dan semua kegagalan simpan memakai U3.
   - Database: `ck.bahan_satuan.sku` dan registri `sku` masih `not null`/kunci utama. PM mengizinkan C#1 membuat **satu migrasi baru** di `supabase/migrations/` (jangan ubah migrasi lama): SKU satuan boleh kosong (registri hanya untuk yang terisi), SKU satuan berawalan `IMP-` hasil impor dijadikan kosong, dan fungsi impor tidak lagi membuat `IMP-<uuid>`. Laporkan jumlah SKU **bahan** berawalan `IMP-` di data lokal beserta usulannya; jangan ubah tanpa jawaban PM.
   - Uji di Supabase lokal. Migrasi baru sampai ke `ssn-staging` hanya lewat main; PM yang memutuskan kapan.
4. U2, U3, U4 (bila ada Catatan), U7 di Bahan Baku dan Supplier.

## C#2 — P4 Pembelian

1. **2a**: U5 di PO dan Faktur manual.
2. **2b, 2c, 2d**: U3, U2, U4 di PO dan Faktur (daftar, form, detail).
3. **2e, Cetak PO** (`p4-2e-cetak-po.png`):
   - SKU = SKU satuan bila diisi, selain itu SKU bahan. SKU berawalan `IMP-` (kode sementara impor) diperlakukan sebagai kosong.
   - Tampilkan Status dokumen di kepala cetak.
   - Subtotal dan Total rata kanan, sejajar kolom Subtotal; Total berhuruf lebih besar dan tebal.
   - Format U1. Terapkan pola yang sama di cetak Faktur bila ada.
4. **3a**: Faktur, **Sumber** jadi isian pertama di kartu Informasi Dokumen (sebelum PO/Supplier); Catatan paling bawah (U4).
5. **3b, Buat Faktur dari PO**: owner tidak menemukan jalannya. Tambahkan tombol **Buat Faktur Pembelian** di Detail PO berstatus Menunggu atau Diproses (peran yang boleh menulis), dan item yang sama di menu Aksi daftar PO. Tombol membuka form Faktur dengan Sumber = Dari PO dan PO itu terpilih, baris barangnya terisi. Di form Faktur, pilihan PO hanya menampilkan PO Menunggu/Diproses; bila kosong tampil petunjuk "Belum ada PO final. Simpan final PO dulu." PO Draf tidak bisa dibuatkan Faktur.
6. **3c**: U6 di PO dan Faktur.
7. U1 dan U7 di semua layar P4.

## C#3 — P5 Stok

1. **4a**: U7 di Daftar Stok, termasuk latar sel beku saat baris di-hover (`p5-4a-*.png` baris CK Kresek).
2. **4b, judul dua tingkat** (keputusan 146; pola Apps Script `stkP5TabelGrup` + `css.html` baris 837–842): label grup HURUF KAPITAL (MASUK, KELUAR, SELISIH OPNAME) rata tengah; garis pemisah vertikal di tepi kiri dan kanan tiap grup; kolom **Total** di posisi pertama grup dan bertulisan tebal (judul dan isi); rincian fase 1: Masuk → Faktur, Keluar → Terbuang, Selisih Opname → Selisih Hitung dan Telat Input; kolom di luar grup setinggi dua baris judul. Semua rincian ada di panel Kolom.
3. **4c, Detail Stok**: nama barang pindah ke dalam kartu Informasi Stok sebagai baris pertama, tebal, lebih besar dari teks isi tetapi lebih kecil dari judul "Detail Stok" (mis. `text-lg font-semibold`). Subjudul nama di bawah judul halaman dihapus.
4. **4d, 4e, 5a**: tunggu U8 dan U9. Ikon mata di tabel Pergerakan Stok tetap.
5. **5b, tabel isian Stok Opname** (`p5-5b-*.png`; pola Apps Script `stkP5DokFormBaris` dan revisi 10; Majoo `referensi-majoo/05-stok-opname-buat.png`). Ganti kartu per barang dengan tabel Rincian Barang:
   - Kolom: Barang (nama tebal + SKU kecil), Stok Sistem, Stok Fisik (isian per satuan sebaris `[1] sak [2] kg [3] g = 27.003 g`), Selisih, Catatan (isian satu baris), Aksi (ikon tong sampah).
   - Di laptop satu baris rata. Di HP tabel bergulir ke samping dengan kolom Barang beku (U7).
   - Detail Dokumen opname memakai susunan kolom yang sama (baca saja).
6. **5c**: tombol hapus per baris (ikon tong sampah + `aria-label` "Hapus <nama>").
7. **5d, status tetap Draf** (`p5-5d-*.png`): reproduksi. Simpan Draf → Draf memang benar; Simpan Final (popup) → Tersimpan. Bila Simpan Final gagal (mis. semua baris belum dihitung) atau ditolak, alasannya wajib tampil (U3). Laporkan sebab yang ditemukan.
8. **6, Stok Terbuang** sama dengan butir 5: tabel isian dengan kolom Barang, Stok Tersedia, Jumlah, Satuan, Alasan, Aksi (Majoo `06-stok-terbuang-input.png`), hapus per baris, status dan pesan U3, Detail Dokumen sesusun.
9. U1–U7 di semua layar P5.

## Kriteria selesai (ketiga agent)
- [ ] Tes fungsi yang sudah lolos tetap lolos. Tes baru untuk perilaku baru: format angka di isian (ketik `111213` → `Rp111.213`), simpan dengan SKU satuan kosong (C#1, lokal), pesan sukses hilang setelah pindah halaman, Buat Faktur dari PO (C#2), hapus baris dan Simpan Final → Tersimpan (C#3).
- [ ] `tests/pN-ui.spec.ts`: elemen yang diubah oleh brief ini dibandingkan dengan spesifikasi di sini (bukan prototipe); elemen lain tetap dibandingkan dengan prototipe. Chromium 360/1280 dan WebKit 360, terang dan gelap, axe lolos.
- [ ] Tangkapan `banding-*` diperbarui dan dicatat di `QA-PN.md` per nomor butir owner.
- [ ] Diff hanya di wilayah berkas (C#1 tambahan: satu migrasi baru). CI hijau. Laporan singkat per nomor butir, lalu tunggu.
