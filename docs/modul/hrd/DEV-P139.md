# DEV · P139 Pengantaran barang dan Checkpoint ringkas

Cabang: `codex/p139` (di atas `ce5e8175`, P136). Target rilis: Staging saja (`https://codex-p139-stag.sngroup.workers.dev`), tanpa Production. Mutasi antar outlet belum termasuk.

## Keputusan Owner (24 Des 2026)
- **1A (Purchasing lintas pembuat):** di menu Pengantaran barang, semua akun Purchasing boleh melihat daftar, foto bukti, dan mencatat (`Sudah diambil`, `Tidak bisa diambil`, `Sudah diserahkan`) serta mengonfirmasi tugas lintas pembuat. Rincian PO/Faktur (`hrd.boleh_baca_bukti_ambil`, `hrd_pengambilan_po`, `hrd_pengambilan_faktur`) dan `hrd_jadwalkan_ulang_ambil` tetap terbatas pada `dibuat_oleh = auth.uid()` (plus Owner).
- **2B (Larangan konfirmasi laporan sendiri):** hanya akun pelapor sendiri (`dilaporkan_oleh = auth.uid()`) yang dilarang mengonfirmasi laporan `Tidak bisa diambil`. Akun Purchasing lain, Manager, dan Owner boleh mengonfirmasi.
- **3A (Tanda Tanpa bukti serah):** koreksi status ke `Diserahkan` tanpa `foto_serah` menyetel `tanpa_bukti_serah = true` dan menampilkan tandanya.
- **4A (GPS semua tugas):** semua tugas termasuk Faktur lama boleh mengirim `alasan_lokasi` saat GPS tidak terbaca dan ditandai `Perlu dicek`.
- **Override kolom Pengantaran (Owner 24 Des, 194 & 197 B):** di laptop dan HP wajib `Dokumen`, `Jenis`, `Ambil di`, `Ambil kapan`, `Antar ke`, `Status`, `Aksi` (tanpa kolom `Barang`; `Status` di paling kanan sebelum `Aksi`). Kolom `Dokumen` memakai teks biasa (`TeksSel`), rincian dibuka lewat ikon `Eye` di kolom `Aksi`.

## Ringkasan commit
- `ead4cac9` — `docs(hrd)`: mencatat keputusan Owner `1A/2B/3A/4A` di `docs/modul/hrd/PRD-LOGISTIK-PENGANTARAN.md` dan `docs/brief/P139-pengantaran-barang.md`.
- `084a2d5c` — `feat(db)`: migrasi `supabase/migrations/20261224013500_p139_pengantaran_barang.sql` (alur dua bukti, status `Dalam perjalanan` dan `Diserahkan`, tanda `tanpa_bukti_serah`, riwayat `Koreksi`, retensi foto 60 hari untuk `foto_serah`, trigger umur foto 72 jam + pengecualian foto `log_checkpoint`, RPC `hrd_serah_ambil`, parameter opsional `dokumen` pada `hrd_catat_checkpoint` dengan penolakan parsial, perluasan `hrd_detail_checkpoint`).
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

## Layar contoh yang ditiru
- `apps/web/app/head-office/checkpoint/layar.tsx` dan `popup.tsx`: mengikuti `docs/modul/hrd/referensi-pengantaran/kode-mockup/{bersama,checkpoint}.tsx.txt` dan `apps/web/app/central-kitchen/_bersama/dialog-konfirmasi.tsx` (`useBatalUbah`, abaikan event tutup dari `[role=alertdialog]`).
- `apps/web/app/head-office/pengantaran-barang/layar.tsx` dan `popup.tsx`: mengikuti `docs/modul/hrd/referensi-pengantaran/kode-mockup/{pengantaran,popup-tugas}.tsx.txt` (termasuk `jumlahMaks={3}` pada `AksiBaris` dari `pengantaran.tsx.txt:128`) dan komponen bersama `DaftarInduk`/`TabelCK` apa adanya tanpa prop pengubah tata letak.
- Penyimpangan yang disengaja dari kode mockup: urutan kolom mengikuti override Owner 24 Des (`Status` di indeks `5` sebelum `Aksi`, tanpa kolom `Barang`), kolom `Dokumen` memakai teks biasa (`TeksSel bukaSaatDiketuk`) bukan `<button>`, dan aturan `2B` hanya melarang pelapor sendiri mengonfirmasi (bukan seluruh Purchasing).
- Baris mutasi (`MU`, `"Asal di luar rute"`, `"Diterima, tanpa Logistik"`) tidak dibuat.

## Catatan keamanan foto (`hrd_boleh_baca_foto_logistik`)
- Di `supabase/migrations/20261224013500_p139_pengantaran_barang.sql:149-162`, `public.hrd_boleh_baca_foto_logistik(data text)` mengizinkan 4 peran (`owner`, `manager`, `purchasing`, `logistik`) membaca `foto` dan `foto_serah` tugas `hrd.ambil_barang` (termasuk di `hrd.ambil_barang_riwayat.laporan_lama`) untuk memenuhi keputusan `1A`.
- Implikasi: foto `hrd.log_checkpoint` yang ikut tertaut sebagai `foto_serah` pada sebuah dokumen otomatis ikut terbaca oleh keempat peran tersebut, meskipun foto Checkpoint yang tidak tertaut tetap terbatas untuk Owner, Manager, dan pelakunya sendiri.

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

## Sisa untuk PM
- Pastikan CI menjalankan `pgTAP` (khususnya `supabase/tests/p139_pengantaran_barang.test.sql`) dan seluruh suite Playwright 3 proyek untuk menguji alur ber-DB serta tangkapan layar `1280` dan `360` terang/gelap.
- Pertimbangkan penambahan berkas E2E khusus `tests/p139-*.spec.ts` (centang serah parsial di popup Catat tiba, offline + dokumen batal di antrean, lintas akun Purchasing `1A`/`2B`, tanda `Tanpa bukti serah` `3A`) di lingkungan yang memiliki Docker/Playwright aktif.
- Uji HP asli di Staging oleh Owner (4 langkah di `docs/brief/P139-pengantaran-barang.md`).
