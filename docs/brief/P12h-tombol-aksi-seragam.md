# P12h: tombol aksi seragam (ikon, warna, urutan) di semua menu CK

> Dibuat PM 2 Des 2026 (owner grilling Q1–Q13 = 1 A, mockup 1 A). Untuk C#1. Dimulai **setelah P12g masuk `main`**. Cabang `codex/p12h` dari `origin/main`. Keputusan: PRD 205.

## Acuan (wajib dibuka dulu)
- `docs/modul/produksi-ck/referensi-tombol/mockup/Aturan-Tombol.dc.html`: daftar ikon per aksi + contoh bilah bawah tiap menu. **Ini aturan utamanya.**
- `referensi-tombol/mockup/Daftar-Laptop.dc.html`, `Detail-Laptop.dc.html`, `Detail-HP.dc.html`: Penjualan (menu ⋯ dengan Kirim ke WA, tombol bawah laptop dan HP).
- `referensi-tombol/uji-owner-*.png`: temuan owner (menu ⋯ tanpa WA, tombol dobel atas/bawah).
- Gaya merah lembut yang ditiru: tombol Void `log-produksi/form-log.tsx` (kelas `border-destructive/35 … hover:bg-destructive/10`).

## Lingkup
1. **Satu sumber aturan**: buat komponen/kelas bersama di `_bersama/` (mis. `TombolAksi` atau peta `ikonAksi` + kelas `tombolBahaya`) lalu pakai di semua menu. Jangan menyalin kelas per layar.
2. **Halaman detail** PO, Faktur, Penjualan, Stok Opname, Stok Terbuang, Log Produksi, Rencana, Acuan Produksi, Acuan Packing:
   - Hapus `TindakanCetak` ("⋯ Tindakan"); Cetak dan Kirim ke WA jadi tombol terpisah di **bilah bawah**. Tidak ada tombol aksi di atas (termasuk Cetak peran baca-saja Acuan Packing). Dialog Kirim ke WA (`dialog-kirim-wa.tsx`, pilihan lampiran Nota/Surat Jalan) tidak berubah, hanya pemicunya.
   - Urutan kiri → kanan: berbahaya (Void/Hapus, merah lembut) · pendukung (bingkai) · utama (merah) paling kanan. Contoh tiap status ada di papan Aturan-Tombol.
   - Cetak = tombol utama bila tidak ada aksi utama lain (Penjualan Final, Faktur/Opname/Terbuang Final, Log selesai, Void); berbingkai bila ada (PO Final + Buat Faktur Pembelian, Draf + Simpan Final).
   - HP: grid 2 kolom, tombol utama selebar layar di baris terakhir (lihat `Detail-HP`). Tinggi tetap `tombolUtamaHP`.
   - Hapus di mode ubah hanya bila draf sudah tersimpan (seragamkan Acuan Packing).
3. **Ikon tetap per aksi** (lucide): Void `Ban`, Hapus `Trash2`, Ubah `Pencil`, Cetak/Cetak kartu resep `Printer`, Kirim ke WA `MessageCircle`, Simpan Draf `Save`, Simpan Final/Simpan/Aktifkan/Aktifkan versi/Selesaikan Log/Simpan hasil masak/Simpan packing `Check`, Buat dokumen/Tambah/Atur Barang `Plus`, Buat Faktur Pembelian `Receipt`, Import `Upload`, Lihat detail `Eye`, Kolom `Settings2` (ganti `SlidersHorizontal` di Inventori Stok). Batal tanpa ikon.
4. **Menu ⋯ daftar** (`AksiBaris` dropdown, daftar PO, `Aksi` Opname) menampilkan ikon di depan label. **Kirim ke WA** ditambah di menu ⋯ daftar Penjualan (Final) dan PO (baris yang punya Cetak), membuka dialog yang sama dengan detail (data dimuat penuh dulu, seperti Cetak dari daftar).
5. **Kirim ke WA hanya di PO, Penjualan, Rencana.** Faktur/Opname/Terbuang/Log tidak ditambah.
6. **Label**: tombol final dokumen "Simpan Final" (PO, Faktur, Penjualan, Opname, Terbuang; Penjualan sekarang "Final"); kepala daftar dokumen "Buat dokumen" (PO/Faktur, Penjualan, Opname, Terbuang); data induk tetap "Buat/Tambah <nama>". Dialog konfirmasi: "Void dokumen" dan "Ya, hapus" (Log/Rencana tetap "Void Log"/"Void Rencana"). "Impor" → "Import" bila belum oleh P12d.
7. Hapus kode mati `_bersama/dokumen.tsx` (FormDokumen/DaftarDokumen tidak diimpor) bila memang tidak dipakai.

## Batas
- Tanpa perubahan database dan hak akses: tombol yang tampil per peran/status tetap sama, hanya posisi, ikon, gaya, label.
- Isi dialog (Cetak, Kirim ke WA, Void, Hapus) tidak berubah selain label tombol konfirmasi.

## Uji
- Tes penjaga statis: tidak ada lagi `TindakanCetak`/"Tindakan" di halaman detail; tombol Void/Hapus memakai kelas bersama; tiap aksi di peta ikon.
- Perbarui tes lama yang mencari menu "Tindakan" atau label lama ("Final", "Void Dokumen", "Ya, Hapus").
- Playwright terkait (Chromium 360/1280, WebKit 360): Penjualan Final detail (Void · Kirim ke WA · Cetak, tanpa tombol atas) dan menu ⋯ daftar memuat Kirim ke WA; PO Final; Draf mode lihat/ubah; Log selesai; Acuan Packing baca-saja; regresi Cetak Nota A4/Surat Jalan dan dialog WA.
- Tangkapan laptop + HP tiap menu di `docs/modul/produksi-ck/qa-screenshot/p12h/`, bersebelahan dengan papan Aturan-Tombol.
- Hanya tes terkait di laptop; suite penuh di CI.

## Kriteria selesai
- Semua uji lulus, `DEV-P12h.md` (daftar layar yang tersentuh) dan `QA-P12h.md`. Commit, push `codex/p12h`, lapor singkat, berhenti.
