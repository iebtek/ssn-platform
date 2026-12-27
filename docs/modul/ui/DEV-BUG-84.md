# DEV-BUG-84 · Garis fokus subkelompok

## Hasil

- Ring fokus tautan subkelompok digeser 2 px ke dalam lewat `focus-visible:-outline-offset-4` di `apps/web/app/gaya/menu-ciut.tsx`.
- `overflow-hidden` tetap dipakai selama gerak buka dan tutup. Tinggi wrapper tertutup tetap 0 px.
- Pemakai yang terdampak adalah `MenuLinks` di `apps/web/app/gaya/navigation.tsx`. Tidak ada pemakai lain dan tidak ada perubahan database atau dependensi.
- Tes baru `tests/bug-84-garis-fokus.spec.ts` memeriksa ring fokus, tinggi tertutup, serta ukuran dan overflow pada 140 ms.

## Riwayat yang dibaca

`edf655c8` sempat memakai `overflow: visible` saat terbuka lalu direvert oleh `1603b592` karena isi tumpah saat membuka. BUG-84 memakai offset ring dan mempertahankan pembatasan overflow.

## Commit

- `33f4199b` memperbaiki offset ring fokus.
- `afcc085f` menambah tes ring fokus.
- `93a1ac6a` menambah tes tinggi tertutup 0 px.
- `7d1c14a4` menambah pengukuran pada tengah transisi.
- `dfbc651c` mencatat DEV dan QA BUG-84.

## Sisa untuk PM

Tidak ada berkas pemakai yang tertinggal. Supabase lokal dan browser E2E tidak dapat dijalankan di sandbox ini karena akses Docker dan direktori temp ditolak.
