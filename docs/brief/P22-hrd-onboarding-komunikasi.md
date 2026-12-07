# P22: Revisi Onboarding dan Komunikasi (Broadcast, Dokumen, Panduan)

> PM 8 Des 2026 (chat Broadcast), ACC Owner. Cabang `codex/p22` dari `origin/codex/p21b` (lihat Tahapan). Hanya Staging.
> **Acuan visual wajib:** `docs/modul/hrd/referensi-mockup/mockup-onboarding-komunikasi.html` bagian A–D (laptop dan HP, terang dan gelap). Satu layar bisa dibuka sendiri dengan `?b=<id>`, mis. `?b=a-kartu-ganti`. Gambar acuan Owner: `docs/modul/hrd/referensi-onboarding-8des/`. Keputusan lengkap: `docs/serah-terima-chat-broadcast-onboarding.md`.
> Pakai komponen aplikasi yang ada (TabelCK, BilahFilter, Status, Pagination, Dialog, Tombol). Kartu ringkasan bertab meniru `RingkasanFaktur` dan `KartuRingkasHariIni` (`apps/web/app/central-kitchen/`), termasuk tab dan buka/tutup yang diingat.

## Tahapan (Owner 8 Des, 1 A)
- **Tahap 1, sekarang:** cabang `codex/p22` dibuat dari `origin/codex/p21b` (sudah berisi P21a + P21b). Kerjakan **hanya database**: migrasi, `supabase/functions/dokumen-sinkron/**` (kategori SOP HO), tipe `packages/db/**`, dan tes SQL untuk semua aturan di bagian "Selesai bila". **Jangan ubah `apps/`** dan tes browser. Fungsi RPC yang dibutuhkan layar (kartu ringkasan, Perlu pengganti, centang/batal, Tandai tidak perlu, Setujui dengan Menggantikan, Dokumen/Panduan per kelompok, pengingat Beranda) disiapkan di tahap ini. Tulis di `DEV-P22.md` daftar RPC beserta bentuk data masuk/keluar, lalu commit, push, lapor.
- **Tahap 2, setelah P21a + P21b di `main`:** PM meminta `git merge origin/main`, lalu layar (`apps/`) dan tes browser.

## Latar (hasil cek kode PM)
- Langkah dibuat pemicu `hrd.mulai_onboarding()` saat Daftar baru disetujui; progres dihitung `hrd.langkah_onboarding()` (`supabase/migrations/20261205000300_hrd_onboarding_langkah.sql`).
- `hrd.karyawan.status_onboarding` tidak pernah diperbarui, jadi tetap "Belum selesai" walau 7/7.
- `hrd.dokumen.target` sekarang `semua | outlet | jabatan` + `sasaran`; kolom `ikut_onboarding` sudah ada.
- Centang 5–7 lewat `public.hrd_centang_onboarding`; SPV/Wakil SPV boleh centang langkah 5 (Onboarding Tim).

## Lingkup

### A. Onboarding di Head Office (mockup A)
1. **Hapus menu HRD › Onboarding** (`head-office/onboarding/**`); rute lamanya dialihkan ke Data Karyawan.
2. **Kartu ringkasan bertab** di atas daftar Data Karyawan (`a-kartu`, `a-kartu-onb`, `a-kartu-ganti`, `a-kartu-ganti-nol`). Tampil untuk semua peran yang bisa membuka Data Karyawan.
   - Tab **Onboarding berjalan**: karyawan yang 7 langkahnya belum selesai. Bilah dan legenda: lewat 5 hari (merah, menang atas yang lain) · menunggu HRD (langkah 1–4 selesai, 5–7 belum) · menunggu karyawan (sisanya). Kolom: Karyawan, Outlet, Mulai, Kemajuan, Yang ditunggu, Buka (ke detail).
   - Peringatan "Belum ada SOP "Ikut onboarding" untuk <kelompok> · Atur di Dokumen" bila ada karyawan berjalan di kelompok yang belum punya dokumen SOP ikut onboarding.
   - Tab **Perlu pengganti**: lihat bagian C.
3. **Kartu Onboarding di detail karyawan** (`a-detail`, `a-detail-sop`): tepat di bawah nama selama belum selesai. Kiri "Dikerjakan karyawan" (1–4, tercentang otomatis; langkah 4 punya Lihat SPK), kanan "Dicentang pengelola" (5–7, tombol Centang + konfirmasi `a-centang`). Langkah baca tanpa dokumen tetap menunggu, teks peringatan per kelompok + tombol Atur dokumen.
4. **Selesai 7/7** (`a-selesai`, `a-selesai-buka`): kartu turun ke paling bawah, satu baris "Onboarding selesai · 7 dari 7 langkah · tgl" + Lihat langkah. Saat dibuka, langkah 5–7 punya tombol ikon putar balik (keterangan "Batalkan centang" saat disorot; di HP tanpa keterangan) + konfirmasi `a-batal`. Setelah dibatalkan, onboarding kembali Berjalan.
5. **Hak**: centang dan batal centang hanya **Owner, Manager, HRD**, juga di server. SPV/Wakil SPV tidak lagi bisa mencentang. Centang dan batal tercatat di Riwayat karyawan (siapa, kapan).
6. `status_onboarding` tidak lagi dipakai untuk tampilan; status dihitung dari langkah. Jangan menghapus kolomnya.

### B. Team Outlet (mockup B dan D)
1. **Hapus menu Onboarding dan Onboarding Tim** (`outlet/onboarding/`, `outlet/onboarding-tim/`) dari sidebar dan alihkan rutenya ke Beranda.
2. **Beranda karyawan baru** (`b-beranda`, `b-selesai`): dua pengingat yang hilang sendiri setelah dikerjakan:
   - "SPK belum ditandatangani" → halaman tanda tangan SPK (`b-spk`, layarnya tetap seperti sekarang; tombol kembali ke Beranda). Pindahkan layar SPK ke rute tersendiri, mis. `/outlet/spk/`.
   - "n panduan belum kamu konfirmasi" → Panduan. Hanya untuk dokumen ikut onboarding milik karyawan yang onboardingnya berjalan.
   - Karyawan lama atau yang sudah beres: tanpa kartu apa pun soal onboarding.
3. **Panduan** (`d-panduan`): dokumen ikut onboarding yang belum dikonfirmasi berstatus **Belum konfirmasi** walau tidak ditandai Wajib.
4. Data diri › SPK (`b-datadiri`) dan layar D lain bertanda "Seperti sekarang": jangan diubah.

### C. Perlu pengganti (mockup A)
1. Daftar berisi karyawan dengan `tanggal_keluar` (dari tombol Resign P21b) yang:
   - keluar ≤ 30 hari ke depan (**Segera keluar · tgl**, kuning) atau sudah keluar (**Sudah keluar · tgl**, abu), **dan**
   - belum ada karyawan lain yang `menggantikan_id`-nya menunjuk dia, **dan**
   - belum ditandai tidak perlu pengganti, **dan**
   - `tanggal_keluar` pada atau sesudah **tanggal mulai fitur** (lihat Keputusan PM 1).
   Angka di tab = jumlah nama di daftar; nol menampilkan "Semua posisi sudah ada penggantinya". Legenda per outlet (mis. "04-Pare 2 · 05-Caruban 1").
2. Tombol **Tandai tidak perlu** (laptop) / **Tidak perlu** (HP) → dialog `a-tidakperlu` (alasan opsional). Hanya Owner, Manager, HRD. Simpan keputusan, siapa, kapan, alasan; tercatat di Riwayat karyawan yang keluar.
3. **Popup Setujui Daftar karyawan baru** (`a-setuju`): kolom **Menggantikan \*** berisi nama di Perlu pengganti untuk outlet yang sama + pilihan "Bukan pengganti". Wajib dipilih bila ada nama; tidak tampil bila tidak ada. Server menolak persetujuan tanpa pilihan bila outlet punya nama di daftar. Pilihan disimpan ke `menggantikan_id` karyawan baru (kosong untuk "Bukan pengganti").

### D. Komunikasi di Head Office (mockup C)
1. **Buat broadcast** (`c-bcbuat`): daftar centang panjang diganti tombol pilihan Semua / Outlet / Jabatan + chip; jumlah penerima tampil ("13 karyawan aktif", "Dikirim ke 13 orang"). Data `hrd.broadcast` tetap.
2. **Dokumen** (`c-dok`):
   - "Berlaku untuk" jadi **Semua · Team Outlet · Central Kitchen · Head Office** (database, filter, kolom; di HP pilihan tampil 2×2 seperti mockup). Ubah `hrd.dokumen.target` dengan migrasi; `panduan_karyawan` dan `langkah_onboarding` ikut kelompok karyawan.
   - Tombol **Buka folder Drive** (folder yang sama dengan sinkron).
   - Peringatan atas: dokumen wajib berubah, dokumen baru belum diatur, dan kelompok tanpa SOP ikut onboarding.
   - **Template SPK** dikelola di sini (dulu tombol di menu Onboarding).
3. **Atur dokumen**: dua versi (`c-atur`, `c-atur-berubah`). Bagian **Perubahan terbaru** (kecil/penting + yang berubah) hanya tampil untuk dokumen wajib yang berubah di Drive sejak sinkron terakhir.

## Keputusan PM (8 Des)
1. **Tanggal mulai Perlu pengganti** (Owner 8 Des, 1 A): hanya karyawan dengan `tanggal_keluar` **≥ 1 Nov 2026**. Data keluar lama hasil impor tidak masuk daftar.
2. **Kelompok karyawan** (Owner 8 Des, 2 B): outlet Central Kitchen (`00`) = **Central Kitchen**; outlet `HO` = **Head Office**; outlet lain = **Team Outlet**. Satu fungsi database untuk ini, dipakai Dokumen, Panduan, Onboarding, dan peringatan "Belum ada SOP".
   - Kategori dokumen baru **SOP HO** (subfolder Drive "SOP HO", dibaca `supabase/functions/dokumen-sinkron/google.ts`; ikut batasan kategori di database dan daftar kategori di `head-office/dokumen/page.tsx`).
   - Langkah 3 "Baca SOP" membaca dokumen SOP (Outlet, CK, atau HO) ikut onboarding yang berlaku untuk kelompok karyawan. Langkah 2 tetap Peraturan SN.
3. Migrasi data `hrd.dokumen.target` lama: `semua` tetap; selain itu kategori `SOP CK` → Central Kitchen, `SOP Outlet` → Team Outlet, lainnya → Semua. Daftar perubahan ditulis di DEV.
4. Migrasi baru bernomor `202612090001xx`, sesudah migrasi P21a/P21b. Fungsi yang sudah diubah P21a/P21b: dasarkan pada versi `main`, sebut namanya di laporan.

## Wilayah berkas
- Boleh: `apps/web/app/head-office/{data-karyawan,onboarding,dokumen,broadcast}/**`, `apps/web/app/outlet/{page.tsx,onboarding,onboarding-tim,panduan,spk}/**`, `apps/web/app/_hrd/{onboarding-data,progres-onboarding,komunikasi-data,menu-team-outlet}.*`, `workspaces.ts` dan `workspace-shell.tsx` hanya untuk menghapus/mengalihkan menu, `packages/db/**` bila perlu, `supabase/functions/dokumen-sinkron/**` hanya untuk kategori SOP HO, migrasi baru, `tests/**` terkait.
- Jangan ubah: lonceng, pengumuman, dan Wajib dibaca (`d-lonceng`, `d-umum`, `d-wajib`, `d-baca`), hitungan resign `packages/domain/src/karyawan-resign*`.

## Selesai bila
- Tes SQL membuktikan:
  - centang/batal centang: Owner, Manager, HRD boleh; crew (termasuk SPV) ditolak;
  - aturan Perlu pengganti: batas 30 hari, sudah keluar, hilang saat digantikan, hilang saat ditandai, data sebelum tanggal mulai tidak muncul;
  - Setujui ditolak tanpa Menggantikan bila outlet punya nama di daftar;
  - Berlaku untuk: tiap kelompok (Team Outlet, Central Kitchen, Head Office) hanya melihat dokumen Semua + kelompoknya; langkah 2/3 mengikuti kelompok dan tetap menunggu bila dokumen kosong.
- Tes browser: menu Onboarding hilang untuk HRD dan Team Outlet (rute lama dialihkan); pengingat Beranda hilang setelah SPK ditandatangani; kartu ringkasan tampil dan tab diingat.
- Tangkapan laptop 1280 px dan HP 360 px tiap layar berlabel "Berubah" di mockup, dibandingkan berdampingan dengan mockup, dicantumkan di `QA-P22.md`.
- Tulis `docs/modul/hrd/DEV-P22.md` dan `QA-P22.md`.
