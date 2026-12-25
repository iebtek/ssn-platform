# DEV · P139 Pengantaran barang dan Checkpoint ringkas

Cabang: `codex/p139` (di atas `ce5e8175`, P136). Target rilis: Staging saja (`https://codex-p139-stag.sngroup.workers.dev`), tanpa Production. Mutasi antar outlet belum termasuk.

## Keputusan Owner (24 Des 2026)
- **1A (Purchasing lintas pembuat):** di menu Pengantaran barang, semua akun Purchasing boleh melihat daftar, foto bukti, dan mencatat (`Sudah diambil`, `Tidak bisa diambil`, `Sudah diserahkan`) serta mengonfirmasi tugas lintas pembuat. Rincian PO/Faktur (`hrd.boleh_baca_bukti_ambil`, `hrd_pengambilan_po`, `hrd_pengambilan_faktur`) dan `hrd_jadwalkan_ulang_ambil` tetap terbatas pada `dibuat_oleh = auth.uid()` (plus Owner).
- **2B (Larangan konfirmasi laporan sendiri):** hanya akun pelapor sendiri (`dilaporkan_oleh = auth.uid()`) yang dilarang mengonfirmasi laporan `Tidak bisa diambil`. Akun Purchasing lain, Manager, dan Owner boleh mengonfirmasi.
- **3A (Tanda Tanpa bukti serah):** koreksi status ke `Diserahkan` tanpa `foto_serah` menyetel `tanpa_bukti_serah = true` dan menampilkan tandanya.
- **4A (GPS semua tugas):** semua tugas termasuk Faktur lama boleh mengirim `alasan_lokasi` saat GPS tidak terbaca dan ditandai `Perlu dicek`.
- **Override kolom Pengantaran (Owner 24 Des, 194 & 197 B):** di laptop dan HP wajib `Dokumen`, `Jenis`, `Ambil di`, `Ambil kapan`, `Antar ke`, `Status`, `Aksi` (tanpa kolom `Barang`; `Status` di paling kanan sebelum `Aksi`). Kolom `Dokumen` memakai teks biasa (`TeksSel`), rincian dibuka lewat ikon `Eye` di kolom `Aksi`.

## Keputusan Owner (25 Des 2026, Koreksi 1)
- **Warna status di popup filter:** status Pengantaran barang didaftarkan di `apps/web/app/central-kitchen/_bersama/status.tsx` agar warna di popup filter `Status` sama persis dengan tabel (`Tertunda`/`Perlu atur ulang`/`Menunggu konfirmasi` kuning, `Terlewat`/`Tidak terambil` merah, `Dalam perjalanan` biru, `Diserahkan`/`Terambil` hijau, `Tanpa bukti serah`/`Perlu dicek` ungu).
- **Filter & menu baris Pengantaran barang:** menambah filter `Jenis` dan `Ambil di` (tab `Catat` menampilkan `Jenis`, `Ambil di`, `Tujuan`, `Status`); menyembunyikan aksi `Sudah diambil`, `Tidak bisa diambil`, dan `Sudah diserahkan` dari menu baris karena dicatat dari popup rincian (`PopupRincian`).
- `Titipan` dan jenis `CK` belum di-Lock sehingga tidak dikerjakan.

## Ringkasan commit
- `ead4cac9` — `docs(hrd)`: mencatat keputusan Owner `1A/2B/3A/4A` di `docs/modul/hrd/PRD-LOGISTIK-PENGANTARAN.md` dan `docs/brief/P139-pengantaran-barang.md`.
- `084a2d5c` — `feat(db)`: migrasi `supabase/migrations/20261225000100_p139_pengantaran_barang.sql` (awal `20261224013500`, diganti setelah merge `main`; alur dua bukti, status `Dalam perjalanan` dan `Diserahkan`, tanda `tanpa_bukti_serah`, riwayat `Koreksi`, retensi foto 60 hari untuk `foto_serah`, trigger umur foto 72 jam + pengecualian foto `log_checkpoint`, RPC `hrd_serah_ambil`, parameter opsional `dokumen` pada `hrd_catat_checkpoint` dengan penolakan parsial, perluasan `hrd_detail_checkpoint`).
- `0f91a042` — `feat(domain)`: memperluas status logistik di `packages/domain/src/logistik.ts`, menambah kasus uji di `packages/domain/test/logistik-cases.mjs`, dan memperbarui tipe RPC di `packages/db/src/database.types.generated.ts`.
- `6b579c1f` — `feat(db)`: menyertakan field `barang` pada `dokumen_jalan` di `hrd_checkpoint_hari`.
- `6abb4c0a` — `feat(nav)`: menambah menu `Pengantaran barang` (`PackageCheck`) di `Head Office › Logistik` untuk Owner, Manager, Purchasing, dan Logistik; memisahkan redirect `/head-office/ambil-barang/` ke `/head-office/pengantaran-barang/` dari `/head-office/checkpoint-logistik/` via `apps/web/app/head-office/checkpoint/alihkan.tsx`.
- `6ef045fd` — `feat(hrd)`: meringkas Checkpoint menjadi kartu `Rute hari ini` + popup `Catat tiba` / `Catat di luar jadwal` dengan daftar `dokumen_jalan`, centang serah, alasan wajib bila tidak dicentang, `useBatalUbah`, serta dukungan antrean offline opsional `dokumen` (`apps/web/app/head-office/checkpoint/{antrean.ts,detail.tsx,layar.tsx,popup.tsx}`). Tab `Pantau` hanya tampil untuk Owner dan Manager.
- `909d4634` — `feat(hrd)`: membuat halaman `apps/web/app/head-office/pengantaran-barang/{page.tsx,layar.tsx,popup.tsx,tipe.ts}` dan menghapus `apps/web/app/head-office/ambil-barang/layar.tsx`.
- `3442441d` — `feat(ck)`: menyesuaikan `apps/web/app/central-kitchen/faktur-pembelian/pengambilan.tsx` (tautan ke `/head-office/pengantaran-barang/?id=`, status `Dalam perjalanan`/`Diserahkan`/`Tanpa bukti serah`, aturan `2B`, `peran_penolak` mencakup Manager).
- `b740d8ed` — `docs(design-system)`: memperbarui `docs/panduan/design-system/index.html` dan `docs/panduan/design-system/status.html`.
- `1cf49f2e` — `fix(hrd)`: perbaikan galat `typecheck` dan `eslint` di `checkpoint/{detail.tsx,layar.tsx}` dan `pengantaran-barang/layar.tsx`.
- `40b5bd31` — `test(db)`: menambah `supabase/tests/p139_pengantaran_barang.test.sql` dan menyesuaikan 6 berkas `pgTAP` lama.
- `a967cd1c` — `test(e2e)`: menyesuaikan 15 berkas E2E lama yang terdampak pemisahan halaman dan perubahan status.
- `45c41d70` — `docs(hrd)`: menambah `DEV-P139.md` dan `QA-P139.md` tahap awal.

**Koreksi 1 (setelah CI `51645722920` merah & tinjauan kedua):**
- `65fc370c` — `fix(db)`: memberi label blok dan mengkualifikasi variabel di `hrd_serah_ambil` (`<<serah>>`) dan `hrd_catat_checkpoint` (`<<catat>>`) untuk menghilangkan ambiguitas `foto`/`lintang`/`bujur`/`alasan_lokasi`; mengosongkan `koreksi`/`dikoreksi_oleh`/`dikoreksi_pada`/`alasan_koreksi` saat serah lewat Checkpoint; mengecualikan aksi `Koreksi` di `hrd.percobaan_ambil`; memakai `catat.waktu` pada `diserahkan_pada` saat offline; membatasi `hrd_percobaan_ambil` untuk Purchasing ke `d.dibuat_oleh = auth.uid()`; menyaring `coalesce(a.koreksi,a.status)='Dalam perjalanan'` sebelum menghitung `hrd.status_ambil` di `dokumen_jalan`.
- `a3979163` — `test(db)`: menyesuaikan `supabase/tests/p38_ambil_barang.test.sql` sesuai keputusan `4A` (tanpa GPS wajib alasan lokasi) dan menambah uji Koreksi 1 di `supabase/tests/p139_pengantaran_barang.test.sql` (reset koreksi, percobaan palsu, waktu offline, akses `hrd_percobaan_ambil`).
- `64a134e2` — `feat(ui)`: mendaftarkan warna status Pengantaran barang di `apps/web/app/central-kitchen/_bersama/status.tsx` dan menyelaraskan `popup.tsx`.
- `be05abe2` — `feat(hrd)`: menambah filter `Jenis` dan `Ambil di` serta menyembunyikan aksi catat (`ambil`/`gagal`/`serah`) dari menu baris `Pengantaran barang`.
- `29cb6211` — `fix(hrd)`: menyinkronkan query `?tab=pantau` di `apps/web/app/head-office/pengantaran-barang/layar.tsx`.
- `7f5342d9` — `fix(hrd)`: memasang wadah popup untuk dropdown di `apps/web/app/head-office/checkpoint/popup.tsx`.
- `33469c88` — `fix(hrd)`: menampilkan galat kirim dan mengecek `antreanSibuk` di `PopupTiba`.
- `7bd717d4` — `fix(db)`: memulihkan entri penutup 72 jam di `Riwayat` (`hrd.isian_ambil` / `popup.tsx` / `tipe.ts`) dan merapikan kualifikasi serah.
- `bd2dc34a` — `test(e2e)`: menyesuaikan 13 berkas E2E terdampak Koreksi 1, dropdown dalam popup, menu samping, dan keputusan 25 Des.
- `70605b3e` — `test(e2e)`: menambah `tests/p139-pengantaran-barang.spec.ts` (centang dokumen di `Catat tiba` + alasan wajib, penolakan parsial, serah manual + filter `Jenis`/`Ambil di` + warna popup filter + tanpa aksi catat di menu baris, konfirmasi `Tidak bisa diambil` aturan `2B`, offline + antrean IDB + kirim ulang saat online; payload RPC di-unwrap dari `{ data }`).

**Merge `origin/main` & rename migrasi:**
- `af92ea71` — `Merge remote-tracking branch 'origin/main' into codex/p139` (membawa P138, P140 kolom `Status` paling kanan sebelum `Aksi`, P143, P145).
- `85796798` — `chore(db)`: mengganti nama migrasi dari `20261224013500_p139_pengantaran_barang.sql` menjadi `20261225000100_p139_pengantaran_barang.sql` agar lebih baru dari `20261225000000_p143_ck_beranda_tahap.sql`.

**Koreksi 2 (setelah CI `51688920083` merah & tinjauan kedua):**
- `72f97819` — `fix(db)`: mengkualifikasi `serah.catatan` dan `serah.peran` di `hrd_serah_ambil` agar tidak ambigu dengan nama kolom `keterangan_serah=catatan`.
- `40e41b12` — `fix(db)`: menyimpan `versi_alur=versi_efektif` pada `UPDATE` di `hrd_koreksi_ambil` agar baris lama yang dikoreksi tidak jatuh ke versi 1.
- `05ef7059` — `fix(db)`: menghitung ulang `dokumen_ditolak` pada jalur kirim ulang `hrd_catat_checkpoint` untuk dokumen yang dicentang di `data->'dokumen'` tetapi tidak tertaut ke checkpoint ini.
- `ea8161aa` — `fix(db)`: melindungi status `Dalam perjalanan` dan `Diserahkan` dari perubahan menjadi `Dikecualikan` (`hrd.status_ambil_dengan_rute`, `hrd.status_ambil`) dan `Perlu atur ulang` (`ck_simpan_faktur`) di migrasi P139 tanpa mengubah migrasi lama.
- `76574de5` — `test(db)`: memperbaiki seed bahan dan menambah uji Koreksi 2 di `supabase/tests/p139_pengantaran_barang.test.sql` (seluruh `1..47` PASS; catatan: uji butir 5 no. 45–47 menjalankan guard berurutan dalam satu transaksi, bukan dua koneksi DB paralel sungguhan).
- `43a4fbfc` — `test(e2e)`: memperketat locator status dan alert di `tests/p139-pengantaran-barang.spec.ts`.
- `27484c8e` — `test(e2e)`: menyesuaikan sel `Alamat lain · ...` di `tests/p38-pengambilan-faktur.spec.ts`.
- `167d7a45` — `test(e2e)`: membaca nama tombol outlet dari `aria-label` di `tests/p38-checkpoint.spec.ts`.
- `9f4010cd` — `test(e2e)`: mengganti cek heading lama di `tests/p91-tujuan-checkpoint.spec.ts` dengan pemeriksaan setara.
- `c76bfd70` & `0b2329bb` — `fix(hrd)`: menonaktifkan tombol kirim saja di `PopupTiba` saat `antreanSinkron` berjalan (isian tetap utuh).
- `6a7d6105` — `test(e2e)`: memverifikasi tombol `Catat tiba` nonaktif selama antrean dikirim dan isian tidak hilang di `tests/p91-checkpoint-aman.spec.ts`.
- `06c22062` — `test(e2e)`: menjaga baris `Tertunda` di halaman 1 pada fixture pagination `25`/`26`/`117` (sebelumnya tanggal genap `"2026-12-29"` mendorong baris `PO-UJI-000001` turun) dan memeriksa `Riwayat` `1` item (`Tutup percobaan`) sementara laporan aktif (`Barang belum siap`) dicek di region `Laporan Tidak bisa diambil` di `tests/p98-jadwal-po.spec.ts`.
- `f8ccde8e` — `fix(hrd)`: menghapus `<button>` pada kolom `Dokumen` di Pengantaran barang.
- `5873a2d6` — `test(e2e)`: menyesuaikan teks offline popup `Catat tiba` di `tests/p38-checkpoint.spec.ts`.
- `c37142e6` — `test(e2e)`: mengonfirmasi dialog `Buang perubahan?` saat menutup popup berisi isian di `tests/p38-pengambilan-faktur.spec.ts`.
- `306e7ae1` — `fix(ui)`: menambah penjaga `onCloseAutoFocus` di komponen bersama `apps/web/app/central-kitchen/_bersama/aksi-baris.tsx` (menghitung `[role="dialog"], [role="alertdialog"]` saat menu dibuka agar Radix `DropdownMenu` tidak menarik fokus kembali ke tombol `Aksi` setelah popup baru terbuka).
- `a4ddd611` — `test(e2e)`: menyesuaikan `tests/p38-pengambilan-faktur.spec.ts` (`Alt+Tab` khusus WebKit macOS agar `<button>` ikut urutan fokus, `areaBarang = .locator("../..")` menunjuk wadah gulir `PopupLogistik`, fokus awal dialog rincian `"Tutup"`, dan menunggu `/Ganti foto/` sebelum kirim agar kompresi foto asinkron selesai).

**Tambahan keputusan Owner 25 Des (`1 A` — PO tetap tersedia di tab `Catat`):**
- Masalah: tab `Catat` di Pengantaran barang sebelumnya menyaring status lewat daftar `statusTerbuka` yang tidak memuat `Tidak terambil`, `Dikecualikan`, dan `Dibatalkan`, sehingga bertentangan dengan keputusan Owner di `docs/modul/hrd/DEV-P98.md`.
- `apps/web/app/head-office/pengantaran-barang/tipe.ts`: menambahkan `"Tidak terambil"`, `"Dikecualikan"`, dan `"Dibatalkan"` ke `statusTerbuka`, serta helper `tampilDiCatat(tugas, hariIni)`.
- `apps/web/app/head-office/pengantaran-barang/layar.tsx`: memakai `tampilDiCatat(t, hariIni)` untuk `tugasTerbuka`. `opsiStatus` di `Catat` ikut memuat ketiga status tersebut lewat `statusTerbuka`. Hitungan kartu `"Perlu diambil hari ini"` (`perluAmbil` dan `dibawa`) tidak diubah.
- Perbandingan dengan layar lama (`origin/main:apps/web/app/head-office/ambil-barang/layar.tsx:243-245`):
  - PO (`tugas.po_id`): layar lama mengecualikan `"Terambil"` dan mensyaratkan `status !== "Dibatalkan" || boleh_lapor`; P139 ikut mengecualikan `"Diserahkan"` (tetap hanya di `Pantau`). PO aktif berstatus `Tidak terambil`, `Dikecualikan`, dan `Dibatalkan` (dengan `boleh_lapor`) kembali tampil di `Catat`, sedangkan PO Void tetap di `Pantau`.
  - Faktur lama (`!tugas.po_id`): layar lama menampilkan `tanggal === hariIni` atau lewat tanggal tanpa `hasil` selama `boleh_lapor`; P139 menambahkan `status === "Dalam perjalanan"` agar barang yang sedang dibawa tetap di `Catat`.
  - Filter: layar lama menyembunyikan toolbar di `Catat` (`toolbar={catat ? null : ...}`, baris `279`); P139 tetap menampilkan filter `Jenis`, `Ambil di`, `Tujuan`, dan `Status` (kini mencakup ketiga status tambahan).
  - Mutasi belum termasuk P139 dan opsi Koreksi `"Diserahkan"` tanpa foto ambil tidak diubah. SQL `supabase/migrations/20261225000100_p139_pengantaran_barang.sql` tidak diubah.
- `tests/p98-jadwal-po.spec.ts`: mengembalikan tes `"Catat memuat semua status PO yang belum diambil tanpa filter tanggal"` ke 8 baris (`PO-UJI-0..7`) dengan cek `"Sudah diambil"` di dialog `"Rincian · PO-UJI-<i>"` (tidak di menu baris), `"Tidak bisa diambil"` tidak tampil pada `PO-UJI-5`, `PO-UJI-8` dan `PO-UJI-9` tidak tampil di `Catat`, opsi `"Filter Status"` memuat `"Tidak terambil"`, `"Dikecualikan"`, dan `"Dibatalkan"`, serta cek `Pantau` untuk `PO-UJI-5` tetap dipertahankan.
- Catatan DB lokal jalur 1: sebelum reset, DB lokal masih membawa migrasi cabang lain (`20261225000200`) tanpa `hrd.riwayat_ambil_json(uuid)` sehingga uji Riwayat sempat gagal. Setelah `SSN_JALUR=1 pnpm jalur reset-jalur`, migrasi cabang ini terpasang bersih sampai `20261225000100_p139_pengantaran_barang.sql` (langkah akhir `supabase/seed-p3a.sql` keluar kode 3 pada `ck.periksa_purchasing()`, tidak memengaruhi tes yang dijalankan).

## Layar contoh yang ditiru
- `apps/web/app/head-office/checkpoint/layar.tsx` dan `popup.tsx`: mengikuti `docs/modul/hrd/referensi-pengantaran/kode-mockup/{bersama,checkpoint}.tsx.txt` dan `apps/web/app/central-kitchen/_bersama/dialog-konfirmasi.tsx` (`useBatalUbah`, abaikan event tutup dari `[role=alertdialog]`).
- `apps/web/app/head-office/pengantaran-barang/layar.tsx` dan `popup.tsx`: mengikuti `docs/modul/hrd/referensi-pengantaran/kode-mockup/{pengantaran,popup-tugas}.tsx.txt` (termasuk `jumlahMaks={3}` pada `AksiBaris` dari `pengantaran.tsx.txt:128`) dan komponen bersama `DaftarInduk`/`TabelCK` apa adanya tanpa prop pengubah tata letak.
- Penyimpangan yang disengaja dari kode mockup: urutan kolom mengikuti override Owner 24 Des (`Status` di indeks `5` sebelum `Aksi`, tanpa kolom `Barang`), kolom `Dokumen` memakai teks biasa (`TeksSel bukaSaatDiketuk`) bukan `<button>`, dan aturan `2B` hanya melarang pelapor sendiri mengonfirmasi (bukan seluruh Purchasing).
- Baris mutasi (`MU`, `"Asal di luar rute"`, `"Diterima, tanpa Logistik"`) tidak dibuat.

## Catatan keamanan foto (`hrd_boleh_baca_foto_logistik`)
- Di `supabase/migrations/20261225000100_p139_pengantaran_barang.sql:149-162`, `public.hrd_boleh_baca_foto_logistik(data text)` mengizinkan 4 peran (`owner`, `manager`, `purchasing`, `logistik`) membaca `foto` dan `foto_serah` tugas `hrd.ambil_barang` (termasuk di `hrd.ambil_barang_riwayat.laporan_lama`) untuk memenuhi keputusan `1A`.
- Implikasi: foto `hrd.log_checkpoint` yang ikut tertaut sebagai `foto_serah` pada sebuah dokumen otomatis ikut terbaca oleh keempat peran tersebut, meskipun foto Checkpoint yang tidak tertaut tetap terbatas untuk Owner, Manager, dan pelakunya sendiri.
- Pengaruh `diserahkan_pada = catat.waktu` pada retensi foto 60 hari (`public.hrd_foto_logistik_kedaluwarsa()` baris `92-98`): `diserahkan_pada` mencatat waktu kejadian offline (maks. 72 jam lebih awal dari `jam_server`). Foto serah yang tertaut ke `hrd.log_checkpoint` tetap terlindungi syarat `c.jam_server > statement_timestamp() - interval '60 days'` sehingga tidak terhapus sebelum waktunya; untuk objek foto yang hanya dirujuk `ambil_barang.foto_serah`, batas 60 hari mengikuti waktu catat tiba sebenarnya.

## Alasan perubahan tes lama
**`pgTAP` (commit `40b5bd31`):**
- `supabase/tests/p38_ambil_barang.test.sql`: pesan galat tanpa foto menjadi `'Tambahkan foto bukti.'`; hasil lapor sukses menjadi `'Dalam perjalanan'`; koreksi baris baru menjadi `'Diserahkan'`; Faktur lama kini boleh mengirim `alasan_lokasi` (keputusan `4A`).
- `supabase/tests/p38_pengambilan_faktur.test.sql`: uji tolak konfirmasi dipindah dari Purchasing lain ke Inventory karena Purchasing lain kini boleh mengonfirmasi (keputusan `1A`/`2B`).
- `supabase/tests/p91_bukti_pengambilan.test.sql`: `hrd_boleh_baca_foto_logistik` menjadi `true` untuk semua Purchasing (keputusan `1A`), sementara rincian PO/Faktur tetap terbatas ke pembuat.
- `supabase/tests/p91_riwayat_pengambilan.test.sql`: Purchasing lain lolos cek akses `hrd_konfirmasi_ambil` (diverifikasi dengan input keputusan invalid `'Batal'` → `'Pilih Terima atau Tolak.'`); `hrd_jadwalkan_ulang_ambil` tetap ditolak.
- `supabase/tests/p98_jadwal_po.test.sql`: koreksi baris baru menjadi `'Diserahkan'`; Purchasing lain boleh membuka foto lewat `hrd_boleh_baca_foto_logistik` (keputusan `1A`); `percobaan(otomatis)` tetap `null::jsonb`.
- `supabase/tests/p98_po_tetap_tersedia.test.sql`: hasil lapor sukses menjadi `'Dalam perjalanan'` (bukan `'Terambil'`).

**Playwright E2E (commit `a967cd1c`):**
- `tests/bug-81-dropdown-dalam-popup.spec.ts`, `tests/p88-pagination.spec.ts`, `tests/p91-pagination.spec.ts`: daftar tugas pindah dari `/head-office/checkpoint/` ke `/head-office/pengantaran-barang/`; judul tabel menjadi `"Tugas pengantaran terbuka"` / `"Riwayat pengantaran"`; mock `hrd_daftar_ambil` diberi `akun_id`, `konfirmasi`, `riwayat: []`.
- `tests/p123-segmen-terpilih.spec.ts`, `tests/p91-panel-pengambilan.spec.ts`: tautan `Lihat tugas` dan redirect `/head-office/ambil-barang/` serta `/head-office/checkpoint/?ambil=` kini menuju `/head-office/pengantaran-barang/?id=...`; kotak cari menjadi `"Cari dokumen atau asal"`; aksi dibuka lewat menu `Aksi <nomor>`.
- `tests/p35-menu.spec.ts`: menambah entri menu `Pengantaran barang` untuk 4 peran, memisahkan redirect `checkpoint-logistik` dan `ambil-barang`, serta membatasi tab `Pantau` di Checkpoint hanya untuk Owner dan Manager.
- `tests/p38-pengambilan-faktur.spec.ts`, `tests/p91-alur4.spec.ts`, `tests/p91-rute-koreksi.spec.ts`, `tests/p98-pagination-bukti.spec.ts`, `tests/p99-tabel-kosong.spec.ts`: menyesuaikan rute `/head-office/pengantaran-barang/`, label tabel/popup baru, status `Dalam perjalanan`/`Diserahkan`, dan aturan `AksiBaris` (`jumlahMaks={3}`).
- `tests/p98-jadwal-po.spec.ts`: pindah ke `/head-office/pengantaran-barang/`; kolom `Status` di indeks `5` (override 194/197 B); kolom 1 di 360 dicek tanpa `<button>`; `hrd_lapor_ambil` mengembalikan `Dalam perjalanan`; mock diberi `jenis: "PO"` dan `riwayat: []`; dialog `"Rincian · <nomor>"` menyesuaikan format region `"Riwayat"` (`"Konfirmasi · Tolak"`, peran, `"Tutup percobaan"`).
- `tests/p42-checkpoint.spec.ts`, `tests/p91-checkpoint-aman.spec.ts`: Checkpoint kini membuka popup `"Catat tiba"` dari daftar `"Rute hari ini"`; pesan lokasi inline di dalam popup memakai label `"Alasan lokasi (wajib)"`; asersi isian B tetap terisi dan `includeHidden` dihapus karena popup tertutup saat simpan ke antrean dan form dilepas ketika mode `tertahan`.
- `tests/p91-checkpoint-luar.spec.ts`: tes campuran memakai `storagePeran("owner")` agar tab `Pantau` tampil; tes lebar kartu mengecek kartu tetap selebar area saat popup `"Catat di luar jadwal"` terbuka dan ditutup dengan `"Batal"`.
- `tests/p13c-produksi-hari-ini.spec.ts`: tidak diubah karena tidak merujuk Checkpoint/Ambil barang.

**Playwright E2E Koreksi 1 (commit `bd2dc34a`):**
- `tests/bug-81-dropdown-dalam-popup.spec.ts`, `tests/p91-pagination.spec.ts`, `tests/p99-tabel-kosong.spec.ts`, `tests/p98-pagination-bukti.spec.ts`: menambah `jenis: "Supplier"` di fixture mock `hrd_daftar_ambil`; `p98-pagination-bukti` menyelaraskan urutan `baris.last()` dengan `peringkat` + tanggal menurun.
- `tests/p123-segmen-terpilih.spec.ts`, `tests/p38-pengambilan-faktur.spec.ts`, `tests/p98-jadwal-po.spec.ts`: membuka aksi `Sudah diambil`/`Tidak bisa diambil` lewat `Aksi <nomor>` → `Lihat rincian` → footer dialog `Rincian · <nomor>` (keputusan 25 Des); `p38-pengambilan-faktur` memperbarui href `"Lihat tugas"` ke `/head-office/pengantaran-barang/?id=...`; `p98-jadwal-po` menyelaraskan `jenis: "Supplier"`, urutan tabel, menu baris `["Jadwalkan ulang", "Lihat rincian"]`, geser horizontal sebelum ukur jarak `Status` ke `Aksi` di 360 px, dan 5 baris terbuka di tab `Catat`.
- `tests/p137-menu-samping.spec.ts`: menambah `"Pengantaran barang"` untuk grup `logistik`, `purchasing`, dan peran `logistik`.
- `tests/p38-checkpoint.spec.ts`, `tests/p91-tujuan-checkpoint.spec.ts`, `tests/p91-checkpoint-aman.spec.ts`, `tests/p91-checkpoint-luar.spec.ts`: mengarahkan interaksi ke dialog `"Catat tiba"` / `"Catat di luar jadwal"`, menunggu region `"Antar ke outlet"` dan `muatAwal`, mengukur kartu dengan `includeHidden: true` saat popup terbuka.
- `tests/p91-alur4.spec.ts`: `Filter Periode` kini `toHaveCount(0)` di tab `Pantau` Checkpoint.

## Sisa untuk PM
- `apps/web/app/central-kitchen/_bersama/bilah-aksi.tsx:51` (`MenuBilahHP`): juga memakai Radix `DropdownMenuContent` tanpa penjaga `onCloseAutoFocus` seperti `aksi-baris.tsx` (tidak diubah di P139 karena di luar cakupan langsung).
- Uji paralel dua koneksi DB sungguhan untuk simpan bersamaan pada tugas yang sama (uji `pgTAP` no. 45–47 baru menguji guard berurutan dalam satu transaksi).
- Pastikan CI menjalankan suite Playwright 3 proyek penuh dan tangkapan layar/uji HP asli di Staging oleh Owner (4 langkah di `docs/brief/P139-pengantaran-barang.md`).
