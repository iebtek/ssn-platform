# P9v: "Lebih dari standar" di Log Produksi (prototipe K4)

> Dibuat PM 30 Nov 2026, berdasarkan keputusan owner K4 (`skema-fase2.md` §8). Ditujukan untuk **C#1**, cabang `codex/p9v` dari `origin/main` (`.worktrees/p3`, jalur 1).

## Latar
Fungsi `hitungWaste` (`packages/domain/src/produksi/log.ts:61`) hanya mencatat bagian **kurang** dari standar. Bila hasil real melebihi standar, misalnya Bumbu Kencur 25.875 g dengan standar 25.000 g, kelebihannya hilang dari layar: baris "Kurang" tampil 0 dan tidak ada keterangan lain.

PRD (`PRD.md:1154–1155`, skenario 29 dan 31) meminta dua hal:
- Selisih standar bertanda (**+875 g**) tampil berlabel sendiri.
- Selisih itu **tidak** diberi chip waste dan tidak tertukar dengan Waste.

Owner memilih: tampilkan terpisah dari Waste, tanpa chip waste, misalnya "Lebih dari standar +875 g". Posisinya dibuat sebagai prototipe lalu ditinjau owner sebelum digabung.

## Lingkup
1. **Domain.** `hitungWaste` juga mengembalikan `lebih`, yaitu kelebihan hasil di atas standar (≥ 0).
   - `kurang`, `total`, `persen`, dan `diAtas` tetap seperti sekarang.
   - Kelebihan **tidak** mengurangi waste, dan tidak pula dihitung sebagai waste.
   - Tambah tes unit untuk skenario 29: standar 25.000, hasil 25.875, `lebih` = 875, `kurang` = 0, waste dari kurang = 0.
2. **Kartu "Hasil vs Standar"** (tahap masak, `form-log.tsx` sekitar baris 429):
   - Bila hasil > standar, baris "Kurang" diganti menjadi **"Lebih dari standar · +875 g"**.
   - Bila hasil ≤ standar, baris "Kurang" tetap seperti sekarang.
   - Lencana toleransi tetap mengikuti waste. Kelebihan tidak memberi lencana peringatan.
3. **Kartu "Waste"** (detail Log selesai, `barisWaste` sekitar baris 239):
   - Bila ada kelebihan, tambahkan satu baris **di luar** hitungan waste, misalnya di bawah garis pemisah atau sebagai keterangan kecil di bawah kartu: "Lebih dari standar +875 g".
   - Pakai elemen yang sudah ada di `KartuRingkasan`/`lencana.tsx`. Jangan buat gaya baru.
   - Baris "Kurang dari standar" tetap 0 dan "Total waste" tidak berubah.
   - Bagian "Waste" pada cetak/ringkasan tabel (`cetak-log.tsx`, `bagian` sekitar baris 470) ikut menampilkan baris yang sama.
4. **Data contoh.** Tambahkan atau sesuaikan satu Log contoh `[Contoh] Bumbu Kencur` dengan 1 batch dan hasil real 25.875 g, supaya owner bisa langsung melihat kasus +875 g di pratinjau. Log contoh lain tetap.
5. Format angka memakai `qty`/`formatNumber` yang ada, termasuk tanda **+** di depan.

## Di luar lingkup
- Baseline/Tren waste (PRD skenario 30–31). Itu bagian integrasi database fase 2.
- Migrasi dan RPC.
- Menu lain selain `log-produksi/` dan fungsi domain di atas.
- Tidak mendesain ulang kartu.

## Tes
- Unit domain: skenario 29 (+875) dan skenario hasil kurang (kurang > 0, `lebih` = 0).
- `tests/p9v-lebih-dari-standar.spec.ts`, Chromium 360 dan 1280:
  - Buka Log contoh Bumbu Kencur. Teks "Lebih dari standar" dan "+875" tampil.
  - Total waste tidak memuat 875.
  - Tidak ada lencana peringatan karena kelebihan.
  - Log contoh dengan hasil kurang tetap menampilkan "Kurang dari standar" seperti sebelumnya.
- Regresi `p9m-log-produksi.spec.ts` dan spec Log lain tetap lulus.

## Wilayah berkas
- `packages/domain/src/produksi/log.ts` beserta tesnya.
- `apps/web/app/central-kitchen/log-produksi/**`.
- Tes baru.
- `docs/modul/produksi-ck/DEV-P9v.md`, `QA-P9v.md`, dan `qa-screenshot/p9v/` (tangkapan 360 dan 1280: kartu Hasil vs Standar dan kartu Waste).

## Kriteria selesai
- Owner bisa melihat "Lebih dari standar +875 g" di pratinjau, terpisah dari Waste.
- Typecheck, lint, unit, build, dan spec terkait lulus.
- DEV memuat bagian "Sisa untuk PM".
- Commit, push, lapor singkat, berhenti. Owner meninjau pratinjau sebelum digabung.
