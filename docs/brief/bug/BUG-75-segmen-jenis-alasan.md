# BUG-75 · Pilihan besar (Jenis) dan segmen kecil (Alasan): bentuk dan warna baru sebagai acuan Hub

**Status:** Draf · belum Lock (18 Des 2026). **Modul:** UI lintas modul. **Asal:** temuan uji P123 (#574, #576, #577, #583).

**Tujuan:** pilihan besar berjudul/keterangan terlihat berbeda dari segmen kecil; hitam hanya untuk segmen kecil, dan keduanya menjadi acuan baku Hub (`/ui-spec`).

## Temuan Owner
"Kok jadi hitam begini? Hitam hanya untuk opsi menu kecil; menu besar harusnya beda UI." Redesain warna untuk tombol besar (Jenis) dan tab switch kecil (Alasan), lalu jadikan acuan.

## Tangkapan
![Perizinan baru: kartu Jenis hitam, tinggi kartu tidak sama](../../modul/ui/referensi-kumpulan-bug/batch-18des/ui-583-jenis-alasan.png)

## Keputusan Owner (4 A, 18 Des 2026)
Konsep **A**:
- **Kartu Jenis (pilihan besar):** rona `primary` 6%, garis 2 px dan tanda centang `action-primary`, judul `foreground`; **tinggi ketiga kartu sama** (minimal 72 px, terukur 76 px), radius 8, padding 10/12 px, judul 14/20, keterangan 12/16, jarak antar kartu 8 px.
- **Segmen kecil (Alasan):** terpilih hitam/terang terbalik (`foreground`/`background`), rel `muted`, tinggi opsi 36 px (rel 44 px), radius opsi 6 / rel 8, padding opsi 12 px, teks 13, tanda centang 12 px, jarak antar opsi 4 px.
- Terkunci tetap terbaca (tidak dipudarkan dengan opacity), berlabel Terkunci. Pilihan terbaca dari warna **dan** tanda centang. Fokus: outline 2 px offset 2 px. Kontras teks terendah terukur 5,20:1.
Tabel ukuran dan kontras lengkap ada di catatan mockup.

## Acuan kode (`origin/main` 2550aa2d)
- `packages/ui/src/components/toggle-group.tsx:72` (`data-[state=on]:bg-foreground data-[state=on]:text-background` dari P123).
- `apps/web/app/outlet/pengajuan-saya/formulir.tsx:120-130` (kartu Jenis, override lokal P123 `data-[state=on]:border-foreground`, `group/jenis`), 134-137 (Alasan).
- Pemakai ToggleGroup lain yang ikut berubah (segmen kecil): Pengambilan barang Otomatis/Manual dan Jadwalkan ulang, Jadwal pola, Checkpoint, Laporan Checkpoint, Seblak Berkah, Tunjangan, Absen pulang cepat, Dokumen Berlaku untuk, Supplier Termin pembayaran, Maintenance Pelaksana. Audit `git grep ToggleGroupItem`; cari juga kartu besar lain yang perlu varian kartu.
- Hub: `docs/panduan/design-system/index.html#toggle-group`, `ds.css` (P123).
- Tes: `tests/p123-segmen-terpilih.spec.ts` (perlu diperbarui untuk bentuk baru).

## Hasil diminta
Pisahkan varian **kartu pilihan** dan **segmen kecil** dengan satu sumber komponen bersama (jangan menumpuk override lokal; hapus override P123 di `formulir.tsx`). Terapkan di Perizinan baru dan Banding (Jenis) serta semua segmen kecil. Perbarui Hub `#toggle-group`: kedua varian, ukuran baku, keadaan, kontras, dan pemakai (Hub = aplikasi).

## Tidak termasuk
Mengganti tab garis bawah, mengubah perilaku pilihan atau aturan Jenis/Alasan, mengubah daftar opsi.

## Cara uji Owner
Menu Perizinan baru dan Banding: tiga kartu Jenis sama tinggi dan rona bata saat terpilih, Alasan tetap hitam. Cek juga Pengambilan barang, Jadwal pola, Tunjangan, Absen pulang cepat: segmen kecil hitam dengan tanda centang. Terang dan gelap, HP 360 dan laptop.

## Mockup
Disetujui: [`mockup-segmen-jenis-alasan.html`](../../modul/ui/referensi-mockup/batch-18des/draf/mockup-segmen-jenis-alasan.html) konsep A, catatan [`-catatan.md`](../../modul/ui/referensi-mockup/batch-18des/draf/mockup-segmen-jenis-alasan-catatan.md).
![Tiga konsep laptop, A disetujui](../../modul/ui/referensi-mockup/batch-18des/draf/bukti/segmen-pilihan-1280-terang.png)
![Konsep A HP](../../modul/ui/referensi-mockup/batch-18des/draf/bukti/segmen-pilihan-360-terang.png)
![Tema gelap](../../modul/ui/referensi-mockup/batch-18des/draf/bukti/segmen-pilihan-1280-gelap.png)
![Terkunci](../../modul/ui/referensi-mockup/batch-18des/draf/bukti/segmen-terkunci-1280-terang.png)

## Dependensi dan bukti
Komponen bersama: bukti per pemakai (inventarisasi lengkap), 1280×720 dan 360×800, terang/gelap, kontras diukur ulang. Tes Playwright diperbarui, gagal sebelum perbaikan, lulus sesudahnya.
