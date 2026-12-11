# DEV P67 · CI cabang lebih ringan

## Kondisi awal

Pemilih awal `scripts/ci/checks.py` diuji dengan jalur dari `git diff --name-only --no-renames BASE...HEAD` dan daftar spec dari pohon Git di HEAD masing-masing. P52 dan P59 memakai kedua induk commit penggabungan di `origin/main` supaya perubahan cabang yang sudah digabung tetap terlihat. Keluaran `specs=[]` berarti suite browser penuh.

| Cabang dan revisi | Durasi sebelum (dari brief PM) | Jalur yang masing-masing memicu suite penuh | Pilihan awal |
| --- | --- | --- | --- |
| P46 · `origin/main...d35626f6` | 67 menit · run 48798934263 merah | `apps/web/app/_hrd/absensi/*`, `apps/web/app/outlet/absen/page.tsx`, `apps/web/app/gaya/workspaces.ts`, tipe DB, `packages/domain/src/hrd/absensi*.ts`, migrasi `20261211004600_hrd_absensi.sql` dan `20261211004601_hrd_hasil_absen_wakil.sql`, SQL `p46_absensi.test.sql` | `[]` · 130 berkas spec tersedia |
| P52 · `4dfa8c10^1...4dfa8c10^2` | 42–85 menit | `apps/web/app/head-office/pengaturan-gaji/*`, `apps/web/app/gaya/workspaces.ts`, tipe DB, `packages/domain/src/hrd/tarif-gaji*.ts`, migrasi `20261211005200_hrd_tarif_gaji.sql`, SQL `p52_tarif_gaji.test.sql` | `[]` · 130 berkas spec tersedia |
| P59 · `0574ff37^1...0574ff37^2` | 87 menit | `apps/web/app/head-office/{data-karyawan,pengguna}/*`, tipe DB, migrasi `202612110059{00,01,02}_*.sql`, SQL `{bug12_pulihkan_akun,p15a_akses,p21b_hrd,p59_riwayat_akses,p59_terakhir_masuk,undangan}.test.sql`, helper `tests/p59-aksi-karyawan.ts` | `[]` · 131 berkas spec tersedia |

Tipe DB merujuk ke `packages/db/src/database.types.generated.ts`. Run P46 mencatat `check` gagal dan WebKit laptop lulus. Brief juga mencatat P66 63 menit dan `main` 106 menit.
