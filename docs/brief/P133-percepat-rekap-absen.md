# P133 · Percepat Rekap absen (cabang `codex/p133`)

**Tujuan:** Rekap absen satu bulan penuh terbuka jauh di bawah batas waktu database, dengan isi yang persis sama.

Status: **disetujui Owner 23 Des 2026 (139 A)**, sampai Staging. Tanpa Production.

**Bukti masalah:** di CI, `hrd_p48_rekap` untuk Januari 2024 (82 karyawan, 17 kejadian) butuh 6,7 sampai 9,3 detik dan ditolak database dengan `57014 statement timeout`. Tes `p88-bulan-rekap.spec.ts` merah dua kali di CI #51336340369 pada cabang yang tidak menyentuh Rekap.

**Dugaan penyebab (buktikan dulu):** fungsi memanggil `hrd.p48_kalender_hari` sekali per karyawan per hari, sekitar 2.500 kali sebulan, dan tiap hari kosong memanggil `hrd.riwayat_jadwal` sendiri.

## Cara uji Owner (Staging)
1. Buka Head Office › Rekap absen, pilih bulan ini lalu beberapa bulan lama. Daftar muncul tanpa galat dan terasa lebih cepat.
2. Buka rincian satu karyawan. Hari, jam, izin, dan tanda "perlu dicek" sama seperti sebelumnya.

## Bacaan (cukup ini)
- `hrd_p48_rekap` terbaru: `20261221008800_hrd_putusan_foto_owner.sql`.
- `hrd.p48_kalender_hari`: `20261215004800_hrd_pemeriksaan_absen.sql`; `hrd.p48_hari`: `20261221009200_hrd_baca_periode_gaji.sql`; definisi terbaru `hrd.riwayat_jadwal` dan `hrd.riwayat_absen_hari`.
- Tes: `supabase/tests/p48_pemeriksaan_absen.test.sql`, `tests/p88-bulan-rekap.spec.ts`.

## Hasil diminta
1. Ukur dulu dengan `explain (analyze, buffers)` di database lokal, lalu tulis bagian mana yang paling lama.
2. Satu migrasi baru yang mempercepat pembacaan, misalnya menghitung jadwal sekaligus untuk sebulan. Hari yang punya kejadian atau pengajuan boleh tetap memakai fungsi per hari.
3. Nama fungsi, parameter, bentuk JSON, urutan, pemeriksaan peran, `security definer`, `search_path`, dan hak eksekusi tidak berubah. Fungsi lain yang memakai pembantu yang sama tetap memberi hasil sama.
4. Target di database lokal dengan data uji yang sama: **paling lama 2 detik** untuk satu bulan penuh semua outlet. Bila tidak tercapai, laporkan angka dan penyebabnya.

## Tes
- pgTAP: hasil fungsi lama dan baru **identik** (`jsonb` sama) untuk bulan lampau, bulan berjalan, dan pergantian tahun; semua outlet, satu outlet, dan satu karyawan. Data mencakup izin, banding, foto ditolak, crew yang absen di outlet lain, karyawan baru di tengah bulan, karyawan keluar, dan perubahan jadwal di tengah bulan. Salinan fungsi lama hanya ada di dalam tes.
- Peran yang ditolak tetap ditolak.
- `p88-bulan-rekap.spec.ts` lolos tanpa menaikkan batas waktu, tanpa menambah percobaan ulang, dan tanpa mengurangi data.

## Batas
- Tidak mengubah tampilan, aturan absen, data, atau `statement_timeout`.
- Nomor migrasi di atas semua yang ada di `main`. P132 juga menambah migrasi: cek ulang nomor sebelum push terakhir.
- Bila hasil lama ternyata salah, jangan diperbaiki diam-diam. Laporkan.

## Laporan
Angka sebelum dan sesudah, berkas yang berubah, tes yang dijalankan, dan yang belum teruji.
