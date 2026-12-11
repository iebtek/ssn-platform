# Pertanyaan terbuka brief P46–P60 (draf)

Brief P46–P60 berstatus **draf**: belum dipakai agent sebelum pertanyaan paketnya dijawab dan aba-aba gelombang diberikan. Dicatat orchestrator#1, 11 Des 2026.

| Brief | Pertanyaan | Dicek PM |
|---|---|---|
| P46 | Absen offline memakai jam HP (cara lama, maks 3 hari) atau jam server saat terkirim? Aturan bersama mewajibkan jam server. | `SN-Sistem/src/attendance/Absensi.js:183-189` cocok |
| P47 | Siapa mengubah aturan tenggat (BUG-18, keputusan 49-51); aplikasi sekarang masih menerima dengan label Terlambat. Sumber label Tukar jadwal. | migrasi M2 baris 206 cocok (teknis, PM) |
| P48/P49/P51 | Urutan integrasi P46↔P50 dan P47↔P49; kolom kedua tetap Status; siapa memeriksa selfie freelance sebelum P48. | teknis, PM |
| P49 | Nasib versi jadwal masa depan saat versi baru disisipkan (cara lama membuangnya). | belum |
| P50 | Tanggal merah sinkron + manual lebih dari 10; perubahan manual saat sinkron ulang. | belum |
| P51 | Contoh mockup Rp44.000 keliru, rumus Sheet Rp44.500 (dipakai rumus). Perlu lonceng ke Finance saat siap bayar? | rumus Sheet baris 118-119 cocok |
| P52 | Selain HRD, siapa boleh melihat/mengubah tarif gaji? | belum ditentukan di brief |
| P54 | Keputusan 64 (tanpa absen satu periode → Tidak tampil): kecualikan yang tidak wajib absen dan yang belum mulai kerja? Sistem lama memasukkan keduanya ke daftar gaji. | `SN-Sistem/src/core/Code.js:961-967` |
| P54 | Foto: K8 menyebut Cloudflare R2, aplikasi sekarang dan aturan bersama memakai bucket privat Supabase. Siapa yang menghapus foto lama? | migrasi sudah memakai `storage.buckets` |
| P54 | Format dan cakupan tombol Export. | belum |
| P55 | Sumber nominal Reward Checkpoint otomatis (keputusan 71); kode lama mengisi manual. Pembagian sisa rupiah. | keputusan 71 cocok |
| P55 | Tunjangan KPI/maintenance/logistik manual (K7) masuk kolom mana. Koreksi setelah periode ditutup boleh memicu Revisi payslip? | belum |
| P56 | HRD membatalkan alpa tetapi halaman ada di grup Finance yang tidak dilihat HRD: bagaimana HRD masuk? | `apps/web/app/gaya/workspaces.ts:102-110` cocok |
| P56 | Penandaan review oleh Finance tidak punya layar di mockup. Sumber jadwal/pengganti untuk menghitung alpa. | belum |
