# QA-P176-G · Terima Mutasi Outlet

| Kriteria | Hasil | Bukti |
|---|---|---|
| Migrasi baru berurutan dan migrasi lama utuh | Lulus | Migrasi koreksi `20261230090000` sesudah `20261230080000`, `git diff` tidak menyentuh migrasi lama |
| Hak Crew, Owner, Manager, Purchasing, Finance, Logistik, dan Inventory | Lulus | `p176g_terima_mutasi.test.sql`, gerbang RPC, dan spec browser |
| Terima parsial, Final, Hapus Draf, Void, idempotensi, dan validasi payload | Lulus | pgTAP 47 assertion |
| Penguncian paralel dan batas sisa | Lulus | `tests/p176g-kunci-bersamaan.mjs`, dua koneksi lokal, satu Final berhasil |
| Tutup sisa, alasan wajib, Kembali, Hilang, Rusak, dan sinkronisasi Void Kirim | Lulus | pgTAP dan spec Owner membuka dialog Tutup sisa |
| Harga snapshot, harga terlambat, modal berbobot, saldo, dan tanpa gerakan fisik kedua | Lulus | pgTAP assertion harga, saldo, buku stok, dan penerimaan modal pertama |
| Menu Crew sesudah Stok Opname dan ikon unik | Lulus | `p146-1b-bahan-stok.spec.ts`, `workspaces.test.mjs`, P137 |
| Calendar batas bulan atau tahun WIB | Lulus | `p86-beranda-jadwal.spec.ts`, hari ini tetap disabled |
| Bilah aksi dan responsif | Lulus | P14z, Chromium 360/1280, WebKit 360 |
| Cetak Final Finance dan harga/total | Lulus | spec P176-G dan fixture cetak Final |
| TypeScript, lint, unit/web test, build | Lulus | typecheck 4 paket, lint tanpa error, 91 test, build lulus |
| Database lokal bersih | Lulus | `SSN_JALUR=4 pnpm jalur test-db`, 125 berkas, 5.181 tes |
| Screenshot | Lulus | 4 screenshot Chromium di `qa-screenshot/p176-g/` |

## Catatan uji

- Lint masih menampilkan 3 warning lama pada berkas referensi. Tidak ada error lint baru.
- Uji pertama `test-db` memakai state lama dan gagal pada fixture lama. Setelah database lokal jalur 4 di-reset, seluruh suite lulus.
- Belum diuji pada iPhone asli dan login Google sungguhan. CI tidak dipicu dari cabang ini.
- Tidak menyentuh Staging, Production, data asli, akun, atau model.
