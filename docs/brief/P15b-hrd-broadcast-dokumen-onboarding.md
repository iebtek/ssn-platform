# P15b: HRD M1 — Broadcast, Dokumen/Panduan, Onboarding + SPK

> Dibuat PM 4 Des 2026. Dasar: `docs/modul/hrd/PRD-M0-M1.md` bagian 2, 5, 6, 7, 9 (ACC owner) dan `peta-migrasi.md` K15–K18. Hanya ke Staging; Prod tidak tersentuh.
> Mulai dari cabang `codex/p15a` (skema `hrd.karyawan` di `be41d1b`; rebase ke ujung `codex/p15a` terbaru bila PM memberi tahu). Cabang: `codex/p15b`.
> Acuan tampilan 100%: `docs/modul/hrd/referensi-mockup/mockup-hrd-lengkap.html` bagian **M1 · Broadcast, Panduan & Onboarding**: `bclist`, `bcbuat`, `umum`, `umumbaca`, `wajibbuka`, `dok`, `dokatur`, `panduan`, `panduanbaca`, `onb`, `spk`, `onbhrd`, plus kotak "Aturan (catatan, bukan layar)". Layar `pulangtahan` **tidak** dibangun (M4). Komponen wajib dari modul CK (rail, bilah atas, BilahFilter, tabel + pagination di dasar kartu, kartu bagian, `BilahAksi`, `Status` berikon, `TombolAksi`, dialog, `LembarCetak`); kartu gradien mengikuti kartu gradien yang sudah ada di Beranda; jangan menyalin CSS mockup.

## Lingkup

### 1. Broadcast
- Tabel `hrd.broadcast` (judul, isi, lampiran opsional foto/PDF di bucket privat, target: semua / outlet / jabatan, wajib, batas tanggal, pengirim, dikirim) dan `hrd.broadcast_penerima` (satu baris per karyawan aktif yang cocok **saat dikirim**; dibaca, dikonfirmasi, diingatkan).
- Kirim hanya Management, Manager, HRD (RPC + RLS). Crew membaca hanya broadcast miliknya.
- Status hanya tiga, berikon: **Terkirim** (tanpa wajib), **Belum konfirmasi**, **Sudah konfirmasi**. Tabel HO: Judul, Penerima, Dikirim, Konfirmasi n/total, Status, **Ingatkan** (menandai ulang penerima yang belum supaya jendela muncul lagi). Tanpa layar detail, tanpa jadwal, tanpa draf.
- Team Outlet: **Pengumuman** (kotak masuk, titik merah = belum dibaca), baca, dan jendela **Wajib dibaca** saat aplikasi dibuka (boleh Nanti; berurutan bila lebih dari satu). Tombol konfirmasi aktif setelah isi digulir sampai akhir; jam konfirmasi dicatat server.
- Fungsi server `hrd.ada_wajib_belum_konfirmasi(karyawan uuid) returns boolean` (broadcast wajib + Panduan wajib). Belum dipakai layar apa pun; dites SQL. Dipakai Absen di M4.
- Beranda Team Outlet: isi slot pengumuman wajib terbaru (slot dari P15a).

### 2. Dokumen + Panduan (sinkron Google Drive)
- Edge Function `dokumen-sinkron`: membaca satu folder Drive lewat akun robot (Google service account, hanya Pelihat). Subfolder = kategori (Peraturan SN, SOP Outlet, SOP CK, Panduan aplikasi, **Template**). Google Docs diekspor lalu diubah menjadi **blok terstruktur** (judul, paragraf, daftar, tabel sederhana, gambar) dan dirender dengan komponen React. **Dilarang** menyuntik HTML mentah ke halaman. Gambar disalin ke bucket privat.
- Rahasia server (diisi Management/PM nanti, jangan ditulis di kode/dokumen): kunci akun robot dan ID folder. Mode **`DOKUMEN_MODE=contoh`** membaca fixture lokal (Docs palsu) untuk lokal/CI/Staging sampai akun robot siap. Pola sama dengan `nota-baca` P14b; bila P14b belum di `main`, tambahkan langkah deploy fungsi ini di workflow Staging meniru pola tersebut dan catat di "Sisa untuk PM".
- Pemicu: tombol **Sinkron sekarang** (Management/HRD) + otomatis **seminggu sekali Senin 06.00 WIB** (pg_cron + pg_net atau cara Supabase lain tanpa server baru; tulis pilihannya di DEV).
- `hrd.dokumen` (id Drive, kategori, judul, berlaku: semua/outlet/jabatan, wajib, ikut onboarding, status Baru·belum diatur / Tampil) dan `hrd.dokumen_versi` (isi blok, sidik SHA-256 isi, waktu sinkron, jenis perubahan kecil/penting, catatan "Yang berubah"). Dokumen baru tidak tampil ke karyawan sampai HRD mengatur. Bila isi dokumen wajib berubah, versi baru menunggu HRD memilih **Perubahan kecil** (tanpa konfirmasi ulang) atau **Perubahan penting** (semua penerima konfirmasi ulang).
- `hrd.dokumen_konfirmasi` (karyawan, versi, jam). Aturan konfirmasi sama dengan Broadcast.
- Layar HO **Dokumen** (daftar + Atur) dan Team Outlet **Panduan** (per kategori, cari isi, baca, konfirmasi). Kategori Template tidak tampil ke Team Outlet.

### 3. Onboarding + SPK
- `hrd.onboarding_langkah`: dibuat otomatis saat HRD menyetujui pengajuan **daftar_baru** (sambungkan ke RPC persetujuan P15a). Tujuh langkah: Lengkapi data diri · Baca Peraturan SN · Baca SOP (dokumen "Ikut onboarding" yang berlaku untuk outlet/jabatannya) · Tanda tangan SPK · Terima seragam · Meeting onboarding · Masuk grup WA. Empat langkah pertama selesai otomatis dari data/konfirmasi; tiga terakhir dicentang: Terima seragam oleh HRD/Management **atau SPV/Wakil SPV outlet yang sama**, dua sisanya HRD/Management saja.
- Kemajuan per langkah (bukan hari). Tabel HO **Onboarding**: satu baris per karyawan baru, kolom per langkah, status = langkah yang sedang dikerjakan; tanda pengingat bila belum selesai setelah 5 hari (hanya tanda di tabel, tanpa notifikasi).
- Team Outlet: kartu **Onboarding** gradien di Beranda (slot dari P15a) + layar `onb`.
- **SPK**: template = dokumen kategori Template; kolom `{{nama}}`, `{{jabatan}}`, `{{outlet}}`, `{{tgl_mulai}}`, `{{id}}` diisi dari `hrd.karyawan`. Tanda tangan HRD sudah tercetak di template. Karyawan mencentang "sudah membaca" lalu tanda tangan jari (kanvas). `hrd.spk` menyimpan isi final, gambar tanda tangan (bucket privat), jam server, akun, perangkat/peramban, dan **sidik SHA-256 dihitung di server** atas isi final + gambar tanda tangan. Baris SPK tidak bisa diubah/dihapus setelah ditandatangani (RLS + tanpa RPC ubah). Tanpa meterai. PDF lewat pola cetak CK; salinan tampil di **Data diri**.

### 4. Menu
- Head Office: **Komunikasi › Broadcast, Dokumen**; **HRD › Onboarding** (di samping Data Karyawan). Akses mengikuti tabel peran PRD bagian 2.
- Team Outlet: **Pengumuman, Panduan**; **Onboarding** hanya saat karyawan punya onboarding aktif.

## Wilayah berkas
`supabase/migrations/` (nomor `20261205…`, setelah migrasi P15a), `supabase/functions/dokumen-sinkron/`, `supabase/tests/p15b_*.test.sql`, `packages/domain/src/` (pemilih penerima, status konfirmasi, pengisi template SPK, konversi blok Docs) + tes, `apps/web/app/` (head-office komunikasi/HRD, outlet Team Outlet), `.github/workflows/staging.yml` (deploy fungsi, mode contoh), `tests/fixtures/` (Docs palsu), `tests/p15b-*.spec.ts`, `docs/modul/hrd/DEV-P15b.md`, `QA-P15b.md`.

## Uji
- **SQL**: matriks peran × aksi (management, manager, hrd, crew biasa, crew SPV outlet sama/beda, pendaftar, inventory): kirim broadcast, baca broadcast orang lain, konfirmasi milik orang lain, Ingatkan, atur dokumen, sinkron, centang langkah onboarding, baca SPK orang lain, ubah SPK setelah ditandatangani; `ada_wajib_belum_konfirmasi` benar untuk broadcast wajib, Panduan wajib, perubahan penting vs kecil; pendaftar tanpa akses.
- **Domain**: pemilih penerima (semua/outlet/jabatan, karyawan resign tidak ikut), konversi blok Docs (termasuk tag berbahaya dibuang), pengisi template SPK, sidik SHA-256 (isi diubah → sidik tidak cocok).
- **Edge Function**: mode contoh menghasilkan dokumen + versi; sinkron ulang tanpa perubahan tidak membuat versi baru.
- **Playwright** Chromium 360/1280 + WebKit 360: HRD kirim broadcast wajib → crew melihat jendela, konfirmasi baru aktif setelah gulir habis → n/total bertambah → Ingatkan memunculkan jendela lagi bagi yang belum; Sinkron sekarang (mode contoh) → Atur dokumen wajib → crew konfirmasi di Panduan → perubahan penting meminta konfirmasi ulang; karyawan baru disetujui → onboarding 7 langkah → tanda tangan SPK → PDF + salinan di Data diri; SPV centang Terima seragam hanya untuk outletnya; Manager tidak bisa mengatur Dokumen.
- Tangkapan 360 + 1280 tiap layar mockup → `docs/modul/hrd/qa-screenshot/p15b/`, bersebelahan dengan bagian mockup yang sama.
- Laptop dipakai bersama: Playwright lokal dengan 1–2 worker; suite penuh dijalankan CI cabang.

## Kriteria selesai
Semua uji lulus, full `supabase test db`, typecheck/lint/build, `DEV-P15b.md` (+ "Sisa untuk PM": langkah membuat akun robot Google untuk Management, rahasia yang perlu diisi, jadwal sinkron) dan `QA-P15b.md`. Commit, push `codex/p15b`, lapor singkat, berhenti.
