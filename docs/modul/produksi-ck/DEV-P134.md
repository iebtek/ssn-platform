# DEV P134 — Tahap Log Produksi mengikuti Hub

## Perubahan
- `apps/web/app/central-kitchen/_bersama/status-dokumen.tsx` (baru): `StatusDokumen`, daftar satu baris yang tidak bisa diklik. Bisa dipakai modul lain.
- `apps/web/app/central-kitchen/log-produksi/form-log.tsx`: detail Log Produksi memakai komponen itu.
- `apps/web/app/central-kitchen/log-produksi/lencana.tsx`: hanya `pudar` yang dihapus (tanpa pemakai). `ukuran="tahap"` tetap karena dipakai Layar produksi.
- `docs/panduan/design-system/langkah-proses.html`: status penerapan, aturan Void, dan aturan HP.
- `tests/p134-tahap.spec.ts` (baru) dan fungsi `tahap` di `tests/p8b-produksi.spec.ts`.
- `scripts/ci/checks.py`: `p134-` masuk daftar tes `PRODUKSI`.

## Aturan tahap
| Keadaan log | Tampilan |
|---|---|
| Belum dicatat / Dimasak | Dimasak (sekarang) → Dipacking → Selesai |
| Ada packing tersimpan (status Dipacking) | Dimasak ✓ → Dipacking (sekarang) → Selesai |
| Selesai | ketiganya ✓ |
| Sub Produk, atau selesai tanpa packing | tahap tengah "Tanpa packing" bergaris putus |
| Void sebelum selesai | Dimasak → Void |
| Void sesudah selesai | Dimasak → Dipacking / Tanpa packing → Selesai → Void |

- Tahap diambil dari status data log, sama dengan lencana di samping judul. Form packing yang belum disimpan tidak menggeser tahap.
- "Pernah selesai" dibaca dari `catatanSelesai` yang terisi (teks kosong tetap dihitung). Bila tidak ada, tahap Selesai tidak ditebak.
- Log lama yang selesai tanpa kunci catatan (`catatan_selesai` null) lalu di-Void tampil Dimasak → Void. Database tidak diubah.
- Void menggantikan tahap yang sedang berjalan, mengikuti contoh Hub bagian 3. Log yang di-Void saat Dipacking tampil Dimasak → Void.
- Sebelum P134, akses baca saja (mis. Finance) melihat log Dimasak sebagai "Selesai".

## Tata letak
- Letak ditiru dari kepala detail yang sudah ada (`barisKepala` di `form.module.css`): kanan identitas di 1280, bawah identitas di 360.
- Beda dari Hub: khusus rantai 4 tahap di HP, jarak dan garis penghubung dirapatkan supaya muat satu baris. Huruf tetap 13 px. Sudah dicatat di Hub bagian 6.

## Sisa untuk PM
- Tidak ada perubahan database, akses, atau alur.
- Rantai 4 tahap di 360 muat dengan sisa ruang tipis. Nama tahap yang lebih panjang di modul lain perlu dicek ulang.
