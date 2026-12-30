# DEV BUG-99 · Harga Saluran pada Produk Utama, Paket, dan Ekstra

## Ringkasan perubahan

- Memperbarui `apps/web/app/outlet/_produk/harga-saluran.tsx` agar menyatukan baris **Harga Kasir *** sejajar dengan sakelar dan label **Harga saluran** (di kanan sakelar, jarak rapat) pada laptop, lalu bertumpuk vertikal pada HP 360 px.
- Mengganti kisi dua kolom saluran menjadi tabel bersama (`Table` dari `_bersama/tabel-dasar.tsx`) dengan kepala **Saluran** dan **Harga** tepat di bawah baris Harga Kasir, satu baris per kanal (GrabFood, GoFood, ShopeeFood, QPON, TikTok).
- Menambahkan `IsianRupiah` berbasis `InputAngka` agar awalan `Rp` selalu terlihat termasuk saat isian kosong (berdampingan dengan petunjuk `Ikuti Kasir`), sambil mempertahankan format ribuan Indonesia, validasi desimal, serta perilaku kosong (`null`) dan `0` (gratis).
- Memperbaiki regex validasi angka di `IsianRupiah` menjadi `/^\d+(\.\d*)?$/` (selaras dengan `central-kitchen/bahan-baku/angka.tsx`) agar input angka valid menandai `validity.valid === true`.
- Menambahkan penanganan `onPaste` pada `InputAngka` di dalam `IsianRupiah` agar tempel teks berawalan `Rp` (`Rp25000`, `Rp25.000`, `Rp 25.000`) dibersihkan dari awalan `Rp` dan spasi tepi, lalu diformat serta disimpan lewat `formatIsianAngka(..., { desimal: 2 })` tanpa menampilkan awalan `Rp` ganda sambil tetap menolak teks non-angka atau negatif.
- Menyelaraskan bagian Harga Saluran di `produk-utama/form.tsx`, `produk-paket/form.tsx`, dan `produk-ekstra/form.tsx`. Pada Produk Ekstra, `Nama pilihan` dilewatkan lewat prop `sebelum` sehingga tetap sejajar dan terbaca di kiri Harga Kasir pada laptop serta bertumpuk di HP.
- Memperbarui bagian `#harga-saluran` di `docs/panduan/design-system/index.html` agar selaras dengan tata letak tabel, posisi sakelar, dan awalan `Rp`.
- Menambahkan pengujian tata letak, validitas `input.validity.valid`, tempel awalan `Rp` dan penolakan teks non-angka/negatif, alur Off ke On dan payload simpan pada Produk Utama serta Produk Paket, alur kosong/0/isi ulang/Batal/Simpan, dan hak peran (Owner, Manager, Purchasing) di `tests/p146-produk.spec.ts`.

## Pola yang ditiru

- Tabel putih di dalam kartu formulir mengikuti `apps/web/app/outlet/_produk/modal-outlet.tsx` (`Table` bersama dengan `tabelPutih`).
- Awalan `Rp` tetap di kiri `InputAngka` mengikuti pola overlay `Rp` pada `apps/web/app/outlet/faktur-pembelian/cek-harga.tsx`.
- Susunan baris atas, urutan sakelar-label, dan tabel dua kolom mengikuti mockup ACC `halaman-produk.html` pada rujukan P181.

## Sisa untuk PM

- `apps/web/app/central-kitchen/_bersama/pilihan.tsx` dan `apps/web/app/outlet/_produk/kategori-satuan.tsx` tetap berada di wilayah P181-D.
- Pengujian lintas perangkat fisik dan lingkungan Staging dicatat di [QA-BUG-99.md](QA-BUG-99.md).
