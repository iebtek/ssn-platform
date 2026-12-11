# P46–P60 · Aturan bersama HRD M4–M6 (baca bersama brief-mu)

> orchestrator#1, 11 Des 2026. Antrean dan urutan: [`docs/modul/hrd/antrean-m4-m6.md`](../modul/hrd/antrean-m4-m6.md) (Owner 1 A).
> **Brief ini bukan izin mulai.** Setiap brief dijalankan setelah Owner memberi aba-aba gelombangnya.

**Tujuan:** absensi, jadwal, gaji, payslip, dan kelola akses pindah dari Apps Script ke aplikasi ini sekali jalan (K20), dengan hasil hitung yang sama persis dengan Sheet.

## Pembagian
| Brief | Paket | Isi | Gelombang | Butuh dulu | Nomor migrasi |
|---|---|---|---|---|---|
| P46 | 1 | Absen masuk/pulang, absenkan teman | 1 | — | `20261211004600`–`004699` |
| P47 | 2 | Riwayat absen + Banding | 2 | P46 | `004700`–`004799` |
| P48 | 3 | Dashboard HRD, Periksa foto, Rekap absen | 3 | P46, P47 | `004800`–`004899` |
| P49 | 4 | Jadwal outlet dan CK | 2 | P50 | `004900`–`004999` |
| P50 | 5 | Pengaturan jadwal | 1 | — | `005000`–`005099` |
| P51 | 6 | Freelance | 2 | P46 | `005100`–`005199` |
| P52 | 7 | Pengaturan gaji | 1 | — | `005200`–`005299` |
| P53 | 8 | Rumus gaji + uji mundur | 3 | P47, P50, P52 | `005300`–`005399` |
| P54 | 9 | Periode, Rekap gaji, Rincian, Tutup periode | 4 | P48, P53 | `005400`–`005499` |
| P55 | 10 | Tunjangan dan penyesuaian | 4 | P54 | `005500`–`005599` |
| P56 | 11 | Seblak Berkah | 3 | P46 | `005600`–`005699` |
| P57 | 12 | Transfer karyawan | 4 | P44, P51, P54, P56 | `005700`–`005799` |
| P58 | 13 | Payslip, Payslip saya, Kirim WA | 5 | P54, P57 | `005800`–`005899` |
| P59 | 14 | Kelola akses | 1 | — | `005900`–`005999` |
| P60 | 15 | Pindah data dan go-live | 5 | P46–P58 | `006000`–`006099` |

**Nomor migrasi (12 Des, pelajaran P46/P69):** rentang di tabel hanya panduan awal. Migrasi baru wajib bernomor **lebih besar dari migrasi terbaru di `main` dan di semua cabang aktif** (cek `git ls-tree origin/main supabase/migrations` dan `origin/codex/*` sebelum menamai). Nomor lebih kecil dari yang sudah naik ke Staging ditolak `db push` dan membuat `main` merah. P47 memakai `20261213004700`+; paket berikutnya mulai dari angka di atasnya.

Data bersama yang dipakai dua paket di gelombang sama:
- **Jam kerja per outlet** (jam masuk/pulang, toleransi telat 5 mnt, batas pulang cepat; CK 0 mnt): tabel dan nilai awal dibuat **P46**; layarnya di **P50**.
- **Aturan jam** (telat, pembulatan, pulang cepat, lembur per menit) ditulis sebagai fungsi di `packages/domain` oleh **P47**; P48, P53, dan paket lain memanggilnya, tidak menulis ulang.
- **Stepper** gaya Periode gaji jadi komponen bersama di paket pertama yang memakainya (P46 Absenkan teman) dan masuk hub.
- **Format payslip** jadi satu komponen dibuat **P54** (Rincian gaji, pita Draf perhitungan), dipakai ulang P58.

## Acuan
- Mockup final v15: `docs/modul/hrd/referensi-mockup/mockup-hrd-v4-m4.html`. Tiap layar punya `id` (disebut di brief). Teks keterangan di atas layar adalah penjelasan, bukan bagian layar. Mockup bukan sumber komponen: pakai komponen aplikasi.
- Keputusan review: `docs/modul/hrd/referensi-review-m4/keputusan-review-m4.md` (nomor keputusan disebut di brief). Bila keterangan mockup dan keputusan bentrok, keputusan bernomor lebih besar yang berlaku.
- Peta migrasi: `docs/modul/hrd/peta-migrasi.md` (K5–K21, terutama K20).
- Perilaku lama (baca saja): repo `SN-Sistem` (Apps Script HRD) dan `docs/modul/hrd/rumus-master-hr.txt` (teks rumus Sheet).
- Design system hub: `docs/panduan/design-system/index.html`. Kartu ringkasan: `docs/panduan/desain-kartu-ringkasan.md`.
- Menu yang belum dibangun tampil "Segera hadir" (`apps/web/app/[workspace]/[menu]/page.tsx`); ganti dengan halaman asli. Tambah/ubah menu hanya untuk halaman milik brief-mu.
- Bila mockup, keputusan, peta, dan kode bentrok: berhenti dan tanya PM.

## Wajib
1. Daftar data = `TabelCK`/`DaftarInduk`; pagination bersyarat; satu hasil aksi = satu pesan; **di HP tabel digeser ke samping** (kolom pertama beku, Status ke-2, Aksi kanan), termasuk di dalam kartu ringkasan. Pengecualian hanya tabel isian formulir.
2. Aksi baris: ikon ghost 32 px + tooltip dari `ikonAksi`; satu tabel yang punya baris dengan lebih dari 2 aksi = **semua baris** memakai menu ⋯ (keputusan 105). Dua tabel atau lebih di satu halaman = tab garis bawah, bilah filter di atas tab (101, 106); tabel di dalam kartu ringkasan, dokumen, dialog, atau formulir dikecualikan (110). Aktif/nonaktif = saklar (103). Kotak geser hanya untuk pilihan di formulir (102).
3. Istilah: **Outlet**, bukan "unit" (113). Sebut peran, bukan nama orang.
4. Aturan bisnis di `packages/domain` + tes unit; **server menegakkan** (RPC + RLS), diuji per peran. Jam kejadian dari server, kecuali absen offline (keputusan 123: jam HP, maks 3 hari, ditandai offline).
5. Foto: bucket privat Supabase Storage, tautan bertanda waktu, dikompres di peramban (pola yang ada); hapus otomatis 3 bulan setelah periode gaji ditutup; pindah ke R2 bila terpakai ±700 MB (keputusan 127, menggantikan tempat simpan di K8).
6. Pemberitahuan: lonceng di aplikasi (fungsi yang ada). WA hanya membuka WhatsApp dengan pesan terisi (pola `dialog-kirim-wa.tsx`), tidak mengirim otomatis.
7. Wallet: hanya lewat `wallet-kirim` dan pengaturan dari P44; uji dengan Wallet tiruan, tanpa token asli.
8. Data contoh fiktif. Tidak ada nama asli, rekening, nomor HP, email, atau koordinat asli di repo. Data asli (`data-sumber/`) tidak pernah di-commit.
9. Perubahan komponen bersama atau aturan UI memperbarui halaman hub di commit yang sama.
10. Satu commit per butir. `database.types.generated.ts` dibuat ulang setelah menggabungkan `origin/main`.
11. QA: tes alur dan akses per peran; tangkapan 360 dan 1280 px untuk tiap layar mockup yang disebut; `tests/keseragaman-daftar.spec.ts` tetap lulus. Di `QA` sebut yang belum bisa diuji (kamera/GPS/offline HP asli, Wallet nyata, data Sheet asli).
12. Tulis `docs/modul/hrd/DEV-P<nn>.md` dan `QA-P<nn>.md`, berisi langkah uji Owner di HP.

## Tidak termasuk (semua brief)
Gaji Head Office dan monitoring KPI (M7, ditunda). Rilis Prod dan pemindahan data asli (hanya P60 yang menyiapkannya, dijalankan setelah izin Owner). Mengubah layar P44 (Wallet, Laporan Pembayaran, Kompensasi) kecuali disebut brief.
