# P178 · Tes identitas commit Alat Orchestrator (cabang `codex/p178`)

**Tujuan:** seluruh tes alat lulus, supaya kegagalan baru tidak tersamar kegagalan lama. Tugas Alat Orchestrator, tanpa `apps/` dan `supabase/`. Owner menyetujui 27 Des 2026.

## Keadaan sekarang
`docs/brief/referensi-papan-tugas/tes_p107_identitas.py` keluar dengan kode 2 di sumber `main`, sebelum dan sesudah P175.

## Butir
1. Cari sebabnya (tes basi, jalur, atau pengaman identitas yang memang rusak). Tulis buktinya di DEV.
2. Perbaiki sumber atau tesnya tanpa melonggarkan pengaman identitas. Bila pengamannya sendiri yang rusak, sebutkan dampaknya.
3. DEV berisi langkah pasang dan balikkan; Orchestrator yang memasang.

## Privasi
Jangan mencetak atau menyimpan nama, email, atau nilai konfigurasi Git.

## Wilayah berkas
`docs/brief/referensi-papan-tugas/**`, `docs/modul/alat-pm/{DEV,QA}-P178.md`. Jangan menyentuh folder alat terpasang, `~/.codex/`, atau konfigurasi Git.

## Bacaan
Berkas tes itu dan skrip yang diujinya.

## Cara uji Owner
Tidak ada.
