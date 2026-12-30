# QA BUG-99 · Harga Saluran pada Produk Utama, Paket, dan Ekstra

## Perbandingan terhadap mockup ACC

| Bagian | Mockup yang disetujui (`halaman-produk.html`) | Hasil aplikasi (360 dan 1280 px, terang dan gelap) |
|---|---|---|
| Harga Kasir dan sakelar | Harga Kasir di atas, sejajar dengan sakelar dan label **Harga saluran** di kanan sakelar | Sejajar di 1280 px (tinggi keduanya 36 px), label di kanan sakelar (jarak ≤ 20 px), bertumpuk rapi di 360 px |
| Susunan kanal | Tabel berkepala **Saluran** dan **Harga** di bawah Harga Kasir, satu baris per saluran | Tabel `Saluran` dan `Harga` tepat di bawah baris Harga Kasir dengan 5 baris (GrabFood, GoFood, ShopeeFood, QPON, TikTok) |
| Isian kosong | Awalan `Rp` dan petunjuk `Ikuti Kasir` terlihat | Awalan `Rp` tetap tampil di kiri kotak input tanpa bertumpuk dengan `Ikuti Kasir` maupun angka |
| Produk Ekstra | `Nama pilihan`, `Harga Kasir *`, dan sakelar satu baris di laptop; tabel di bawah | `Nama pilihan` lebar terbaca tanpa menumpuk Harga Kasir di 1280 px; bertumpuk bersih di 360 px |

[Tangkapan layar 360 dan 1280 px terang/gelap ketiga form](qa-screenshot/bug-99/):

- `produk-utama-1280-terang.png`, `produk-utama-1280-gelap.png`, `produk-utama-360-terang.png`, `produk-utama-360-gelap.png`
- `produk-paket-1280-terang.png`, `produk-paket-1280-gelap.png`, `produk-paket-360-terang.png`, `produk-paket-360-gelap.png`
- `produk-ekstra-1280-terang.png`, `produk-ekstra-1280-gelap.png`, `produk-ekstra-360-terang.png`, `produk-ekstra-360-gelap.png`

## Hasil skenario lulus

1. **Sakelar On**: lolos — tabel **Saluran** dan **Harga** tampil dengan 5 baris kanal, awalan `Rp` terlihat, dan isian kosong menampilkan `Ikuti Kasir`.
2. **Sakelar Off**: lolos — tabel saluran disembunyikan dan peringatan harga di bawah modal kembali memakai Harga Kasir.
3. **Tata letak Laptop dan HP**: lolos — di 1280 px Harga Kasir sejajar sakelar dan tabel di bawahnya; di 360 px tersusun bertingkat tanpa geser samping (`scrollWidth - innerWidth <= 1`).
4. **Nama pilihan Produk Ekstra**: lolos — kotak `Nama pilihan` tetap lebar (`>= 150 px`) dan tidak bertumpuk dengan `Harga Kasir *` maupun sakelar.
5. **Kosong, 0, isi ulang, Batal, dan simpan**: lolos — nilai bertahan saat Off lalu On; kosong dikirim `null`, `0` dikirim `0`, angka isi ulang dikirim numerik; Batal memunculkan dialog **Buang perubahan?** dan membatalkan editan.
6. **Validasi angka, paste awalan Rp, dan simpan Produk Paket**: lolos — `input.validity.valid === true` pada Harga Kasir dan semua saluran ketiga form, tempel `Rp25.000`, `Rp 25.000`, dan `Rp25000` terformat menjadi `25.000` tanpa awalan `Rp` ganda, tempel teks non-angka atau negatif (`abc`, `-25000`, `Rp -25.000`, `Rp`) ditolak, serta alur Off ke On dan payload simpan Produk Paket mengirim nilai numerik, `0`, dan `null` sesuai isian.
7. **Hak akses peran**: lolos — Purchasing melihat sakelar terkunci serta nilai statis (`Rp25.000`, `Rp0`, `Ikuti Kasir`) tanpa kotak input pada ketiga form; Owner dan Manager dapat menyalakan dan mengubah harga saluran.

## Pemeriksaan lokal

- `pnpm typecheck`: lulus (4 paket).
- `pnpm lint`: lulus (0 galat, 3 peringatan lama di luar wilayah berkas).
- `pnpm test`: lulus (seluruh tes unit repo, ditambah 11 tes di `produk-logika.test.mjs` dan `p181-komponen.test.mjs`).
- `SSN_JALUR=2 pnpm jalur build`: lulus (87 halaman statis).
- Playwright lokal (`tests/p146-produk.spec.ts` dan `tests/p181-harga-saluran.spec.ts` pada `chromium-360`, `chromium-1280`, `webkit-360` dengan `--workers=1`): 63/63 lulus.

## Yang belum teruji

- Perangkat iPhone fisik (Safari iOS asli) dan browser di lingkungan Staging/Production.
- Simpan langsung ke database Staging dengan login Google sungguhan (uji Playwright lokal memakai respons RPC tiruan untuk data Produk).
