# BUG-62 · Kunci kirim antrean diam tanpa pesan (CheckPoint)

Temuan peninjau kedua P91 · 15 Des 2026 · dicek Orchestrator ke kode. Kecil, ditampung; **belum Locked**.

**Cara melihat:** Head Office → Checkpoint → antrean tulis. Tombol `Buang dari antrean` dan `Simpan` keterangan memakai `if (mengirim.current) return;` tanpa pesan. Bila dua aksi hampir bersamaan, yang kedua hilang diam-diam.

**Hasil diminta:** aksi yang ditolak karena kunci kirim memberi tanda singkat (satu pesan, bukan banner ganda) atau tombolnya nonaktif lebih dulu. Tidak mengubah urutan kirim atau aturan antrean.

**Acuan kode:** `apps/web/app/head-office/checkpoint/layar.tsx` sekitar baris 390 dan 422. Konteks: [P91](../P91-revisi-uji-alur4.md).
