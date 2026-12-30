# QA BUG-91–93 · Faktur Outlet

## Perbandingan visual terhadap a0b878ed

| Temuan | Sebelum | Hasil koreksi pada 360 dan 1280 px |
|---|---|---|
| 4 · Galat | Pesan panjang bisa membungkus, tetapi di laptop hanya memakai kolom total | Satu pesan selebar bilah di atas total dan aksi. Pesan panjang terbaca. |
| 5 · Foto kosong | Tombol **Buka kamera** dan **Pilih foto barang** dapat turun ke baris berikutnya | **Kamera** dan **Pilih foto** sejajar sama lebar. **Kamera** mengikuti klarifikasi PM atas tabel ACC. |
| 6 · Foto terisi | Pratinjau di atas kontrol yang bisa membungkus dengan label panjang | Pratinjau dan hapus di atas **Ganti**, **Kamera**, dan **Galeri** yang sejajar saat ada satu foto. |

Acuan dan aplikasi dibandingkan berdampingan secara lokal. Acuan mencontohkan panel foto sempit. Di laptop, panel aplikasi mengikuti lebar kolom form. [Tangkapan sintetis aplikasi, terang dan gelap](qa-screenshot/bug-91-93/).

## Bukti perilaku

- Validasi final menampilkan satu galat di bilah. Dua klik simpan menghasilkan satu kiriman selama aksi berlangsung. Gagal simpan mempertahankan jumlah dan simpan ulang memakai ID permintaan yang sama.
- Tes mengukur posisi, lebar, dan keterbacaan label tombol foto kosong dan terisi. Tes juga mengirim kejadian batal dari pemilih, menambah foto, dan menghapusnya sampai kosong.
- Kegagalan unggah yang disimulasikan pada berkas kedua dapat dicoba ulang dengan satu tambahan kiriman. Foto lama tetap terlihat saat penggantian gagal, lalu jalur gambar berubah setelah penggantian berhasil.
- Finance dapat membuka foto di detail tanpa kontrol unggah atau hapus. Tes SQL yang ada memeriksa izin database dan pengulangan ID permintaan simpan.

## Pemeriksaan

- `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan build dengan konfigurasi lokal lulus. Lint mencatat tiga peringatan lama.
- Supabase lokal, 122 berkas SQL dan 4.955 pemeriksaan lulus.
- Chromium 360/1280 menggunakan data sintetis dan respons unggah serta simpan tiruan.

Belum diuji dengan pemilih OS atau kamera fisik, iPhone asli, Staging, AI sungguhan, atau respons unggah yang hilang sesudah server menerima foto.
