# BUG-63 · Fungsi hrd.menit_rute tanpa pencabutan hak umum

Temuan peninjau kedua P91 · 15 Des 2026 · dicek Orchestrator: migrasi tidak berisi `revoke`/`grant` untuk fungsi ini. **Belum Locked.** Perlu keputusan teknis: cek dulu apakah hak bawaan skema sudah dicabut di tempat lain.

**Cara melihat:** `supabase/migrations/20261221009117_hrd_jam_rute_menit.sql` baris 3 dan 9: `hrd.menit_rute(time[])` `security definer`, tanpa `revoke execute ... from public`.

**Hasil diminta:** fungsi bantu hanya dapat dipanggil oleh peran yang memang memakainya, sama seperti fungsi HRD lain. Migrasi baru (jangan ubah migrasi lama), tes pgTAP merah sebelum perbaikan dan hijau sesudahnya. Tidak mengubah hasil hitung jam.

**Catatan:** jangan disentuh bersama tugas aplikasi lain; berisiko migrasi. Konteks: [P91](../P91-revisi-uji-alur4.md).
