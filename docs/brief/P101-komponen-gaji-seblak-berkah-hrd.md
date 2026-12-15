# P101 · Komponen Gaji: tarif gaji dan Seblak Berkah satu menu di HRD (cabang `codex/p101`)

**Tujuan:** tarif gaji dan Seblak Berkah berada di satu menu HRD, dan Finance hanya melihat yang perlu ia transfer, supaya tiap peran menemukan pekerjaannya di tempat yang masuk akal.

**Keputusan Owner (16 Des 2026):** LOCK P101 (balasan Owner "LOCK P101 P102 P103"); nama menu **"Komponen Gaji"** (1 A); Finance tidak perlu melihat pengaturan Seblak Berkah, Finance hanya memakai daftar Seblak Berkah per karyawan di Transfer karyawan (2); mockup Komponen Gaji sesuai (3 A); mockup boleh belum 100% pada efek kecil, **asal implementasi memakai library/kode yang sudah ada dan tidak membuat acuan tampilan baru**. Agent Codex effort **medium** (naik ke high bila hak akses data harus diubah), satu agent, cabang `codex/p101`, satu commit per butir, satu CI.

## Butir (urut, satu commit per butir)

### 1. Menu "Komponen Gaji" dengan dua tab

- Menu **"Pengaturan gaji"** (grup HRD > Gaji, `apps/web/app/gaya/workspaces.ts` baris 51) diganti nama **"Komponen Gaji"**. Halamannya punya tab garis bawah tingkat atas: **Tarif gaji** (isi `head-office/pengaturan-gaji` yang sekarang, tetap dengan tab Tarif umum dan Per karyawan di dalamnya) dan **Seblak Berkah** (isi `head-office/seblak-berkah` yang sekarang: daftar, tombol Pengaturan, riwayat).
- Susunan, teks dan urutan mengikuti mockup (bagian **Mockup**). Tab tingkat atas ditaruh di bawah judul halaman; tab Tarif umum/Per karyawan tetap di dalam tab Tarif gaji seperti sekarang.
- Tab aktif tersimpan di alamat (mis. `?tab=seblak-berkah`) supaya tautan dan tombol Kembali jalan.
- **Pakai ulang, jangan membuat komponen baru:** `Tabs` (`packages/ui`), `TabelCK`, `ProductFilter`, `PilihBulan`, `InputAngka`/`NominalGaji`, `TombolAksi`. Perilaku tab Tarif gaji dan Seblak Berkah tidak berubah (isian, validasi, simpan, koreksi alpa, review voucher, Pengaturan per Outlet).
- Boleh memindahkan berkas atau membuat halaman baru yang menyusun kedua isi itu; pilih yang perubahannya paling kecil dan catat di `DEV-P101.md`.

### 2. Peran dan menu

Sesudah perubahan (lihat gambar "Sidebar · Sesudah" di bagian Mockup):

| Peran | Menu |
|---|---|
| Owner, Manager | HRD > Gaji: Periode gaji, Tunjangan/Penyesuaian (Manager tidak, seperti sekarang), **Komponen Gaji** |
| HRD | sama, dan **tidak ada lagi grup Finance** (sekarang `workspaces.ts` baris 169 menambahkan grup Finance berisi Seblak Berkah) |
| Finance | HRD > Gaji hanya Periode gaji; Finance: Pembayaran Supplier, Laporan Pembayaran, Transfer karyawan. **Tanpa Seblak Berkah dan tanpa Komponen Gaji** |

- Hapus `menuSeblakBerkah` dari grup Finance (`workspaces.ts` baris 57) dan dari `bolehKelolaSeblakBerkah` hapus `finance` (baris 36-37), bila itu hanya melayani layar yang dihapus. **Periksa dulu pemakai lain** `bolehKelolaSeblakBerkah` (`seblak-berkah/page.tsx:109` dan lainnya) sebelum mengubahnya.
- **Finance tetap harus bisa membaca daftar Seblak Berkah per karyawan di Transfer karyawan (tab Seblak Berkah).** Buktikan dengan tes akun Finance. Cabut hanya akses layar dan menu; **jangan membuat migrasi yang mengurangi hak server (RPC/RLS)** kecuali kamu membuktikan perlu, dan bila perlu, berhenti dan tanya Orchestrator di jawaban akhir.
- Owner = superadmin aplikasi: Owner melihat semua menu dan aksi di kedua tab.

### 3. Alamat lama dan tautan

- `/head-office/pengaturan-gaji/` dan `/head-office/seblak-berkah/` diarahkan ke Komponen Gaji (tab yang sesuai), memakai pola pengalih halaman yang sudah ada (contoh `head-office/kompensasi/page.tsx`; aplikasi ini ekspor statis, jadi pengalihan di sisi klien).
- **Cari semua pemakai** alamat dan nama lama (tautan di `pengaturan-jadwal/jam-kerja.tsx:117`, pemberitahuan, Beranda HRD, panduan, tes, design hub) dan perbarui; tulis daftarnya di `DEV-P101.md`.

## Wilayah berkas

`apps/web/app/gaya/workspaces.ts`, `apps/web/app/head-office/pengaturan-gaji/`, `apps/web/app/head-office/seblak-berkah/`, halaman baru `head-office/komponen-gaji/` (bila dipilih), tautan pemakai alamat lama, tes Playwright terkait, `docs/panduan/design-system/` (pola tab dua tingkat), `docs/modul/hrd/DEV-P101.md`, `docs/modul/hrd/QA-P101.md`.

## Di luar lingkup

Aturan hitung gaji dan Seblak Berkah; isi tab Tarif umum, Per karyawan, daftar/riwayat Seblak Berkah; tab Seblak Berkah di Transfer karyawan; halaman Pengaturan Wallet dan menu Kompensasi (tugas P102); migrasi pengurang hak; Production, Staging dan data.

## Dependensi

Menunggu **P97 digabung ke `main`** (berkas `workspaces.ts` sama). P102 juga mengubah `workspaces.ts` (satu baris, hapus menu Kompensasi dari Finance); gabung bergiliran, agent yang digabung belakangan rebase.

## Aturan UI dan Design hub

- Aturan UI tetap berlaku untuk daftar di kedua tab: tabel bersama, pagination hanya bila baris melebihi ukuran halaman terkecil, satu hasil aksi satu pesan, HP melebar ke samping (kolom pertama beku, Status kolom ke-2, Aksi kanan). Tab dua tingkat dan filter di atas tab mengikuti `docs/panduan/design-system/filter-pagination.html#filter-tab`.
- Tangkapan bukti laptop 1280×720 dan HP 360 (terang dan gelap) untuk kedua tab dan menu tiap peran; bukti pagination hanya bila daftar yang dipindah punya pagination (data sintetis 25/26/117).
- Perbarui `docs/panduan/design-system/` di tugas yang sama: catat pola "tab tingkat atas berisi halaman bertab" sebagai draf bila belum ada.
- Tes Playwright yang gagal sebelum perubahan dan lulus sesudahnya: menu per peran (termasuk Finance tanpa Seblak Berkah), pengalihan alamat lama, Finance masih membaca daftar di Transfer karyawan.

## Cara uji Owner

1. Login Owner dan HRD: HRD > Gaji > **Komponen Gaji**. Cek tab **Tarif gaji** (Tarif umum dan Per karyawan masih bisa disimpan) dan tab **Seblak Berkah** (daftar, Pengaturan, riwayat).
2. Login Finance: menu Seblak Berkah dan Komponen Gaji tidak ada; Transfer karyawan > tab Seblak Berkah masih menampilkan daftar per karyawan.
3. Buka alamat lama `/head-office/pengaturan-gaji/` dan `/head-office/seblak-berkah/`: masuk ke Komponen Gaji.
4. Cek di laptop dan HP.

## Mockup

Disetujui Owner 16 Des 2026 (3 A). Data contoh fiktif. Mockup boleh belum 100% pada efek kecil; **kode aktif dan Design hub yang menang bila beda**.

[![Sidebar sesudah](../modul/hrd/referensi-mockup/p101/menu-sesudah-laptop-terang.png)](../modul/hrd/referensi-mockup/p101/menu-sesudah-laptop-terang.png)
[![Tarif umum laptop](../modul/hrd/referensi-mockup/p101/tarif-umum-laptop-terang.png)](../modul/hrd/referensi-mockup/p101/tarif-umum-laptop-terang.png)
[![Per karyawan laptop](../modul/hrd/referensi-mockup/p101/per-karyawan-laptop-terang.png)](../modul/hrd/referensi-mockup/p101/per-karyawan-laptop-terang.png)
[![Seblak Berkah laptop](../modul/hrd/referensi-mockup/p101/seblak-berkah-laptop-terang.png)](../modul/hrd/referensi-mockup/p101/seblak-berkah-laptop-terang.png)
[![Per karyawan HP](../modul/hrd/referensi-mockup/p101/per-karyawan-hp-terang.png)](../modul/hrd/referensi-mockup/p101/per-karyawan-hp-terang.png)
[![Seblak Berkah HP](../modul/hrd/referensi-mockup/p101/seblak-berkah-hp-terang.png)](../modul/hrd/referensi-mockup/p101/seblak-berkah-hp-terang.png)

**File sumber HTML:** [komponen-gaji.html](../modul/hrd/referensi-mockup/p101/komponen-gaji.html) (GitHub hanya menampilkan kode sumbernya; unduh untuk melihat, `?tampilan=tarif|per-karyawan|berkah|menu-sesudah`).

## Selesai bila

Kedua tab berfungsi seperti sebelumnya di menu baru; menu tiap peran sesuai tabel; Finance masih membaca daftar di Transfer karyawan; alamat lama dialihkan dan tidak ada tautan mati; `DEV-P101.md` dan `QA-P101.md` terisi (daftar pemakai alamat lama, bukti per peran dan layar, terbukti vs dugaan); design hub diperbarui; CI cabang hijau; di-push ke `codex/p101`. Menyentuh `apps/`, jadi peninjau kedua wajib sebelum gabung.
