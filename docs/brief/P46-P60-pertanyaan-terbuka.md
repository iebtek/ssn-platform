# Pertanyaan terbuka brief P46–P60 (draf)

Brief P52–P56 berstatus **draf**: belum dipakai agent sebelum pertanyaan paketnya dijawab dan aba-aba gelombang diberikan. Dicatat orchestrator#1, 11 Des 2026.

| Brief | Pertanyaan | Dicek PM |
|---|---|---|
| P52 | Selain HRD, siapa boleh melihat/mengubah tarif gaji? | belum ditentukan di brief |
| P54 | Keputusan 64 (tanpa absen satu periode → Tidak tampil): kecualikan yang tidak wajib absen dan yang belum mulai kerja? Sistem lama memasukkan keduanya ke daftar gaji. | `SN-Sistem/src/core/Code.js:961-967` |
| P54 | Foto: K8 menyebut Cloudflare R2, aplikasi sekarang dan aturan bersama memakai bucket privat Supabase. Siapa yang menghapus foto lama? | migrasi sudah memakai `storage.buckets` |
| P54 | Format dan cakupan tombol Export. | belum |
| P55 | Sumber nominal Reward Checkpoint otomatis (keputusan 71); kode lama mengisi manual. Pembagian sisa rupiah. | keputusan 71 cocok |
| P55 | Tunjangan KPI/maintenance/logistik manual (K7) masuk kolom mana. Koreksi setelah periode ditutup boleh memicu Revisi payslip? | belum |
| P56 | HRD membatalkan alpa tetapi halaman ada di grup Finance yang tidak dilihat HRD: bagaimana HRD masuk? | `apps/web/app/gaya/workspaces.ts:102-110` cocok |
| P56 | Penandaan review oleh Finance tidak punya layar di mockup. Sumber jadwal/pengganti untuk menghitung alpa. | belum |
