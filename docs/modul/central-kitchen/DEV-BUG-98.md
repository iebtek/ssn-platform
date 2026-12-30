# DEV-BUG-98 · Label Tanpa nota pada Faktur CK

## Hasil

Detail Faktur CK kini menempatkan satu `Tanpa nota` di kepala detail, sejajar dengan status Faktur dan status pembayaran. Salinan lencana di dalam bagian nota dihapus. Keadaan dengan nota, status pembayaran lain, status Void, dan hak peran tetap memakai logika yang ada.

Pemakai yang diperiksa adalah `apps/web/app/central-kitchen/purchase-order/isian-pembelian.tsx`, yang merender Faktur CK melalui alur pembelian bersama. `LencanaTanpaNota` tetap dipakai pada daftar Faktur dan Cek harga sesuai pemakai masing-masing. Tidak ada perubahan data, penerimaan, pembayaran, atau akses.

Tes `tests/p14z-cek-harga.spec.ts` memeriksa alur Faktur tanpa nota sintetis dan memastikan hanya satu lencana tampil serta berada di `KepalaDetail`. Pola kepala mengikuti `KepalaDetail` dan acuan Faktur CK di Design Hub.
