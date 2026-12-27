# DEV-BUG-84 · Garis fokus subkelompok

## Hasil

- `BarisMenu` di `apps/web/app/gaya/navigation.tsx` memakai garis fokus 2 px di dalam tautan subkelompok (`outline-offset: -4px`). Polanya mengikuti tautan popup subkelompok di `menu-ciut.tsx`.
- `overflow-hidden` tetap dipakai selama gerak buka dan tutup. Tinggi wrapper tertutup tetap 0 px.
- Pemakai yang terdampak adalah `MenuLinks` di `apps/web/app/gaya/navigation.tsx`. Tidak ada pemakai lain dan tidak ada perubahan database atau dependensi.
- Tes baru `tests/bug-84-garis-fokus.spec.ts` memeriksa ring fokus, tinggi tertutup, serta ukuran dan overflow pada 140 ms.

## Riwayat yang dibaca

`edf655c8` sempat memakai `overflow: visible` saat terbuka lalu direvert oleh `1603b592` karena isi tumpah saat membuka. BUG-84 memakai offset ring dan mempertahankan pembatasan overflow.

CI 52089373353 menunjukkan nilai `1px` pada tautan daftar inline. Perbaikan awal menyasar tautan popup menu ciut. Perbaikan lanjutan menangani tautan inline dan mengembalikan offset asli popup. Hub mencatat pola fokus daftar inline.
