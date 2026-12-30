# QA BUG-91–93 · Faktur Outlet

## Hasil

| Kriteria | Hasil | Bukti |
|---|---|---|
| BUG-91 satu galat di bilah, pesan panjang, isian bertahan, retry memakai permintaan sama | Lulus pemeriksaan kode dan tes ditambahkan | `tests/p176d-faktur-outlet.spec.ts`, commit `cb506707` |
| BUG-92 keadaan foto kosong, kontrol pendek, batal pemilih, unggah gagal lalu retry tanpa mengulang foto yang berhasil | Lulus pemeriksaan kode dan tes ditambahkan | `apps/web/app/outlet/faktur-pembelian/nota.tsx`, tes `foto: outlet terkunci...`, commit `16c9eb9f` |
| BUG-93 ganti gagal mempertahankan foto lama dan retry dapat dilanjutkan | Lulus pemeriksaan kode dan tes ditambahkan | Tes `ganti foto gagal mempertahankan foto lama dan bisa dicoba ulang`, commit `d6d77057` |
| Hak akses dan perilaku Faktur CK tetap | Lulus pemeriksaan perubahan | Tidak ada komponen bersama atau berkas hak akses yang berubah |

## Pemeriksaan yang berhasil

- TypeScript web langsung dengan `node_modules/.bin/tsc -p apps/web/tsconfig.json` lulus.
- ESLint semua berkas berubah lulus.
- `git diff --check` lulus.

## Pemeriksaan yang belum bisa dijalankan

- `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`, dan `pnpm test:e2e:cepat tests/p176d-faktur-outlet.spec.ts` belum berjalan karena binary `pnpm` tidak tersedia di PATH.
- Tangkapan bukti baru 360 px dan 1280 px terang/gelap belum dibuat.
- Kamera, WebKit/iPhone asli, AI nota sungguhan, Staging, dan login Google belum diuji.
