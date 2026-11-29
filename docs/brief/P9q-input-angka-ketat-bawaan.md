# P9q — `InputAngka` ketat sebagai bawaan: semua menu CK ikut beres

> Dibuat PM 30 Nov 2026. Lanjutan temuan P9p (`docs/modul/produksi-ck/QA-P9p.md`, bagian "Sisa untuk PM"). Owner: "pastikan tidak kejadian di menu-menu lainnya". Untuk **C#1**, cabang `codex/p9q` (`.worktrees/p3`, jalur 1). Buat dari `origin/codex/p9o`, lalu gabungkan `origin/codex/p9p` ke cabang itu. P9o dan P9p sedang menunggu digabung ke main; setelah keduanya masuk, cabang ini tinggal disamakan dengan `origin/main`.

## Gejala (hasil P9p, 19 dari 25 isian)
Tes P9p mengetik langsung di browser, di 9 menu CK:
- **Huruf, spasi, dan tempelan "12a" masuk** ke Purchase Order (Jumlah, Harga satuan), Faktur (Diterima, Harga Beli, Total), Stok Opname (Jumlah fisik), dan Stok Terbuang (Jumlah).
- **Tanda minus tampil** di Bahan Baku (Harga beli, Konversi, Min), PO, Faktur, Opname, Terbuang, Penjualan ke Outlet (Jumlah, Harga Jual), dan Harga Produk (Harga Jual).
- **Koma bisa diketik di isian bilangan bulat** ("12,") di Rencana Produksi (Batch, Jumlah botol) dan Log Produksi (Batch masak, Dipacking, Tidak lolos QC).

Tabel lengkap per isian dan lokasi kodenya ada di QA-P9p.

## Akar masalah (sudah dicek PM)
Semua isian itu **sudah memakai `InputAngka`**, tetapi komponennya longgar secara bawaan.
1. Tanpa prop `ketat`, `_bersama/input-angka.tsx` meneruskan teks mentah ke `ubah()` saat `formatIsianAngka` menolaknya, sehingga huruf tetap tampil. Pemakai ini tidak memasang `ketat`: `purchase-order/pembelian.tsx`, `stok-opname/layar.tsx`, dan `_bersama/isian.tsx`.
2. `formatIsianAngka` selalu menerima tanda minus (`^[-−]?`), jadi `ketat` pun tidak menolaknya.
3. Dengan `desimal={0}`, koma tanpa angka di belakangnya ("12,") lolos, karena panjang pecahan 0 dianggap tidak melebihi 0.
4. P9o menambal ini di Acuan saja, lewat prop baru `nonNegatif`. Perilaku yang benar seharusnya menjadi bawaan, supaya pemakai baru tidak perlu ingat memasang prop.

## Lingkup
1. **Balik bawaan `InputAngka`: ketat dan tidak negatif, tanpa perlu prop.**
   - Huruf, spasi, dan simbol lain ditolak: ketukan tidak mengubah isi isian, termasuk saat teks ditempel. Jalur longgar `if (!ketat) ubah(input.value…)` dihapus.
   - Tanda minus ditolak secara bawaan. Sediakan prop `bolehNegatif` untuk isian yang memang boleh negatif. Saat ini **tidak ada** pemakainya (QA-P9p menyatakan tidak ada isian yang boleh negatif), jadi cukup diuji di unit test.
   - Dengan `desimal={0}`, koma ditolak.
   - Hapus prop `ketat` dan `nonNegatif` dari semua pemanggil, karena keduanya kini bawaan. Awalan "Rp" pada isian `uang` tetap bekerja.
   - Ubahan boleh ada di `input-angka.tsx`, `format-isian-angka.ts`, atau keduanya. Pilih yang paling sederhana dan jelaskan di DEV.
2. **Pertahankan pesan isian yang sudah ada.**
   - `bahan-baku/angka.tsx` punya validasi untuk nilai negatif (`setCustomValidity`). Setelah minus ditolak dari awal, validasi itu boleh disederhanakan, tetapi pesan "wajib diisi" untuk isian kosong tetap ada.
   - Cek setiap pemanggil yang sebelumnya bergantung pada teks mentah tidak sah, misalnya untuk menampilkan galat. Pastikan perilakunya tetap masuk akal. Daftar pemanggil dan hasil ceknya ditulis di DEV.
3. **Tes**:
   - **Unit** di `format-isian-angka.test.mjs` atau unit `InputAngka`: huruf, spasi, dan "12a" ditolak; minus ditolak tanpa `bolehNegatif` dan diterima dengan `bolehNegatif`; `desimal=0` menolak koma; "Rp" tetap bekerja.
   - **Playwright P9p**, `tests/isian-angka-semua-menu.spec.ts`: ubah semua `test.fail` menjadi tes biasa yang **lulus**. Aktifkan juga baris Acuan Produksi dan Acuan Packing yang masih `test.fixme`. Targetnya 25 isian ditambah Acuan, semuanya lulus di Chromium 360 dan 1280.
   - **Regresi**: `p9o-isian-angka-acuan.spec.ts`, `p8e3-isian-beranda.spec.ts`, dan spec PO/Faktur/Opname/Rencana/Log/Penjualan yang ada tetap lulus.
   - Tes penjaga P9o, `isian-angka-satu-pintu.test.mjs`, tetap lulus. Tambahkan pemeriksaan bahwa prop `ketat` dan `nonNegatif` tidak dipakai lagi di mana pun.

## Di luar lingkup
- Jangan ubah tata letak, lebar isian, atau teks label.
- Jangan ubah aturan simpan di database.

## Wilayah berkas
- Komponen: `_bersama/input-angka.tsx`, `_bersama/format-isian-angka.ts` beserta tesnya.
- Pemanggil yang memakai `ketat`/`nonNegatif` atau bergantung pada teks mentah: `bahan-baku/angka.tsx`, `bahan-baku/jadwal.tsx`, `rencana-produksi/tampilan.tsx`, `acuan-produksi/form.tsx`, `purchase-order/pembelian.tsx`, `stok-opname/layar.tsx`, `_bersama/isian.tsx`.
- Tes: `apps/web/isian-angka-satu-pintu.test.mjs`, `tests/isian-angka-semua-menu.spec.ts`.
- Dokumen: `docs/modul/produksi-ck/DEV-P9q.md`, `QA-P9q.md`.

## Kriteria selesai
- Ke-19 temuan QA-P9p tidak bisa diulang, dan semua baris tes P9p lulus tanpa `test.fail` atau `test.fixme`.
- Typecheck, lint, unit, build, dan regresi di atas lolos di Chromium 360/1280.
- DEV memuat bagian "Sisa untuk PM". Isinya kosong bila memang tidak ada sisa.
- Commit, push, lapor singkat: daftar menu yang beres dan sisa bila ada. Lalu berhenti.
