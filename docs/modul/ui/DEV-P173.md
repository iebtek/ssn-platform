# DEV-P173 · Tabel ringkas: kode, SKU atau ID di bawah nama

Cabang: `codex/p173`
Acuan bentuk: `apps/web/app/outlet/master-resep/page.tsx` (`<div className="max-w-60">` dengan `<TeksSel>` di baris pertama dan `<span className="block text-xs text-muted-foreground">` di baris kedua).

## Perubahan per butir (satu commit per butir)

1. **Central Kitchen · Bahan Baku** (`19a5e96b`)
   - `apps/web/app/central-kitchen/bahan-baku/page.tsx`: kolom `SKU` digabung ke bawah `Nama`, `Nama` menjadi kolom pertama sehingga tetap lengket di HP. Pencarian `cari={(r) => r.nama + " " + r.sku}` tetap membaca SKU.
2. **Head Office · Data Karyawan** (`a1df43c8`)
   - `apps/web/app/head-office/data-karyawan/page.tsx`: kolom `ID` digabung ke bawah `Nama` pada baris karyawan memakai prop `jenis` di komponen `Nama` lokal yang sudah ada. Kolom `ID` dihapus dari `kolom` dan baris `karyawan`/`pengajuan`/`pengelola`. Pencarian tetap membaca `k.nama` dan `k.id`.
   - `tests/p32-tabel-hrd.spec.ts`: asersi header kolom Data Karyawan diperbarui.
3. **Head Office · Periode Gaji (Rekap gaji)** (`25c788ba`)
   - `apps/web/app/head-office/periode-gaji/rekap.tsx`: `kolomCsv` dipisahkan dari `kolom` tabel sehingga unduhan CSV tetap menyertakan kolom `ID` tanpa perubahan. Di tabel, `ID` tampil di bawah `Nama`. Pencarian diperluas agar ikut mencocokkan `o.id`. `aria-label={o.nama}` pada tautan dipertahankan agar asersi tautan yang ada tetap cocok.
   - `tests/p54-periode-gaji.spec.ts`: asersi indeks sel kolom `TF 2` diperbarui setelah kolom `ID` digabung ke bawah `Nama`.
4. **Central Kitchen · Popup pilih barang Purchase Order dan Faktur** (`96ceb080`)
   - `apps/web/app/central-kitchen/purchase-order/isian-pembelian.tsx`: kolom `SKU` digabung ke bawah `Nama` di popup `Atur Barang`. Pencarian `hasilCari`, pengurutan berdasarkan nama, `aria-label` centang (`b.nama + " " + b.sku`), dan kolom nama lengket di HP (`TabelGeser pemilih`) tetap berjalan.
   - `tests/p4-ui.spec.ts`: asersi header dan sel `SKU` di popup pilih barang diperbarui.
5. **Central Kitchen · Popup pilih barang Stok Opname dan Terbuang** (`84977d53`)
   - `apps/web/app/central-kitchen/stok-opname/isian-stok.tsx`: kolom `SKU` digabung ke bawah `Nama` di popup `Atur Barang`. Pencarian `hasil` (termasuk varian), `aria-label` centang (`namaPilihan(b) + " " + b.sku`), dan kolom nama lengket di HP (`TabelGeser pemilih`) tetap berjalan.

## Asersi tes yang diubah (lama → baru)

- `tests/p32-tabel-hrd.spec.ts` (baris 42)
  - Lama: `kolom: ["Nama", "ID", "Outlet", "Jabatan", "Peran", "Akun", "Onboarding", "Status", "Aksi"]`
  - Baru: `kolom: ["Nama", "Outlet", "Jabatan", "Peran", "Akun", "Onboarding", "Status", "Aksi"]`
- `tests/p54-periode-gaji.spec.ts` (baris 390)
  - Lama: `await expect(kruRiwayat.getByRole("cell").nth(6)).toHaveText("—");`
  - Baru: `await expect(kruRiwayat.getByRole("cell").nth(5)).toHaveText("—");`
- `tests/p4-ui.spec.ts` (baris 168–169)
  - Lama:
    - `await expect(pemilih.getByRole("cell", { name: namaLama, exact: true })).toBeVisible();`
    - `await expect(pemilih.getByRole("columnheader", { name: "SKU", exact: true })).toBeVisible();`
  - Baru:
    - `await expect(pemilih.getByRole("cell", { name: new RegExp(namaLama) }).filter({ hasText: "P4-UI" })).toBeVisible();`
    - `await expect(pemilih.getByRole("columnheader", { name: "SKU", exact: true })).toHaveCount(0);`

Tes CSV di `tests/p54-periode-gaji.spec.ts` tidak diubah.

## Koreksi 1 · CI 52016665506

- Selektor di `data-induk-fixture.ts`, `p3-data-induk`, `p3-ui`, `bug-80`, dan `p10c` berpindah dari nama aksesibel sel yang harus persis sama ke teks nama yang persis sama di dalam sel. Sel tetap memuat nama dan SKU.
- Tes nama 36 karakter di `p3-data-induk` menunjuk teks nama secara eksplisit. `TeksSel` memakai varian teks polos seperti tabel Bahan Baku sebelum P173. Tes tetap memeriksa satu baris dan `title` berisi nama lengkap, serta memeriksa elipsis secara eksplisit.
- Wadah tabel dalam popup Stok Opname dan Stok Terbuang bisa menyusut di dalam kolom fleksibel. Wadah gulir mengikuti ruang yang tersedia di atas pagination dan tombol Terapkan. Tes `p88-pagination` tetap utuh.
- Di HP, teks Nama pada popup stok dan pembelian dibatasi ke lebar isi kolom lengket. SKU memakai elipsis bila panjang, dengan teks lengkap di `title`. Ukuran Nama di laptop mengikuti batas 13 rem.

## Tinjauan kedua

Bahan Baku membatasi lebar isi Nama ke 112 px di HP agar judul Satuan dasar muat sebelum kolom Aksi. Tes P3 mengukur batas judul di 360 px. P3, P32, dan P54 memeriksa SKU atau ID berada di bawah nama di sel yang sama.

| Selektor pada koreksi pertama | Lama | Baru |
| --- | --- | --- |
| `data-induk-fixture.ts`, helper `row` di `p3-data-induk`, dan dua cek di `p3-ui` | `getByRole("cell", { name: nama, exact: true })` | `getByRole("cell").filter({ has: page.getByText(nama, { exact: true }) })` |
| Tes nama 36 karakter di `p3-data-induk` | `getByRole("cell", { name: nama, exact: true }).locator("span")` | `getByRole("cell").getByText(nama, { exact: true })` |
| `bug-80`, Finance | `getByRole("cell", { name: contoh.nama, exact: true })` | `getByRole("cell").filter({ has: page.getByText(contoh.nama, { exact: true }) })` |
| `p10c`, baris tersedia dan biasa | Sel dengan nama aksesibel persis `nama` atau `namaLain` | Helper `barisBahan` memfilter sel berdasarkan teks persis `namaBahan` |

## Sisa untuk PM

- Folder `outlet/**`, tempat ragu, cetak/PDF, dan migrasi database tidak disentuh sesuai brief.
- Tidak ada berkas di luar wilayah P173 yang diubah.

