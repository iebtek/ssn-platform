# Draf spesifikasi · Absen freelance Crew

**Acuan:** `origin/main` pada `2550aa2d`, Hub (`tombol-aksi`, `tabel`, `filter-pagination`, `status`, `Stepper`), dan alur lama Apps Script. HTML ini memakai data sintetis dan tidak merekam absen atau biodata.

## Usulan dan perbedaan dari layar sekarang

- **A** menaruh kartu lebar setelah tabel. **B** memindahkan tombol outline ke kanan judul tabel. **C (rekomendasi)** menaruh pita ajakan sebelum tabel, sehingga Crew menemukan jalur Freelance sebelum mengetik nama. Ketiganya masuk ke dua pilihan yang sama: **Sudah pernah terdaftar** atau **Belum pernah terdaftar**.
- Daftar terdaftar: Nama, Outlet terdaftar, Tanggal daftar, lalu Aksi. Tidak ada kolom/filter Status, Masuk, atau Pulang. Per baris hanya aksi yang sedang tersedia: Masuk **atau** Pulang; baris tanpa aksi bukan undangan untuk membuat shift baru. Pada HP, aksi berupa ikon masuk/keluar dengan label bagi pembaca layar, bukan kolom data absen.
- Nama ganda menampilkan satu galat di dekat isian. **Pilih dari daftar** membuka pencarian dengan nama itu sudah terisi; mencegah Crew mengulang pendaftaran. Daftar kosong dan hasil pencarian kosong memiliki jalan keluar yang berbeda.
- **Catatan keputusan:** referensi Apps Script meminta minimal dua kata, tetapi P105 aktif menerima satu kata (`20261221010500_hrd_freelance_nama_satu_kata.sql`, dipertahankan oleh `20261221010604_hrd_owner_daftar_freelance.sql`). Draf tidak menghidupkan kembali syarat dua kata. Jika bagian referensi lama itu dimaksudkan sebagai perubahan aturan bisnis baru, putuskan terpisah sebelum implementasi.

## Komponen acuan dan bagian yang berbeda dari Hub

- Acuan: `Stepper`, `KembaliInduk`, `TabelCK` + `Table`, `TeksSel` (nama lengkap di tooltip lewat fokus/ketuk), `Input`, `Pilihan`, `AksiBaris`, `Button`/`TombolAksi`. Tabel bergaris horizontal, Nama dan Aksi beku saat digeser, serta tanpa pagination untuk 4 hasil (ambang Hub 25). Status yang masih terlihat di *Pilih teman* milik Crew, bukan pada daftar Freelance.
- **Usulan untuk Hub:** kartu lebar A, pita ajakan C, dan pasangan kartu navigasi besar. B tidak menambah varian komponen. Di tabel Freelance, tidak ada Status di posisi kedua; target ikon dinaikkan dari 32 px di `AksiBaris` saat ini menjadi 36 px pada HP. Teks Masuk/Pulang ditampilkan di laptop, nama aksi tetap tersedia di HP. Petunjuk geser adalah salinan bantu draf.

## Ukuran draf terukur di Chromium

| Elemen | Laptop 1280 | HP 360 | Radius / padding |
|---|---:|---:|---|
| A · Kartu bawah | 960 × 74 px | 328 × 74 px | 12 px / 16 px |
| B · Tombol toolbar | 106 × 36 px | 106 × 36 px | 8 px / 12 px mendatar; teks 13 dan ikon 14 px |
| C · Pita atas | 960 × 58 px | 328 × 58 px | 8 px / 8 px tegak, 12 px mendatar |
| Kartu pilihan terdaftar/baru | 474 × 75 px | 328 × 75 px | 12 px / 16 px; simbol 36 px, judul 15 px |
| Cari | 296 × 36 px | 296 × 36 px | 8 px / 10 px mendatar, teks 13 px |
| Tabel daftar, kepala dan baris | 958 × 40 px | 510 × 40 px di area gulir | Bingkai 8 px; sel 8 px, tepi luar 16 px (HP: kiri 12 px, kanan 6 px) |
| Tombol aksi daftar | 55 × 36 px (Masuk) | 36 × 36 px | 8 px / 6 px mendatar (HP 0); ikon HP 14 px |
| Isian dan pemilih bank | 457 × 36 px | 294 × 36 px | 8 px / 10 px mendatar; teks 14 px |
| Kartu biodata kosong | 960 × 324 px | 328 × 488 px | 12 px / 16 px, `shadow-sm` |
| Batal / lanjut | Tinggi 36 px | Tinggi 36 px | 8 px / 12 px mendatar; teks 13 px |
| Bulatan langkah | 32 × 32 px | 32 × 32 px | 50% / tanpa padding; angka 14 px |

## Titik perubahan bila masuk brief implementasi

- `apps/web/app/_hrd/absensi/teman.tsx`: penempatan pintu masuk. `apps/web/app/outlet/freelance/page.tsx`: dua jalur, tabel serta kaitan kembali/pencarian. `apps/web/app/outlet/freelance/formulir.tsx`: jalan keluar saat nama ganda, tanpa mengganti aturan nomor ganda atau validasi P105. Aksi dan selfie memakai alur `shift.tsx` dan antrean yang sudah ada.
- **Pemisahan data, bukan sekadar tampilan:** `outlet/freelance/data.ts` sekarang membaca `hrd_cari_freelance`, yang pada migrasi `20261221010603_hrd_owner_absen_dan_antrean.sql` masih mengirim `status`, `masuk`, dan `pulang`. Jika aturan baru membatasi data itu ke Head Office, cek kontrak data Crew dan pemakai RPC; cukup kirim identitas serta metadata yang dibutuhkan untuk aksi sah, jangan hanya menyembunyikan kolom. Jangan menghapus akses yang sudah berlaku untuk Owner/HRD di Head Office (`head-office/freelance/page.tsx`).

**Bukti:** PNG `bukti/freelance-*` (1280×720, HP 360×800, terang/gelap), termasuk tiga posisi, dua jalur, daftar terisi/kosong/tanpa hasil, bank, dan galat ganda. Emulasi memeriksa kolom beku, fokus nama panjang, Escape pemilih bank dan jalan keluar nama ganda. Belum membuktikan HP asli, kamera, jaringan, hak akses, deduplikasi server, maupun alur absen penuh.
