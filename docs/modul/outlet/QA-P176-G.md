# QA-P176-G · Terima Mutasi Outlet

| Kriteria | Hasil | Bukti |
|---|---|---|
| Migrasi baru berurutan dan migrasi lama tidak diubah | Lulus statis | `20261230080000_p176g_terima_mutasi_outlet.sql` hanya file migrasi baru |
| Terima Final, parsial, sisa, Kembali, Hilang/Rusak, Void, dan penguncian | Belum terbukti runtime | RPC dan tabel tersedia di migrasi. Supabase lokal tidak dapat start di sandbox |
| Hak Crew, Purchasing, Manager, Owner, Finance, Logistik | Lulus statis | `workspaces.test.mjs`, gerbang `periksa_terima_mutasi`, dan `p176g-terima-mutasi.spec.ts` |
| Menu, ikon unik, Design Hub, P137, P14z | Lulus statis | Tes workspaces 46/46. P137 dan P14z diperbarui untuk rute baru |
| TypeScript | Lulus | `pnpm typecheck` 4/4 paket lulus |
| Lint | Lulus dengan 3 warning lama | `pnpm lint`, tidak ada error. Warning hanya berkas referensi lama |
| Unit/web test | Lulus | `pnpm test -- --filter=@ssn/web` lulus paket yang dijalankan dan workspaces 46/46 |
| Playwright Chromium 360/1280, WebKit 360 | Belum terbukti | `pnpm test:e2e:cepat` belum dapat dijalankan karena Supabase jalur 4 tidak start |
| Screenshot terang/gelap | Belum tersedia | Spec P176-G menyediakan hook `P176G_GAMBAR`, tetapi server lokal tidak tersedia |

## Batas uji

- Tidak menyentuh Staging atau Production.
- Tidak memakai data asli.
- Uji iPhone asli, login Google sungguhan, dan runtime migrasi di Supabase belum dilakukan.
