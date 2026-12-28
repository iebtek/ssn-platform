# P176-D · Faktur Outlet (cabang `codex/p176-d`)

**Tujuan.** Crew mencatat semua barang datang di outlet, dari Central Kitchen maupun supplier luar, melalui Faktur Pembelian. Faktur Final menambah stok outlet, menyimpan harga historis, dan dapat diperiksa harganya oleh Purchasing. Pembayaran Faktur Outlet tetap di luar P176-D.

## Keputusan Owner

Jawaban Owner berikut mengalahkan kalimat yang bertentangan di PRD atau mockup.

- **3 A.** Pembaca yang berhak, termasuk Finance dan Crew di outletnya, hanya bisa mencetak dokumen Final yang masih berlaku, status **Diterima**.
- **4 A.** Crew tidak boleh membatalkan Faktur Final dengan Void. Void hanya untuk Purchasing, Manager, dan Owner.
- **5 B.** Faktur Final pemasok luar cukup dicetak sesuai mockup, tanpa Kirim WhatsApp.
- **6 A.** Faktur dari PO menampilkan ringkasan Pengambilan Logistik untuk semua pembaca Faktur terkait, termasuk Crew dan Finance. Foto dan tindakan tetap mengikuti hak Pengantaran.
- **7 A.** Barang di luar PO atau melebihi sisa PO dicatat lewat Faktur tanpa PO untuk bagian tambahan.
- **8 A.** Nomor nota CK wajib saat menerima dengan nota, kecuali memakai jalur Tanpa Nota.
- **9 A.** Faktur CK tanpa harga tetap menambah stok saat Final. Nilainya menunggu cek harga, lalu modal dihitung ulang.
- **10 A.** Harga otomatis CK terkunci untuk semua peran sampai Cek Harga.
- **11 A.** Jika jumlah dan harga cocok dengan nota, Faktur otomatis ditandai Harga sudah dicek tanpa tindakan Purchasing.

### Konfirmasi Owner 28 Des 2026

1. Di HP, isian Barang Diterima memakai kartu per barang. Daftar dan detail baca saja tetap memakai tabel geser.
2. Status Final bernama **Diterima**. Cetak hanya selagi dokumen berstatus Diterima.
3. Perluas pembaca foto nota CK untuk Outlet, termasuk berkas pembaca di luar wilayah awal. Pertahankan perilaku CK dan uji regresinya. Tes menggunakan hasil baca sintetis tanpa layanan AI asli. Bila perlu biaya atau kunci baru, berhenti dan laporkan.
4. Kuantitas tanpa harga masuk stok fisik saat Final. Keluarkan kuantitas itu dari dasar rata-rata modal sampai harga ditetapkan, lalu hitung ulang.
5. Draf lama di outlet Tutup masih boleh difinalkan seperti Stok Opname. Outlet Tutup tidak dapat dipakai untuk dokumen baru.

## Lingkup

- Menu **Outlet → Pengadaan → Faktur Pembelian**, daftar, kartu PO belum difakturkan, formulir, detail baca saja, Cek Harga, dialog dan cetak A4 berkepala **Seblak Ngambek**.
- Ikuti pola CK untuk `Draf → Diterima → Void`. Draf boleh disimpan, diubah dan dihapus. Final mengunci dokumen. Void wajib beralasan dan menghitung ulang stok.
- Dari PO Outlet yang memenuhi syarat, Crew membuat atau melanjutkan Faktur melalui kartu **PO belum difakturkan**. Sisa dihitung per ID baris dalam satuan dasar. Penerimaan sebagian berstatus **Diproses**, lengkap berstatus **Diterima**. Draf dan Void tidak mengurangi sisa.
- Form berisi outlet, PO opsional, supplier, tanggal, nomor nota supplier, foto nota atau alasan Tanpa Nota, barang diterima, catatan dan total. Barang pemilih hanya bahan aktif yang berlaku di outlet.
- Pada HP, **Barang Diterima diisi memakai kartu per barang**. Setiap kartu memakai `InputAngka` untuk jumlah dan harga, dengan satuan serta subtotal yang mudah dibaca. Laptop memakai tabel bersama. Pemilih barang mencari nama atau SKU tanpa kolom SKU dan tanpa filter Jenis/Kategori.
- Harga CK berasal dari Harga Produk CK, dikonversi ke satuan pilihan dan dibaca saja. Supplier luar memakai harga bahan outlet bila tersedia. Cek Harga dapat memperbarui modal outlet dan menyimpan jejak pemeriksaan.
- Ikuti `BilahAksi`, dialog bersama, `useBatalUbah`, `TabelCK`/`DaftarInduk`, `BilahFilter`, pagination bersama, satu pesan per hasil aksi, dan tata letak 360/1280 px dari Hub Design System.

## Hak akses di server

| Peran | Hak Faktur Outlet |
|---|---|
| Owner | Daftar, detail, buat, ubah, Final, hapus Draf, Void, Cek Harga dan cetak Final untuk semua outlet. |
| Manager | Hak Owner untuk outlet yang berhak, termasuk Void dan Cek Harga. |
| Purchasing | Hak Manager, termasuk Void dan Cek Harga untuk semua outlet. |
| Crew | Daftar, detail, buat, ubah, Final dan hapus Draf hanya outlet sesi. Tidak boleh Void atau Cek Harga. |
| Finance | Daftar, detail, baca harga dan cetak Final yang masih berlaku untuk semua outlet. Semua aksi tulis, Void dan Cek Harga ditolak. |
| HRD, Logistik, Inventory CK, Freelance, sesi nonaktif dan tanpa login | Menu, tautan langsung, RPC dan data Faktur Outlet ditolak. Ringkasan Pengambilan hanya terbaca dari jalur yang memang diberi hak Pengantaran. |

Server memeriksa peran, outlet sesi, status dokumen, ID PO/baris, sisa kuantitas, supplier, bahan, satuan, revisi dan hak pada setiap RPC. RLS membatasi tabel privat. Klik ganda, revisi lama, penerimaan bersamaan, ID lintas outlet dan akses langsung tanpa hak tidak boleh membuat perubahan atau membocorkan data.

## Wilayah berkas

- `apps/web/app/outlet/faktur-pembelian/**` untuk layar dan alur Faktur Outlet.
- `apps/web/app/outlet/purchase-order/**` untuk kartu PO belum difakturkan dan tautan membuat atau melanjutkan Faktur.
- `apps/web/app/outlet/inventori-stok/**` bila tautan dokumen Faktur perlu dikenali.
- `apps/web/app/gaya/{workspaces.ts,workspaces.test.mjs,menu-ikon.ts}` untuk menu dan akses bila diperlukan.
- Migrasi P176-D, tipe RPC di `packages/db`, aturan murni di `packages/domain/src/outlet/`, tes SQL/e2e P176-D, DEV/QA dan tangkapan `docs/modul/outlet/qa-screenshot/p176-d/`.
- Perubahan komponen bersama atau berkas di luar daftar harus mengikuti pemakai yang ada dan dicatat untuk Orchestrator.

## Bacaan

- `git show origin/main:docs/brief/P176-C-opname-outlet.md` sebagai bentuk dan kedalaman.
- `git show origin/main:docs/brief/P176-B-po-outlet.md`, terutama sambungan P176-D, kontrak sisa PO dan hak akses.
- `docs/brief/draf-P176-pertanyaan-CG.md`, bagian Jawaban Owner, hanya keputusan Faktur 3 dan 4–11.
- `/Users/iebtek/Documents/claude-project/app.snara.id/docs/modul/outlet/PRD-O1-inventory.md` (lokal) §2.1–2.3, US-2/3, §2.5, §4 dan §7, serta `docs/modul/outlet/PRD.md`.
- Mockup `/Users/iebtek/Documents/claude-project/acuan-p146/kode-prototipe/outlet/_layar/faktur-pembelian/` pada `page.tsx`, `daftar.tsx`, `formulir.tsx`, `cek-harga.tsx`, `cetak.tsx`, `nota.tsx` dan `kartu.tsx`.
- Kode `origin/main` pada `apps/web/app/central-kitchen/purchase-order/`, `apps/web/app/central-kitchen/faktur-pembelian/`, `apps/web/app/outlet/purchase-order/` dan pola stok Outlet.

## Skenario lulus dan gagal

| Uji | Wajib gagal | Lulus bila |
|---|---|---|
| Hak akses | Crew membuka outlet lain, Finance memanggil aksi tulis, peran tanpa hak membuka RPC atau ID langsung. | Hak menu, URL, RPC, tabel dan cetak sama dengan matriks. |
| Draf dan Final | Outlet kosong, bahan/satuan tidak berlaku, duplikat, angka tidak sah, klik ganda atau revisi lama. | Draf tersimpan tanpa stok berubah. Final atomik, nomor stabil, stok bertambah sekali dan detail terkunci. |
| PO dan sisa | PO Draf dipilih, baris lintas outlet, sisa negatif atau penerimaan ganda bersamaan. | Hanya PO Menunggu/Diproses tersedia. Sisa per baris tepat, sebagian menjadi Diproses dan lengkap menjadi Diterima. Tambahan memakai Faktur tanpa PO. |
| Nota dan harga | Nomor nota CK kosong tanpa jalur Tanpa Nota, harga CK dapat diedit sebelum Cek Harga, atau harga belum tertaut diterima tanpa penanda. | Jalur nota tervalidasi. Harga CK terkunci. Faktur tanpa harga masuk stok dan menunggu Cek Harga. Kecocokan otomatis ditandai sudah dicek. |
| Void, stok dan pembayaran | Crew melakukan Void, Void membuat saldo minus, Draf/Void mengurangi stok atau Faktur membuat tagihan/Wallet. | Void hanya peran berhak dengan alasan dan hitung ulang. Draf/Void tidak mengurangi sisa. Stok, Wallet, pembayaran dan HPP mengikuti batas P176-D. |
| Cetak, Logistik dan HP | Cetak Draf/Void, Kirim WhatsApp, tabel bocor atau isian HP tidak terbaca. | Hanya Final aktif yang dapat dicetak. Ringkasan Pengambilan mengikuti hak. Tidak ada Kirim WhatsApp. Form HP memakai kartu per barang dan layar tidak meluber pada 360 px. |

## Cara uji Owner

1. Di Staging sebagai Crew outlet uji, buat Faktur dari CK dan supplier luar. Coba simpan tanpa outlet, isi nomor nota, pilih barang, isi jumlah pada kartu per barang, simpan Draf, buka ulang lalu Final. Cek stok, status, nomor, detail baca saja dan pesan tunggal.
2. Sebagai Crew, lanjutkan PO belum difakturkan dan terima sebagian. Sebagai Purchasing, cek status Diproses, Cek Harga, sisa PO dan penerimaan lengkap. Tambahkan barang di luar PO melalui Faktur tanpa PO.
3. Sebagai Owner, uji Void dengan alasan, akses Finance yang hanya baca/cetak, hak Crew yang tanpa Void, ringkasan Pengambilan, cetak Final pemasok luar tanpa WhatsApp, serta tampilan 360 dan 1280 px.
