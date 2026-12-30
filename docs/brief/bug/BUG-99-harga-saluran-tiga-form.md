# BUG-99 · Harga Saluran pada Produk Utama, Paket, dan Ekstra

**Tujuan:** menyelaraskan tampilan Harga Saluran dengan mockup yang disetujui pada tiga form Produk, tanpa mengubah hitungan, penyimpanan, arti kosong dan 0, atau hak akses.

**Lingkup:** Produk Utama, Produk Paket, dan setiap pilihan Produk Ekstra, saat sakelar On dan Off, di HP dan laptop, tema terang dan gelap, serta mode baca-saja.

**Tidak termasuk:** hitungan, penyimpanan, RPC, migrasi, hak akses, transaksi Kasir, dan pencarian dropdown (P181-D).

## Wilayah berkas
- `apps/web/app/outlet/_produk/harga-saluran.tsx`
- Bagian Harga Saluran di `apps/web/app/outlet/{produk-utama,produk-paket,produk-ekstra}/form.tsx`
- Tes terkait di `tests/p146-produk.spec.ts`, Design Hub, dan DEV/QA BUG-99
- Jangan mengubah `apps/web/app/central-kitchen/_bersama/pilihan.tsx` atau `apps/web/app/outlet/_produk/kategori-satuan.tsx`. Keduanya wilayah P181-D.

## Beda yang harus diperbaiki
| Bagian | Mockup yang disetujui | Aplikasi sekarang |
|---|---|---|
| Harga Kasir dan sakelar | Harga Kasir di atas, sejajar dengan sakelar dan labelnya | Harga Kasir turun sejajar kanal; label dan sakelar berjauhan |
| Susunan kanal | Tabel Saluran dan Harga di bawah Harga Kasir, satu baris per saluran | Kisi dua kolom di samping Harga Kasir, tanpa kepala tabel |
| Isian kosong | Awalan Rp dan petunjuk Ikuti Kasir terlihat | Awalan Rp tidak terlihat |

## Skenario lulus
1. On menampilkan tabel Saluran dan Harga, satu baris per kanal, awalan Rp, dan Ikuti Kasir untuk isian kosong.
2. Off menyembunyikan tabel dan memakai Harga Kasir.
3. Laptop: Harga Kasir sejajar sakelar, tabel di bawahnya. HP: susunan bertingkat sesuai mockup, tanpa geser samping di 360 px.
4. Nama pilihan Ekstra tetap terbaca dan tidak bertumpuk dengan Harga Kasir.
5. Kosong, 0, isi ulang, Batal, dan hasil simpan tetap sama seperti sebelumnya.
6. Purchasing hanya bisa membaca. Owner dan Manager bisa mengubah.

## Pembuktian
- Tangkapan 360 dan 1280 px, terang dan gelap, untuk ketiga form, disandingkan dengan mockup.
- Tes layar harus lulus di laptop sebelum push. Bila lingkungan tidak bisa dipakai, jangan push dan laporkan galat persisnya.
- Bila mockup dan aturan UI bentrok, berhenti dan tanya Orchestrator.
