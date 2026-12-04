# P14t: komponen Bilah aksi HP (acuan design system)

> Dibuat PM 4 Des 2026 atas feedback owner (uji Staging) + keputusan owner 1 Ya, 2 Ya, 3 Ya, 4 Ya. Hanya ke Staging.
> Acuan gambar: `docs/modul/produksi-ck/referensi-bilah-aksi-hp/` (`benar-faktur-dua-sekunder.png` = benar; `salah-po-cetak-sendirian.png`, `salah-bahan-baku-batal-sendirian.png` = salah).

## Masalah
Bilah tombol bawah di HP (sticky, di bawah form/detail) ditulis terpisah di beberapa tempat (`purchase-order/isian-pembelian.tsx`, `inventori-stok/tampilan.tsx`, `_bersama/dua-kolom.tsx`, `_bersama/kelas-tabel.ts`, `gaya/invoice.tsx`, dan lainnya yang ditemukan). Akibatnya ada tombol setengah lebar yang sendirian (Cetak di PO, Batal di Bahan Baku).

## Aturan (berlaku di layar < `sm`; laptop tidak berubah)
1. Baris ringkasan (mis. "Total pesanan Rp…") tetap di atas tombol.
2. **Tombol sekunder berpasangan dalam satu baris (2 kolom), tombol utama selebar penuh di baris paling bawah.**
3. Jumlah sekunder:
   - 0 → hanya utama, penuh.
   - **1 sekunder + utama → sebaris, masing-masing setengah** (mis. Batal | Simpan).
   - 2 → satu baris berdua, utama penuh di bawah (pola Faktur, sudah benar).
   - 3 atau lebih → dua sekunder terpenting sebaris, sisanya masuk tombol **"⋯ Lainnya"** (DropdownMenu shadcn yang ada) sebagai item; bila "Lainnya" membuat jumlah ganjil, ia ikut berpasangan.
   - Tanpa utama: sekunder berpasangan; satu sekunder sendirian = penuh.
4. **Tidak pernah ada tombol setengah lebar sendirian.**
5. **Void** (dan aksi merusak lain: Hapus Draf) di HP selalu masuk "⋯ Lainnya", tampil merah di menu dan tetap memakai dialog konfirmasi yang ada. Di laptop posisinya tidak berubah.
6. Tinggi tombol, jarak, padding, `safe-area-inset-bottom`, garis atas, latar mengikuti kelas yang ada sekarang (jangan mengubah tampilan selain susunan).

## Lingkup
1. Komponen bersama baru di `apps/web/app/central-kitchen/_bersama/` (nama bebas, mis. `bilah-aksi.tsx`) dengan masukan: ringkasan (opsional), daftar sekunder (urut prioritas, penanda `merusak`), utama (opsional). Komponen yang menyusun sesuai aturan; halaman tidak menyusun sendiri.
2. **Semua** bilah bawah HP di aplikasi memakai komponen ini: PO (buat/ubah/detail), Faktur (buat/ubah/detail), Bahan Baku, Supplier, Pembeli, Stok Opname, Stok Terbuang, Inventori Stok, Acuan Produksi/Packing, Rencana, Log Produksi, Harga Produk, Penjualan, dan halaman lain yang ditemukan lewat pencarian kelas `sticky bottom-0`.
3. Tulis aturan di `AGENTS.md` bagian design system: "Bilah aksi HP hanya lewat komponen bersama; aturan susun …" (ringkas, 5–6 baris).

## Uji
- Tes penjaga statis: tidak ada bilah `sticky bottom-0` berisi tombol di luar komponen bersama.
- Playwright 360 (Chromium + WebKit): untuk tiap halaman di atas, buka keadaan yang punya bilah, ukur bahwa tidak ada tombol yang lebarnya ≈ setengah tanpa pasangan sebaris; Void PO hanya ada di "⋯ Lainnya" di 360 dan tetap langsung di 1280.
- Regresi spes PO, Faktur, Bahan Baku, Opname, Terbuang, Penjualan.
- **Tangkapan sebelum/sesudah** bilah bawah tiap halaman di 360 → `docs/modul/produksi-ck/qa-screenshot/p14t/`.

## Kriteria selesai
Semua uji lulus, typecheck/lint/build, `docs/modul/produksi-ck/DEV-P14t.md` (+ daftar halaman yang dialihkan, "Sisa untuk PM") dan `QA-P14t.md`. Commit, push `codex/p14t`, lapor singkat, berhenti.
