# QA P8a · Acuan Produksi

| Kriteria selesai | Hasil dan bukti |
|---|---|
| Pemeriksaan kode | `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan build lokal lolos. Tes unit repo 88 lulus, 2 dilewati oleh suite. |
| Alur dari menu Produksi | `tests/p8a-acuan.spec.ts` lulus 3 skenario di Chromium 360 dan 3 di Chromium 1280. Owner membuka layar dari menu samping, mencari bahan, menyimpan dan membuka kembali satu draf, memeriksa penolakan tanpa alasan atau harga, mengaktifkan versi, melihat riwayat, dan membuat acuan baru setelah cek nama kembar. |
| Peran dan data contoh | Inventory dapat menyimpan draf tanpa HPP, harga bahan, Add cost, atau aksi aktivasi. Jalur Owner menguji layar tanpa permintaan data CK. Supabase jalur 1 menyediakan sesi uji. |
| Ukuran dan aksesibilitas | Pemeriksaan axe dan lebar halaman lolos pada daftar, detail, draf, riwayat, dan dialog utama dalam tema terang serta gelap di kedua ukuran. Di 360 px, tes memastikan kolom pertama tetap terlihat saat tabel daftar digeser dan tombol utama setinggi minimal 44 px. |
| Rumus HPP dan batas resep | Tes murni menguji batch, porsi, kemasan, HPP yang tetap sama saat berat proses berubah, biaya sub-resep, resep berputar, dan kedalaman lebih dari tiga tingkat. |

## Tangkapan layar terang

| Layar | Bukti | Apa yang perlu Owner nilai |
|---|---|---|
| Daftar | [360](qa-screenshot/p8a/360-daftar.png) · [1280](qa-screenshot/p8a/1280-daftar.png) | Ringkasan bahan, status versi, dan kejelasan ikon lihat serta pensil. |
| Detail Aktif | [360](qa-screenshot/p8a/360-detail.png) · [1280](qa-screenshot/p8a/1280-detail.png) | Urutan informasi hasil, bahan, dan HPP saat membaca resep. |
| Draf | [360](qa-screenshot/p8a/360-draf.png) · [1280](qa-screenshot/p8a/1280-draf.png) | Penyuntingan hasil standar, peringatan di atas hasil real awal, dan posisi aksi simpan. |
| Atur bahan dan sub-resep | [360](qa-screenshot/p8a/360-atur-bahan.png) · [1280](qa-screenshot/p8a/1280-atur-bahan.png) | Pencarian dan pemilihan beberapa barang sekaligus. |
| Aktivasi | [360](qa-screenshot/p8a/360-aktivasi.png) · [1280](qa-screenshot/p8a/1280-aktivasi.png) | Alasan perubahan dan akibat aktivasi pada versi sebelumnya. |
| Riwayat | [360](qa-screenshot/p8a/360-riwayat.png) · [1280](qa-screenshot/p8a/1280-riwayat.png) | Kejelasan versi Aktif dan Diganti, masa berlaku, dan alasan. |
| Acuan Baru | [360](qa-screenshot/p8a/360-acuan-baru.png) · [1280](qa-screenshot/p8a/1280-acuan-baru.png) | Isian pembuka sampai terbentuk Draf versi 1. |

Belum diuji di Staging, perangkat fisik, WebKit, atau lewat login Google sungguhan. Kesesuaian angka HPP dengan Excel belum bisa dibuktikan dari angka PRD yang tersedia. Perubahan contoh berlaku selama tab terbuka pada halaman ini.
