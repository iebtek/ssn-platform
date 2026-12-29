# QA P181-C · Popup pemilih barang Central Kitchen

## Hasil

| Pemeriksaan | Hasil |
| --- | --- |
| Popup P181-B Outlet setelah merge | Lulus 8/8 pada Chromium 360 px |
| Regresi popup CK pada Chromium 360 px | Lulus 11/11 pada putaran fungsional final |
| Regresi popup CK pada Chromium 1280 px | Lulus 8/8 pada putaran fungsional final |
| Kerangka P181-A/B | Lulus. Komponen, pagination setelah pencarian, jumlah terpilih, dan pilihan lintas halaman diuji oleh `tests/p181-komponen.spec.ts` dan P181-B |
| Typecheck | Lulus |
| Lint | Lulus tanpa error. Ada peringatan lama di berkas referensi |
| Unit | 86 lulus, 0 gagal |
| Build | Lulus lewat `pnpm jalur build` |
| Pilih Semua | Tidak ada pada enam popup CK dan asersi terkait sudah diperbarui |
| Bukti layar | 13 PNG terang dengan ukuran 360×900 atau 1280×900, termasuk enam popup CK, tersimpan di `qa-screenshot/p181-c/` |

Tangkapan yang tersedia mencakup Purchase Order, Penjualan ke Outlet, Stok Opname, Acuan Produksi, Acuan Packing, dan Rencana Produksi. Ada satu tangkapan tambahan dari Faktur Pembelian CK pada 360 px.

CI cabang dijalankan di [workflow P181-C](https://github.com/iebtek/ssn-platform/actions/runs/52459889163). Saat laporan ini dibuat, status workflow masih berjalan. Cakupan CI memilih pemeriksaan web dan kode. P179 tidak dijalankan.

## Catatan uji

Satu percobaan membuat ulang semua bukti dengan helper screenshot berhenti pada runner Acuan setelah tes fungsional sebelumnya lulus. Bukti 13 PNG yang tercatat sudah diverifikasi ukurannya. Tes fungsional tanpa helper screenshot dan tes P181-B tetap lulus.

Belum diuji pada iPhone fisik, login Google sungguhan, atau Staging.
