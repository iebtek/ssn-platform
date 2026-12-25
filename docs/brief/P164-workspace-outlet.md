# P164 · Workspace Outlet terpisah dari Crew (cabang `codex/p164`)

**Tujuan:** menu Crew hanya berisi aktivitas karyawan; urusan outlet punya workspace sendiri. Owner `LOCK P164` 26 Des 2026.

## Bacaan
`apps/web/app/gaya/workspaces.ts` dan tesnya, `menu-ikon.ts`, `apps/web/app/_kerangka/workspace-shell.tsx`, `apps/web/app/outlet/_bersama/`, `tests/p137-menu-samping.spec.ts`, `tests/p146*`.

## Diminta
1. Workspace baru **Outlet** di pemilih workspace, berisi grup Data Utama (Daftar Outlet, Bahan Baku), Stok, dan Produk. Semua grup itu keluar dari workspace **Crew**. Crew kembali hanya berisi Beranda Crew, Aktivitas, dan Akun.
2. Pilihan outlet di bilah atas hanya tampil di workspace Outlet (tetap tidak tampil di Daftar Outlet).
3. Membuka workspace Outlet langsung ke **Inventori Stok**.
4. Workspace Outlet hanya muncul bagi akun yang punya minimal satu menu di dalamnya. Akun yang hanya punya Outlet tetap mendarat dengan benar.
5. Alamat halaman `/outlet/...` tidak berubah; tautan langsung membuka menu samping workspace yang benar.

## Tidak berubah
Hak akses per peran (menu, tautan langsung, tombol, server), database, isi layar. Halaman awal tiap peran tetap seperti sekarang.

## Skenario wajib
Crew: menu Crew tanpa Stok; pindah ke Outlet, hanya Inventori Stok outletnya. Manager/Owner: semua menu outlet ada di Outlet. HRD, Logistik, Freelance: tidak melihat workspace Outlet. Tautan langsung ke menu outlet dan menu Crew menampilkan workspace yang tepat. 360 dan 1280. Tes menu lama diperbarui tanpa melonggarkan.

## Cara uji Owner
Login Crew: menu Crew tanpa Stok, ganti workspace ke Outlet, stok outlet sendiri terlihat.

## Bukti
Unit test matriks menu per peran, tes browser, typecheck, lint, build, tangkapan layar data buatan. DEV-P164 dan QA-P164 di `docs/modul/outlet/`. Push sekali.
