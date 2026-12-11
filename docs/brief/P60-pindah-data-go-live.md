# P60 · Pindah data dan go-live HRD (cabang `codex/p60`)

**Tujuan:** hari pindah dari Apps Script berjalan sekali tanpa jalan paralel (K20), dengan data awal yang sudah terbukti di Staging, cadangan yang sudah teruji, dan jalan kembali yang jelas bila gagal.

Baca: `docs/brief/P46-P60-aturan-bersama.md`, `peta-migrasi.md` (K8, K9, K20), `docs/rilis/runbook-impor-prod.md` (pola runbook hari-H CK), `scripts/hrd/impor-karyawan.mjs` + `packages/domain/src/karyawan-impor.ts` (impor Master_Karyawan yang sudah ada), `.github/workflows/{cadangan,uji-pulih,prod}.yml`, DEV-P53 (uji mundur) dan DEV-P54.

**Batas agent:** hanya menyiapkan dan menguji di Local/Staging dengan **data fiktif**. Agent tidak menyentuh `ssn-prod`, Cloudflare Prod, R2 Prod, sakelar `PROD_AKTIF`, atau data asli (`data-sumber/`, tidak di-commit). Menjalankan di Prod adalah langkah Owner + PM setelah izin Owner.

## Butir (satu commit per butir)
1. **Skrip impor data awal** di `scripts/hrd/` (pakai ulang pengurai yang ada, jangan menulis ulang): (a) karyawan Tampil di Web + undangan otomatis (K6, K13; sudah ada, pastikan ulang-jalan aman); (b) saldo awal yang dipakai M4–M5 di periode pertama: daftar jenisnya ditulis agent dari skema P46–P56 dan ditanyakan ke PM sebelum dikodekan; (c) periode gaji awal (tanggal mulai, TF 1, TF 2) dan pengaturan dari P50, P52, P56 yang harus terisi sebelum hari-H. Tiap skrip: mode **Periksa** (ringkasan jumlah + temuan, tanpa menulis) lalu **Terapkan**; idempoten (jalan kedua = 0 dibuat); menolak berjalan ke URL Prod kecuali lewat sakelar eksplisit yang hanya dipakai Owner.
2. **Data fiktif + gladi Staging**: berkas contoh fiktif berbentuk sama dengan tab Sheet (nama, rekening, HP, NIK palsu), dipakai tes otomatis dan gladi di Staging: impor → absen → tutup periode contoh → transfer (Wallet tiruan) → payslip. Hasil uji mundur P53 dirujuk, tidak diulang.
3. **Daftar periksa go-live** `docs/rilis/runbook-go-live-hrd.md` (gaya runbook CK: peran, langkah klik, waktu, hasil yang diharapkan): (a) sebelum: cadangan R2 malam terakhir berhasil, uji pulih bulan ini lulus (atau dijalankan manual), uji mundur 1–2 periode selisih 0, semua P46–P59 di `main` dan lulus CI, akun Crew siap diundang; (b) hari-H di awal periode gaji: urutan M0, M1, M2, M4, M5 **mulai bersamaan**, Apps Script dikunci baca saja pada jam yang sama, tanpa jalan paralel; (c) pemeriksaan setelah pindah (absen pertama tiap Outlet, satu pengajuan, Rekap gaji terbuka); (d) **langkah kembali bila gagal**: batas waktu keputusan, pulih dari cadangan sebelum pindah, buka kembali Apps Script, data yang tercatat di aplikasi selama jeda dicatat ulang manual (siapa, berapa lama).
4. **Rilis note draf** `docs/rilis/<versi>-hrd-live.md`: isi per modul, yang berubah untuk tiap peran, yang belum ikut (M3 bila belum, M7, Gaji HO), status **Draf, menunggu izin Owner**.

## Bergantung
P46–P58 di `main` (P59 boleh menyusul). Cadangan (`cadangan.yml`) dan uji pulih (`uji-pulih.yml`) sudah ada; agent hanya merujuk, tidak mengubah workflow Prod.

## Wilayah berkas
`scripts/hrd/**`, `packages/domain` (pengurai impor baru + tes), `tests/` (gladi impor dengan data fiktif), `docs/rilis/runbook-go-live-hrd.md`, `docs/rilis/<versi>-hrd-live.md`. Tanpa migrasi kecuali fungsi impor butuh RPC (rentang P60).

## Selesai bila
- Skrip lulus tes dengan data fiktif: Periksa tidak menulis apa pun, Terapkan dua kali = hasil sama, baris rusak ditolak dengan pesan jelas, tolak ke URL Prod tanpa sakelar.
- Gladi Staging tercatat di `QA-P60.md` (jumlah per langkah, waktu); `DEV-P60.md`.
- Tidak ada data pribadi asli di commit (cek `git diff` sebelum push).

## Cara uji Owner
Baca runbook dan rilis note draf, coba gladi di Staging dengan data fiktif mengikuti runbook kata per kata, tandai langkah yang membingungkan. Izin Prod diberikan terpisah setelah itu.
