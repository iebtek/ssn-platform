# QA-BUG-81

## Kriteria brief

| Kriteria | Hasil | Bukti |
|---|---|---|
| 1. Diperbaiki di komponen bersama | Lolos | Tidak ada lagi `wadahPopup` di layar |
| 2. Daftar tidak terpotong dan tetap di layar pendek | Lolos | Tes mengecek tepi atas dan bawah daftar benar-benar terlihat, juga pada tinggi 420 px |
| 3. Memilih atau menutup daftar tidak menutup popup; Escape bertahap; fokus kembali | Lolos | `tests/bug-81-dropdown-dalam-popup.spec.ts` |
| 4. Dropdown di luar popup tidak berubah | Lolos sebagian | Tes penjaga "Atur Barang" (popup Base UI) dan tes layar terkait; tidak semua dropdown di aplikasi diklik satu per satu |

## Tes

- Sebelum perbaikan: 16 gagal (Lapor kerusakan, Koreksi pengambilan, kategori Dokumen, Pola contoh, masing-masing 4 proyek), 4 lolos (penjaga), 10 dilewati. Cek "fokus pindah ke isian lain" ditambahkan sesudahnya.
- Sesudah perbaikan: `bug-81`, `p97`, `p36` di Chromium dan WebKit, HP dan laptop: 34 lolos, 11 dilewati.
- Klik asli (tanpa `force`) dan keyboard.
- `p97` dan `p36` sekarang memilih nilai lain di popup, bukan hanya membaca nilai awal.
- Tes terkait di HP 360 (15 berkas lama dan `bug-81`), data lokal bersih: 96 lolos, 8 dilewati, 1 gagal. Yang gagal `p14z` Supplier: daftar kosong menampilkan dua tombol "Buat supplier". Tes yang sama lolos saat daftar berisi data.
- Di data lokal lama (sebelum dibersihkan), 7 tes (`p37`, `p38` faktur, `p91` panel, `p14z` stok terbuang) gagal sama persis pada kode asal. Semuanya lolos di data bersih.
- `pnpm typecheck`, `pnpm lint` (3 peringatan lama di berkas referensi), `pnpm build`, `pnpm test` (435 lolos, 2 dilewati): lolos.

## Tangkapan

`qa-screenshot/bug-81/`: empat popup, 360 dan 1280 px, tema terang.

## Koreksi 1

Diuji sesudah `origin/main` (`d296d420`) digabung ke cabang, di data lokal jalur 1.

| Butir | Hasil | Bukti |
|---|---|---|
| 1. Tombol silang lewat `[data-tutup-popup]`, batas ukuran tetap | Lolos | 5 tes "ukuran popup" lolos; hanya cara mengambil tombol silang yang berubah |
| 2. Ketergantungan lain pada urutan anak popup | Tidak ditemukan yang kena | Pencarian di tes, kode, dan CSS; empat berkas tes popup lolos |
| 3. Dua batasan dicatat | Selesai | `DEV-BUG-81.md`, kode tidak diubah |
| 4. Gabung `origin/main` | Selesai | Merge tanpa konflik |

- `bug-80-popup-hapus`, `bug-81`, `p36`, `p97` di `chromium-360`, `chromium-1280`, `webkit-360`, `webkit-1280`: 175 lolos, 17 dilewati, 0 gagal.
- `webkit-1280` adalah proyek sementara yang hanya dipakai untuk uji lokal ini. Config proyek dan CI tidak diubah.
- `pnpm typecheck`, `pnpm lint` (3 peringatan lama), `pnpm build`, `pnpm test`: lolos.
- Belum teruji: CI untuk commit koreksi ini, dan perilaku dua batasan di DEV.

## Belum teruji

- iPhone dan Android asli (termasuk papan ketik layar yang muncul saat popup terbuka).
- Login Google sungguhan di link pratinjau.
- Pembaca layar.
- Tema gelap (warna tidak diubah).
