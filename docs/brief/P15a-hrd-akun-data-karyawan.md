# P15a: HRD M0+M1 — akun Team Outlet + Data Karyawan

> Dibuat PM 4 Des 2026. Dasar: `docs/modul/hrd/PRD-M0-M1.md` bagian 2, 3, 4, 7, 9 (ACC owner). Hanya ke Staging; Prod tidak tersentuh.
> Acuan tampilan 100%: `docs/modul/hrd/referensi-mockup/mockup-hrd-lengkap.html` layar `masuk`, `hubung`, `baru`, `berandaA` (tanpa kartu shift/Tim hari ini/Pengajuan saya, lihat PRD 4.3), `diri`, `daftarkar`, `detkar`, `setuju`, `resign`. Komponen wajib dari modul CK (rail, bilah atas, BilahFilter, tabel, kartu bagian, `BilahAksi`, `Status`, `TombolAksi`); jangan menyalin CSS mockup.
> Pembanding kolom: `docs/modul/hrd/struktur-master-hr.md`. Data pribadi asli tidak ada di repo; semua tes memakai data palsu.

## Lingkup
1. **Skema `hrd`** (migrasi baru): `outlet`, `karyawan`, `karyawan_rahasia` (NIK, KK, rekening, e-wallet, jalur foto KTP; RLS hanya Management/HRD; baca penuh lewat RPC yang mencatat log), `karyawan_riwayat`, `pengajuan_data` (jenis: daftar_baru, perubahan, hubungkan_akun; status Menunggu/Disetujui/Ditolak). Bucket privat foto karyawan/KTP (pola `ck-terbuang-foto`, kompres di peramban).
2. **Peran `crew`** di `public.peran`, label "Team Outlet". Akun crew tersambung ke satu `hrd.karyawan`.
3. **Pendaftar**: ubah hook `periksa_undangan_baru`/`buat_profil`/`periksa_token` supaya Gmail Google yang belum diundang dibuat sebagai akun **pendaftar** tanpa peran (tanpa akses data apa pun), hanya melihat layar Hubungkan akun / Daftar karyawan baru. Pengelola tetap lewat undangan. Akses dicabut tetap memutus sesi. Tes SQL wajib membuktikan pendaftar tidak bisa membaca tabel apa pun.
4. **Hubungkan akun** dan **Daftar karyawan baru** (4 langkah, stepper sesuai mockup) → `pengajuan_data`.
5. **Data Karyawan** (Head Office › HRD): daftar + BilahFilter (Outlet, Jabatan, Status, Akun), detail (Data kerja, Akun & akses: Kirim ulang / Cabut akses, Rekening tersamar 4 digit, Riwayat), Persetujuan (lama vs baru per kolom, Setujui/Tolak + catatan), dialog Resign/dikeluarkan (akun dicabut otomatis setelah tgl keluar; pakai pengecekan saat token diperbarui, tanpa cron). Manager baca saja tanpa data rahasia.
6. **Data diri** (Team Outlet): lihat data sendiri, Ajukan perubahan.
7. **Impor awal** (Management, sekali): unggah CSV tab `Master_Karyawan` (judul kolom sesuai `struktur-master-hr.md`, baris judul ke-4), pratinjau + temuan, Impor; undangan crew dibuat hanya untuk Tampil di Web + email valid. Parser dan validasi di `packages/domain` dengan tes. Sertakan berkas contoh CSV **palsu** di `tests/fixtures/`.
8. **Workspace** "Team Outlet/CK" → **"Team Outlet"** (`gaya/workspaces.ts`, beranda, privasi, tes). Menu Team Outlet M1: Beranda Team Outlet, Data diri. Beranda: sapaan, tanggal, outlet, tombol **Absen (Apps Script)** ke Web App lama (URL dari variabel build, bukan ditulis di kode), slot pengumuman dan kartu onboarding disiapkan kosong untuk P15b.
9. Label pakai "Management" bila P14u sudah di `main` saat mulai; bila belum, rebase setelah PM memberi tahu.

## Wilayah berkas
`supabase/migrations/`, `supabase/tests/p15a_*.test.sql`, `packages/domain/src/karyawan*.ts` + tes, `apps/web/app/` (masuk, outlet/Team Outlet, head-office HRD), `tests/p15a-*.spec.ts`, `docs/modul/hrd/DEV-P15a.md`, `QA-P15a.md`.

## Uji
- **SQL**: matriks peran × aksi (management, manager, hrd, crew, pendaftar, inventory) untuk baca/ubah karyawan, baca rahasia (+ log), setujui pengajuan, resign, impor; pendaftar tanpa akses; crew hanya data sendiri; cabut akses memutus token.
- **Domain**: parser CSV (email kosong/ganda/bukan Gmail, ID ganda, tanggal format Sheet).
- **Playwright** Chromium 360/1280 + WebKit 360: pendaftar → Daftar baru → HRD setujui → crew masuk Team Outlet; Hubungkan akun; HRD ubah outlet → riwayat; Resign → akses dicabut; impor CSV contoh; crew tidak bisa membuka Central Kitchen/Data Karyawan.
- Regresi akses peran, undangan, Masuk, Pengguna.
- Tangkapan 360 + 1280 tiap layar mockup → `docs/modul/hrd/qa-screenshot/p15a/`, bersebelahan dengan bagian mockup yang sama.

## Kriteria selesai
Semua uji lulus, full `supabase test db`, typecheck/lint/build, `DEV-P15a.md` (+ "Sisa untuk PM", langkah impor hari-H untuk Management) dan `QA-P15a.md`. Commit, push `codex/p15a`, lapor singkat, berhenti. Bila skema `hrd.karyawan` sudah stabil sebelum selesai, push lebih awal dan sebutkan commit-nya di laporan (P15b dimulai dari sana).
