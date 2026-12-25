# DEV P161 · Rapikan menu Crew

Cabang `codex/p161`. Brief `docs/brief/P161-menu-crew.md`.

## Ringkasan perubahan

- `apps/web/app/gaya/workspaces.ts`
  - Kelompok menu ruang `outlet` (Crew) dirapikan menjadi:
    - **Aktivitas:** Panduan, Riwayat absen, Jadwal, Pengajuan saya, Lapor kerusakan
    - **Akun:** Payslip saya, Data diri
  - Menambah properti opsional `ruteTersembunyi?: string[]` pada tipe `Workspace` agar rute tersembunyi (`Absen`, `Freelance`, `SPK`, `Onboarding`, `Onboarding Tim`, `Perizinan`, `Banding`, `Kompensasi`) tetap dikenali penjaga akses (`akses.tsx`), `generateStaticParams`, dan breadcrumb (`workspace-shell.tsx`), tanpa tampil di sidebar maupun pencarian menu (`menuItems(space, false)`).
  - `areaPeran` menjaga paritas akses tiap peran (`undefined`, `owner`, `manager`, `hrd`, `crew`, `finance`, `logistik`, `inventory`, `purchasing`), status `teamOutlet`, dan `bolehKompensasi`. Kelompok `Aktivitas` hanya dimasukkan bila tidak kosong.
- `apps/web/app/gaya/workspaces.test.mjs`
  - Menambah pengujian unit untuk seluruh 36 kombinasi peran × status tautan × `bolehKompensasi`, memeriksa kesetaraan menu terlihat (minus Perizinan, Banding, Kompensasi), kesetaraan seluruh rute yang boleh dibuka, tidak adanya kelompok kosong, serta contoh wajib (manager tertaut tanpa Lapor kerusakan, finance tanpa tautan hanya Akun, tanpa `bolehKompensasi` tidak bisa mengakses Kompensasi).
- `tests/p137-menu-samping.spec.ts` dan `tests/p35-menu.spec.ts`
  - Menyesuaikan ekspektasi urutan dan daftar menu samping ruang Crew. Rute `/outlet/perizinan/`, `/outlet/banding/`, dan `/outlet/kompensasi/` tetap diuji aksesnya di `tests/p35-menu.spec.ts`.

## Komponen yang tidak diubah

- `apps/web/app/_kerangka/workspace-shell.tsx`: breadcrumb otomatis mengikuti nama kelompok baru (`Aktivitas` atau `Akun`).
- `apps/web/app/gaya/menu-search.tsx`: memakai `menuItems(space, false)`, sehingga Perizinan, Banding, dan Kompensasi otomatis hilang dari pencarian menu.
- `apps/web/app/gaya/navigation.tsx`: memakai `space.groups` dan menyaring kelompok kosong.
- `apps/web/app/outlet/pengajuan-saya/page.tsx` dan `apps/web/app/outlet/riwayat-absen/page.tsx`: tombol **Buat pengajuan** dan tombol Banding tetap memakai rute yang sama.
- `apps/web/app/gaya/menu-ikon.ts`, database, ruang Head Office, Central Kitchen, dan kartu Beranda tidak diubah.
