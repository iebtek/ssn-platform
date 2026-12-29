# Utang teknis · CI `main` sering diulang

Audit 29 Des 2026. Sumber: 80 run alur `CI` terakhir di `main` (log GitHub).

**Angka:** 15 dari 80 run perlu diulang; 2 berakhir merah. 19 job gagal pada 25–28 Des.

| Sebab | Job | Status |
|---|---|---|
| A. Kamera selfie tiruan di tes (p46 4, p51 1, p123 1) | 6 | Dikerjakan: TES-KAMERA. p123 dan p46:529 dugaan sebab yang sama, buktikan |
| B. Mesin GitHub: unduh image Edge gagal (25 Des) | 4 | Cache dipasang (P157); tidak terulang pada data ini |
| B. Mesin GitHub: database tiruan gagal menyala (27, 28 Des) | 2 | **Terbuka (UT-1)** |
| C. p90: perintah database gagal, sekali gagal mengunci `hrd.log_checkpoint` | 2 | **Terbuka (UT-2)**; sebab belum terbukti |
| C. pgTAP p139 bergantung tanggal | 2 | Diperbaiki P172 (27 Des) |
| C. Tes rapuh p8a, p91, p149 (sekali masing-masing) | 3 | **Terbuka (UT-3)**; pantau, perbaiki bila berulang |

## Tindak lanjut (urut)
1. **UT-1** `scripts/lokal/jalur.mjs`: di CI, ulang sekali penyalaan Supabase bila gagal (bersihkan dulu), dan tulis alasannya di log. Hanya penyalaan, bukan tes.
2. **UT-2** p90: cari sebab kunci tabel (dugaan penjadwal latar); matikan penjadwal selama tes seperti P92.
3. **UT-3** Catat tiap job yang diulang (nama tes); dua kali pada tes yang sama = wajib diperbaiki sebelum tugas fitur baru.
4. **UT-4** Satu pembantu kamera tiruan bersama untuk semua tes, supaya perbaikan tidak tercecer per berkas (masukkan ke TES-KAMERA).

Tidak diusulkan: menambah jumlah ulang otomatis atau melonggarkan asersi, karena hanya menyembunyikan gejala.
