# P11p: Muat kode layar CK lebih awal (pindah menu pertama ≤ 0,5 dtk)

> Dibuat PM 30 Nov 2026 (owner ACC 1 B). Untuk **C#2**, cabang `codex/p11p` dari `origin/codex/p11m` (`.worktrees/p4`, jalur 2); rebase ke `main` setelah P11m digabung.
> Dasar: DEV-P11m — pindah pertama 0,7–1,5 dtk di 13/16 layar; database ≤ 50 ms, jadi waktu habis di unduh/eksekusi kode layar.

## Lingkup
1. Pastikan penyebab dengan rekaman jaringan/performance di build produksi (emulasi 4G + CPU 4×, 360 px): porsi unduh chunk rute, eksekusi JS, dan RPC pada pindah pertama.
2. Muat lebih awal kode layar menu CK yang **boleh dibuka peran itu**, saat browser senggang setelah layar pertama tampil (mis. `router.prefetch` di `requestIdleCallback`/setelah `load`, berurutan, bukan sekaligus). Di HP menu ada di laci (tidak terlihat), jadi jangan bergantung pada prefetch otomatis `Link` di viewport.
   - Lewati bila `navigator.connection.saveData` aktif atau jaringan `slow-2g/2g`.
   - Jangan mengambil data RPC lebih awal (hanya kode), kecuali katalog kecil yang memang dipakai banyak layar dan aman di-cache.
   - Catat tambahan unduhan (KB) per sesi.
3. Bila chunk terlalu besar, pertimbangkan memecah dependensi berat (mis. pustaka grafik/xlsx hanya dimuat saat dipakai).
4. Ukur ulang dengan `scripts/ck/ukur-kecepatan-p11m.mjs` (pindah pertama + buka pertama tidak memburuk), 3 putaran, catat beban laptop.

## Batas
- Tanpa perubahan tampilan, aturan bisnis, atau database.

## Wilayah berkas
- `apps/web/app/central-kitchen/layout.tsx`, komponen menu/kerangka CK di `apps/web/app/central-kitchen/_bersama/` atau `packages/ui` bila perlu, `next.config.*`, `scripts/ck/ukur-kecepatan-p11m.mjs`, `docs/modul/produksi-ck/DEV-P11p.md`.

## Kriteria selesai
- Tabel sebelum/sesudah pindah pertama per layar dan peran; typecheck/lint/unit/build lulus; tes navigasi/menu (p6k, akses peran) lulus. Commit, push, lapor singkat, berhenti.
