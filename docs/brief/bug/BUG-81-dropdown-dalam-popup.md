# BUG-81 · Pilihan dropdown di dalam popup tidak bisa diklik

**Tujuan:** pengguna bisa mengganti pilihan dropdown di popup, di laptop dan HP.

Status: peluncuran mengikuti kartu di papan; butuh **LOCK BUG-81**. Tanpa Production.

## Cara melihat
1. Buka Crew, Lapor kerusakan, tombol Lapor kerusakan.
2. Buka **Lokasi kerusakan**, klik **Kendaraan**. Nilainya tetap **Outlet**.

Terbukti 24 Des 2026 pada aplikasi yang dijalankan lokal dengan data buatan, Chrome 1280 dan 360 px. Klik jatuh ke elemen di belakang daftar pilihan.

## Tangkapan
![Daftar terbuka di popup Lapor kerusakan](../../modul/ui/referensi-bug81/dropdown-terbuka.png)

## Penyebab
`Dialog` dari `@ssn/ui` (Radix) mematikan klik di luar isinya. Daftar dari `Pilihan` (Base UI) dipasang di luar popup, jadi ikut mati. `Pilihan` sudah punya `wadahPopup` untuk ini, tetapi hanya dipakai di `head-office/verifikasi-pengajuan/page.tsx`.

## Layar terdampak
| Layar | Isian | Bukti |
|---|---|---|
| Crew, Lapor kerusakan (`outlet/lapor-kerusakan/page.tsx`) | Outlet, Lokasi kerusakan | Terbukti di layar (Lokasi) |
| Checkpoint, Koreksi pengambilan (`head-office/ambil-barang/layar.tsx`) | Status akhir | Dari kode dan halaman uji |
| Dokumen, kategori (`head-office/dokumen/kategori.tsx`) | Langkah onboarding | Dari kode |

Periksa juga semua popup `@ssn/ui` lain yang memuat komponen Base UI lewat komponen anak (dropdown, pemilih tanggal, saringan), termasuk `central-kitchen/faktur-pembelian/pengambilan.tsx`.

## Hasil diminta
1. Perbaiki di komponen bersama supaya dropdown di dalam popup otomatis benar tanpa tiap layar mengingat `wadahPopup`. Bila tidak aman, jelaskan alasannya lalu perbaiki per layar.
2. Daftar tidak terpotong oleh popup yang bergulir dan tetap di dalam layar pendek.
3. Memilih atau menutup daftar tidak menutup popup. Escape menutup daftar dulu, baru popup. Fokus kembali ke dropdown.
4. Dropdown di luar popup tidak berubah.

## Tes
- Tes yang gagal sebelum perbaikan: klik asli (tanpa `force`) pada pilihan di ketiga layar, laptop dan HP, Chromium dan WebKit, lalu nilainya berubah. Keyboard juga.
- Tes lama yang hanya memeriksa nilai awal dropdown di popup dilengkapi dengan memilih nilai lain.

## Laporan
Daftar popup yang diperiksa, layar yang ternyata ikut kena, tes, dan yang belum teruji.
