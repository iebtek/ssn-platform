# QA-BUG-80

## Kriteria

| Kriteria | Hasil | Bukti |
| --- | --- | --- |
| Popup bisa dihapus memiliki judul jenis dan dl identitas | Diuji dengan respons tiruan | DialogHapus dan tests/bug-80-popup-hapus.spec.ts |
| Popup ditolak memiliki judul penolakan, penyebab muted, dan Tutup | Diuji dengan respons tiruan | DialogHapus, IsiPemakaian, tes BUG-80 |
| Tautan stok, PO, dan Faktur memakai rute yang sudah ada | Lulus statis | tautanPemakaian dan parser pemakaian bersama |
| Hapus dari detail Bahan Baku dan Supplier | Sebagian diuji | Supplier berhasil dan ditolak. Bahan Baku ditolak dan isian bertahan. Berhasil dari detail Bahan Baku menunggu tes data di CI. |
| Purchasing tidak mendapat Hapus | Diuji dengan respons tiruan | Purchasing pada daftar dan detail kedua menu. |
| Hub mendokumentasikan ukuran, tema, laptop, HP, dan pemakai | Lulus | Bagian popup-hapus di Design Hub |

## Bukti yang dijalankan

- `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `pnpm build` lulus pada koreksi terakhir. Tes paket dan penjaga repo mencatat 451 lulus, 2 dilewati. ESLint melaporkan 3 peringatan lama. Build bukti layar memakai konfigurasi sintetis.
- Supabase jalur 3 mati. Perintah tes cepat berhenti pada pemeriksaan status Supabase. Playwright dijalankan langsung pada build statis dengan respons dari `page.route`. Playwright lulus 81 uji, masing-masing 27 di Chromium HP, Chromium laptop, dan WebKit HP. CI #51310090110 hijau untuk commit sebelumnya, `4289263d`, dan log gagal kosong.

## Koreksi terakhir

| Butir | Bukti |
| --- | --- |
| 1 | Tes Acuan Packing dan Atur Kategori Bahan memicu galat jaringan di popup dan berhasil saat dicoba lagi. Escape dari popup kategori membuka kembali pengaturan. |
| 2–3 | Tes Data Pembeli memeriksa judul penolakan, kaki Tutup, deskripsi aksesibel berisi alasan dan arahan, serta `aria-live="polite"`. |
| 4 | Tes Escape memeriksa fokus pada Lainnya di Acuan Packing, Aksi pada PO dan Faktur, serta pemicu Hapus di Atur Kategori. |
| 5 | Tes Acuan Packing mengubah isian dan memeriksa nama tersimpan di `dd`. Penghapusan Acuan Produksi membersihkan `galatDialog` sebelum memanggil server. |
| 6 | Simulasi memeriksa satu permintaan untuk klik ganda, X hilang dan Escape diabaikan saat sibuk, peran Manager, Finance dan Purchasing, dan popup Atur Rute. Asersi nama bahan di P9x serta tanggal dan nama libur di P50 ikut diperbarui untuk CI berbasis data. |
| 7 | [41 PNG sintetis](qa-screenshot/bug-80/) diperiksa dimensi dan ukuran berkasnya, maksimum 83.310 byte. Pasangan 360×800 dan 1280×720 mencakup Supplier, Pembeli, Acuan Packing, satuan kemasan, kategori bahan dan produk, produk dan draf resep, PO, Faktur, Opname, Terbuang, Nota Penjualan, Atur Rute, Tanggal Merah, dan Cabut akses. Bahan Baku juga punya laptop gelap dan HP terang untuk kedua keadaan. |
| 8–9 | Pengecualian alur draf dan baris Akun tersamar dicatat di DEV. CI lama diperiksa sebelum push. |

## Perbandingan dengan mockup Owner

- Kepala. Judul menempel kiri, X di kanan, dan garis pemisah terlihat seperti mockup. Di HP, judul penolakan membungkus menjadi dua baris. Tangkapan laptop memakai tinggi 720 px sesuai koreksi, sedangkan gambar acuan lebih tinggi.
- Identitas. Nama dan SKU tetap dua kolom di tiap ukuran. Label dan nilai Nama sama-sama tebal sesuai koreksi. Pada mockup hanya nilai Nama yang tebal.
- Isi. Data sintetis memakai nama dan SKU berbeda. Kalimat akibat menyebut daftar dan pilihan CK. Kotak CK menampilkan Masih dipakai dengan saldo dan tautan dokumen, sedangkan mockup menampilkan saldo per outlet dan instruksi untuk menolkan stok.
- Kaki. Dua tombol sejajar untuk konfirmasi. Saat ditolak, Tutup berada di kanan pada laptop dan selebar kaki pada HP.
- HP 360×520. Bukti tambahan menampilkan 15 penyebab sintetis. Kepala dan kaki tetap terlihat saat daftar penyebab dapat digulir di area isi.

[Bukti 1280×720 bisa dihapus](qa-screenshot/bug-80/hapus-1280x720-terang.png) · [Ditolak](qa-screenshot/bug-80/ditolak-1280x720-terang.png)

[Bukti 360×800 bisa dihapus](qa-screenshot/bug-80/hapus-360x800-gelap.png) · [Ditolak](qa-screenshot/bug-80/ditolak-360x800-gelap.png) · [Ditolak 360×520](qa-screenshot/bug-80/ditolak-360x520-gelap.png)

## Belum terbukti

- Pemeriksaan tipe tambahan Playwright masih melaporkan galat lama, termasuk deklarasi modul XLSX di P11c.

- Tes yang membutuhkan data Supabase lokal, termasuk P9x, P9t, dan P50, belum berjalan pada perubahan ini karena jalur 3 mati. Staging, login Google sungguhan, iPhone fisik, dan pembacaan langsung dengan pembaca layar belum diuji.

## Koreksi 3

- Asersi baru: warna teks kotak penyebab sama dengan warna judul (terang dan gelap), jalan keluar berbeda warna, jarak 12 px kotak ke jalan keluar, dan jarak 12 px kalimat akibat ke kotak galat di Acuan Packing.
- Playwright sintetis (page.route, tanpa Docker): 93 lulus, 31 per profil di Chromium HP, Chromium laptop, dan WebKit HP.
- Gambar diambil ulang dan dilihat langsung: ditolak 360 dan 1280 terang dan gelap, Pembeli ditolak, Acuan Packing 360 dan 1280, serta keadaan galat Acuan Packing (acuan-packing-galat-*). Hasil sesuai mockup untuk warna teks dan jarak.
- Belum teruji: tes berbasis Supabase (p8a, p8h1, p9k, p11c dengan label baru) menunggu CI. Pembaca layar dan iPhone fisik belum diuji.
