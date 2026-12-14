# BUG-58 · Nama dan tampilan CheckPoint Logistik

Locked 14 Des 2026 · dikerjakan di [P91](../P91-revisi-uji-alur4.md). Bila berbeda, P91 yang berlaku.

**Cara melihat:** Bandingkan halaman lihat dan catat.

**Hasil diminta / usulan audit:** Tampilkan progres, tujuan aktif, bukti foto dan lokasi, alasan bila diperlukan, serta petunjuk saat tombol belum aktif. Bedakan antrean offline dari sudah tercatat. Acuan M3 cp/cpLuar. Lihat BUG-52 dan BUG-57.

**Acuan** (`origin/main` `9985ea03`): `apps/web/app/head-office/checkpoint/layar.tsx:52–69,181–186,298–326; gaya/workspaces.ts:56`.

**Keputusan desain Owner (14 Des 2026, draf untuk review):** Nama Checkpoint Logistik. Progres dan status per titik, prioritaskan formulir dan tujuan aktif di HP, pratinjau foto, alasan lokasi bermasalah, alasan tombol nonaktif dan antrean offline.

## Tangkapan

![Tangkapan 434](../../modul/hrd/referensi-kumpulan-bug/alur4-434.png)

![Tangkapan 435](../../modul/hrd/referensi-kumpulan-bug/alur4-435.png)
