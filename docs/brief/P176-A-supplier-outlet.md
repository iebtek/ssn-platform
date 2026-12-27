# P176-A · Supplier Outlet (cabang `codex/p176-a`)

**Tujuan.** Purchasing, Manager, Owner dan Finance bisa membuka **Outlet → Data Utama → Supplier** sesuai haknya. Pemasok luar menggunakan data yang sama dengan CK. Menu ini menyiapkan rujukan pemasok yang stabil untuk PO dan Faktur Outlet.

## Keputusan Owner (27 Des 2026)

`LOCK P176`. 1 A: Supplier "Central Kitchen" bawaan adalah identitas sistem, aktif dan hanya bisa dilihat. 2 A: termin, kategori Wallet, dan metode bayar pemasok luar diatur dari Outlet memakai data bersama CK sesuai hak akses yang berlaku.

## Lingkup

- Rute `/outlet/supplier/`, setelah Bahan Baku di Data Utama. Daftar global untuk semua outlet, tanpa pilihan outlet di navbar. Pakai `DaftarInduk`, pola form Supplier CK, `BilahAksi`, `DialogHapus` dan komponen bersama. Ekstrak bagian Supplier CK yang sungguh dipakai kedua rute jika diperlukan. Pertahankan kontrak dan perilaku rute CK.
- Daftar memuat Nama, Kota, Telepon, Termin, penanda Metode bayar, Status, Aksi sesuai mockup. Cari nama, filter Status dan “Metode bayar kosong”, keadaan memuat/kosong/galat, serta detail baca saja dan form bagi peran yang berhak. Status berikon di kanan sebelum Aksi. Di HP tabel bergeser dengan kolom pertama dan Aksi tetap terjangkau. Pagination bersama muncul ketika melewati ukuran halaman terkecil, dan tiap aksi memberi satu pesan.
- Form meniru validasi Supplier CK untuk data umum, status dan catatan. Hapus mengikuti aturan CK dengan dialog yang menyebut dokumen aktif yang menghalangi. Saat P176-B/D menambah dokumen Outlet, penahan hapus diperluas pada irisan pemilik dokumen itu. Uji UX A dengan dokumen CK Draf.
- Central Kitchen tetap tampil aktif dengan nama tetap dan tidak dapat dihapus. Ikuti "Keputusan Owner" di bawah. Cantumkan desain yang disetujui dan buktinya di Design Hub saat implementasi pertama.

## Aturan stok

Tambah, ubah, nonaktifkan, dan hapus Supplier tidak menulis saldo, baris kartu stok, nilai modal, atau dokumen pembelian. Transaksi yang sudah tersimpan tetap mengacu pada identitas historis. Supplier nonaktif atau yang sudah dihapus lunak tidak tersedia pada dokumen baru. Sambungan pemilih dokumen dibuat di B/D. Bukti A membandingkan data `outlet.stok_saldo`, `outlet.kartu_stok` dan stok CK sebelum/sesudah perubahan master.

## Aturan uang

Termin, kategori Wallet dan penanda metode bayar adalah data master. A tidak membuat pembayaran, tagihan, transaksi Wallet, jurnal, perubahan harga, atau catatan HPP. Sesuai keputusan 2, rincian dan penyuntingan metode bagi peran yang berhak memakai kemampuan CK yang sudah ada dengan pemeriksaan revisi. Finance hanya membaca daftar/detail umum di menu Outlet dan melihat penanda metode. Rincian metode dan riwayat yang dikelola di CK tidak disalin ke skema Outlet, fixture, tangkapan atau log. Faktur Outlet pada D berhenti setelah cek harga, sesuai PRD O1 US-2.

## Hak akses

| Peran aktif | Daftar dan detail umum | Tambah/ubah pemasok luar | Hapus pemasok luar |
|---|---|---|---|
| Owner, Manager | Ya | Ya | Ya, mengikuti penahan dokumen aktif |
| Purchasing | Ya | Ya | Ditolak |
| Finance | Ya | Ditolak | Ditolak |
| Crew, Inventory CK, Logistik, HRD, Freelance, sesi tidak aktif/tanpa login | Ditolak di Outlet | Ditolak | Ditolak |

Periksa menu, tautan langsung, tombol dan fungsi server. Fungsi Outlet tetap menolak peran yang tak berhak walaupun suatu akun, seperti Inventory CK, memiliki akses sah ke master yang sama lewat menu CK. Gunakan peran sesi dan catat pelaku dari identitas sesi. ID, status, dan peran kiriman klien tidak memberi izin. Saat sesi berganti, data akun sebelumnya tidak boleh muncul dari cache.

## Database 

1. **Satu master pemasok luar.** Sumber `ck.supplier` melalui `public.ck_supplier`. Pakai ID UUID CK yang sudah ada untuk baca/tulis, `ck_simpan_supplier`, `ck_hapus_supplier`, dan, jika diizinkan, `ck_rincian_metode_supplier`. Gunakan validasi dan kategori Wallet CK yang sudah aktif. Hapus lunak tetap menyimpan rujukan lama. Nama ganda, metode sejenis ganda baru, metode dengan revisi usang, dan kategori tak sah mengikuti penolakan CK. Kode CK yang menguji supplier pada PO/Faktur tetap berlaku.
2. **Gerbang Outlet.** Satu migrasi A bila membuat fungsi publik khusus Supplier Outlet untuk menjalankan pemeriksaan peran yang lebih sempit sebelum baca/ubah/hapus. Fungsi dengan hak pemilik mengunci `search_path`, memberi izin panggil hanya untuk `authenticated` dan memverifikasi peran pada setiap aksi. Kembalikan data umum yang diperlukan daftar/detail. Rincian metode hanya untuk Owner/Manager/Purchasing sesuai keputusan 2. Panggil prosedur CK yang sama agar validasi, transaksi dan penguncian tetap satu jalur. Jangan memperluas hak prosedur CK atau memberi akses langsung ke tabel privat. Penyimpanan gagal tidak boleh mengubah sebagian data.
3. **Identitas pemasok CK.** Pakai identitas internal yang disediakan server khusus Outlet dengan nama/aktif tetap. Tidak ada baris pemasok palsu di master CK. A menampilkan baris sistem sebagai baca saja. B/D kemudian menyimpan jenis sumber `CK` atau `supplier_luar`, dengan UUID pemasok bersama wajib hanya untuk pemasok luar. Server menolak sumber yang tidak sah, UUID yang tidak cocok, atau upaya mengubah/menghapus identitas sistem. Pemetaan memakai jenis sumber, tidak mencari nama bebas. Proses lama untuk pemasok CK tidak berubah.
4. **Penahan hapus dan data lama.** A memakai pemeriksaan Draf CK yang ada. B/D menambahkan pemeriksaan Draf Outlet di jalur hapus bersama sehingga penghapusan dari CK dan Outlet memberi hasil sama. Pemeriksaan dan simpan dokumen harus terserialisasi untuk pemasok yang sama, agar pemasok tidak terhapus ketika Draf sedang dibuat. Data lama tetap dapat dibaca. Tidak ada pengisian ulang massal atau data bisnis yang ditanam lewat migrasi.

## Wilayah berkas usulan

- `apps/web/app/outlet/supplier/**` dan `apps/web/app/central-kitchen/supplier/{page,metode}.tsx` beserta komponen khusus Supplier di folder yang sama bila perlu dipakai ulang. `apps/web/app/gaya/workspaces.ts` dan `apps/web/app/gaya/workspaces.test.mjs` untuk satu entri dan cakupan peran. Ikon Supplier dan pengecualian navbar sudah ada.
- Satu `supabase/migrations/<nomor-yang-dialokasikan>_p176a_supplier_outlet.sql` bila perlu gerbang khusus, `supabase/tests/p176a_supplier_outlet.test.sql`, serta `packages/db/src/database.types.generated.ts` bila kontrak RPC dihasilkan di situ. Pemanggilan database melalui klien `@ssn/db` yang sudah ada. Kepemilikan kode Supplier CK dan jenis database dikonfirmasi sebelum implementasi.
- `tests/p176a-*.spec.ts`, `docs/modul/outlet/{DEV-P176-A,QA-P176-A}.md`, `docs/modul/outlet/qa-screenshot/p176-a/`, dan `docs/panduan/design-system/index.html`. Pemakai PO, Faktur, Logistik, pembaca stok dan paket UI lintas modul hanya dibaca pada A. Jika perlu perubahan di luar wilayah, minta keputusan Orchestrator.

## Bacaan

PRD Outlet masih salinan lokal: `/Users/iebtek/Documents/claude-project/app.snara.id/docs/modul/outlet/` (baca saja).

- `docs/modul/outlet/PRD.md` §2.2, §2.3.1 dan §4. `PRD-O1-inventory.md` §2.1–2.3, US-2/US-3, §4 dan §7. `KARTU-OUTLET-O1.md` untuk batas izin desain awal.
- `git show origin/main:docs/brief/P146-outlet-tahap-1b.md` untuk kontrak Outlet. Di `apps/web/app/`, baca `central-kitchen/supplier/{page,metode}.tsx`, `central-kitchen/_bersama/master-ck.ts`, `central-kitchen/_bersama/induk.tsx`, `gaya/workspaces.ts`, dan `_kerangka/workspace-shell.tsx`.
- `supabase/migrations/20261126000600_ck_rekap.sql`, `20261207000600_fin_akses_dan_baca.sql`, `20261211000100_fin_wallet_kategori_outlet.sql` dan `20261221010605_ck_supplier_metode_satu_jenis.sql`. Tes CK `supabase/tests/{p14c2_supplier,p120_supplier_metode_unik}.test.sql`.
- `docs/orchestrator/{brief,desain}.md`, `docs/panduan/design-system/{index,tabel,filter-pagination,tombol-aksi}.html`. Sumber mockup persisnya di bagian Mockup.

## Skenario gagal/lulus dan bukti

| Uji | Gagal sebelum atau kondisi yang wajib ditolak | Hasil lulus |
|---|---|---|
| Navigasi dan data sama | Rute Outlet belum tersedia. | Role yang berhak membuka menu, mencari dan melihat supplier yang sama dari CK dan Outlet. Ubah supplier sintetis dari Outlet, buka ulang di CK, lalu lakukan sebaliknya. Satu ID dan satu data. |
| Finance dan peran terlarang | Finance mencoba menulis. Crew/Inventory CK/Logistik/HRD/Freelance atau sesi nonaktif membuka rute dan memanggil gerbang Outlet. | Finance hanya baca. Peran terlarang tidak menerima data Supplier dari jalur Outlet. Inventory CK tetap punya hak CK lama. Pergantian sesi tidak memakai data akun sebelumnya. |
| Penghapusan | Purchasing mencoba hapus. Manager mencoba hapus supplier pada PO/Faktur CK Draf. Ada upaya hapus atau ubah identitas CK sistem. | Server menolak. Untuk dokumen Draf, dialog menyebut rujukan. Owner/Manager dapat menghapus lunak supplier contoh yang bebas pemakaian aktif, tanpa merusak referensi dokumen lama. |
| Validasi dan data uang | Nama ganda, input wajib kosong, kategori tak sah, atau revisi metode usang pada form metode. | Satu pesan jelas dan data tetap utuh. Tidak ada transaksi pembayaran atau perubahan pada tabel saldo/kartu stok dan Wallet. |
| Tampilan | Tabel/kaki kartu terpotong, status pindah posisi atau data bisa diganti dari mode Finance. | Komponen bersama dan urutan benar. Cek kosong/memuat/galat/terisi, ambang pagination/ambang+1, baris panjang, halaman terakhir dan dialog. Bukti 360/1280, terang/gelap. |

Jalankan pgTAP untuk izin, master bersama dan penghapusan, tes regresi Supplier/Finance CK yang relevan, serta `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build` dan `pnpm test:e2e:cepat` untuk tes P176-A di jalur agent. Catat hasil dan perbedaan visual terhadap mockup di QA. Gunakan data sintetis.

## Cara uji Owner

1. Di Staging, buka **Outlet → Data Utama → Supplier** di laptop dan HP. Cari satu pemasok uji dan pakai filter “Metode bayar kosong”. Pindah dari Inventori Stok dengan outlet terpilih dan cek Supplier tetap menampilkan daftar yang sama.
2. Sebagai Purchasing, buat atau ubah pemasok uji. Cek perubahan dari menu Supplier CK. Buka Central Kitchen bawaan dan cek nama/status tetap serta aksi mengikuti keputusan 1. Sebagai Owner/Manager, coba hapus pemasok uji yang masih ada pada PO Draf dan baca alasan penolakannya.
3. Buka sebagai Finance dan Crew dengan akun uji. Finance bisa membaca tanpa aksi ubah/hapus. Crew tidak dapat membuka Supplier, termasuk dari tautan langsung.

## Mockup

- Data contoh. Central Kitchen pada mockup masih punya tombol ubah dan hapus; di aplikasi hanya bisa dilihat (keputusan 1).

![Supplier 1280](../modul/outlet/referensi-p176/supplier-1280.png)

![Supplier 360](../modul/outlet/referensi-p176/supplier-360.png)

## Tidak termasuk

PO, Faktur, Opname, Terbuang, Kirim/Terima Mutasi dan Monitoring Inventory pada A. Pembayaran dan tagihan HPP Outlet, Wallet baru, O6/POS, impor Majoo, data bisnis asli, perubahan hak menu CK, serta rilis Prod berada di luar irisan.
