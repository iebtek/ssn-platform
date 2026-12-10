# P42 — CheckPoint yang dikirim ulang dari antrean tidak lagi salah ditandai Offline

> Owner ACC 10 Des 2026 ("1 A"). Agent C#3, cabang `codex/p42` dari `main` `4471bda4` (P38 sudah digabung). Modul HRD M3 Logistik.

**Tujuan:** CheckPoint yang ditolak aturan server saat Logistik online (mis. alasan lokasi atau penyebab telat belum diisi), lalu dilengkapi dan dikirim ulang dari antrean, sekarang selalu tercatat Offline. Akibatnya statusnya jatuh ke "Perlu dicek" dan Manager/Owner harus Setujui/Tolak manual padahal kejadiannya online dan jam server bisa dipakai. Tanda Offline yang keliru juga membuat laporan menyesatkan.

## Penyebab (dicek PM)
`apps/web/app/head-office/checkpoint/layar.tsx:121` mengirim setiap item antrean dengan `offline=true`, apa pun asal item itu. Server (`supabase/migrations/20261210004200_hrd_checkpoint.sql:92-93`) memakai `offline` atau selisih jam HP > 5 menit untuk menjadikan status "Perlu dicek" dan memakai jam HP sebagai perkiraan.

## Lingkup
1. Item antrean menyimpan asalnya: **tersimpan karena tidak ada jaringan** (offline sungguhan) atau **ditolak server saat online** (penolakan aturan). Item lama yang sudah ada di IndexedDB tanpa penanda tetap diperlakukan offline (aman).
2. Saat kirim ulang:
   - Item offline sungguhan: tetap `offline=true` dengan jam HP seperti sekarang.
   - Item yang ditolak saat online: dikirim sebagai online. Nilai waktu mengikuti aturan yang sudah diputuskan Owner (10 Des): online dengan selisih jam ≤ 5 menit memakai jam server; lebih dari 5 menit tetap "Perlu dicek". Tentukan di DEV jam mana yang dipakai sebagai waktu kejadian untuk item ini (jam kirim ulang vs jam percobaan pertama) dan pastikan Logistik **tidak bisa** memundurkan jam lewat jalur ini (temuan peninjau kedua P38: jam HP tidak boleh dipakai untuk menghindari Telat). Bila jalan aman satu-satunya adalah tetap "Perlu dicek" untuk kirim ulang yang jauh dari percobaan pertama, tulis alasannya.
3. Kolom/penanda Offline di Laporan CheckPoint hanya muncul untuk kiriman offline sungguhan.
4. Jangan mengubah aturan bisnis lain (radius, batas tiba, 72 jam, UUID anti-dobel, Tidak jalan).

## Batas berkas
`apps/web/app/head-office/checkpoint/`, `apps/web/app/head-office/laporan-checkpoint/` (hanya bila perlu untuk penanda), migrasi baru bila server perlu membedakan asal (jam migrasi harus lebih besar dari migrasi terakhir di `main`, lihat `docs/brief/P35-P38-aturan-bersama.md`), tes terkait, `docs/modul/hrd/DEV-P42.md`, `QA-P42.md`. Tampilan tidak berubah selain tanda Offline yang benar.

## Kriteria selesai
- Tes Playwright: (a) kirim online ditolak karena alasan lokasi kosong → lengkapi → kirim ulang dalam 5 menit → status bukan Perlu dicek dan tanpa tanda Offline; (b) offline sungguhan tetap Offline dan Perlu dicek; (c) item antrean lama tanpa penanda tetap Offline; (d) upaya memundurkan jam HP lewat kirim ulang tidak menghasilkan Tepat.
- Tes SQL bila server berubah. Lint, typecheck, unit, build lulus. Tes P38 lama tetap lulus tanpa asersi dilemahkan.
- Satu commit per butir, push `codex/p42` (`git push -u origin codex/p42`). Laporan akhir: baris pertama SELESAI/TANYA/TERHALANG, commit, tes yang dijalankan.

## Keputusan Owner 10 Des (10 B, 11)

- **10 B.** CheckPoint yang ditolak aturan saat online memakai jam server pada percobaan pertama bila kirim ulang diterima dalam lima menit, termasuk tepat lima menit. Jika lebih lama, pakai jam server saat kirim ulang. Server mencatat sendiri jam percobaan dengan UUID yang sama. Jam HP tidak menentukan jam percobaan itu. Aturan offline tetap berlaku.
- **11.** Antrean yang berisi kiriman online yang ditolak memakai judul “Antrian data masuk ke sistem (Online)”. Bila seluruh item offline, gunakan “Antrean offline”.
