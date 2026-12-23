# P132 · Persetujuan Stok Terbuang Central Kitchen (CK-2, cabang `codex/p132`)

**Tujuan:** stok CK tidak berkurang karena barang terbuang sebelum Purchasing memeriksanya.

Status: **Locked Owner 23 Des 2026 (`LOCK CK-2`)**, sampai Staging. Tanpa Production. Keputusan: 130 A dan 133 A (mockup disetujui), 134 A (dokumen lama dibiarkan), 135 A (Tidak layak dari Log Produksi langsung mengurangi stok).

**Dependensi:** BUG-80 sudah masuk `main`. Mulai dari `main` sesudahnya, karena keduanya mengubah popup di `stok-opname/`.

## Cara uji Owner (Staging)
1. Sebagai Inventory, buat Stok Terbuang satu barang dengan foto, lalu **Ajukan**. Status "Menunggu persetujuan" dan stok barang itu belum berubah di Inventori Stok.
2. Sebagai Purchasing, buka kartu "Menunggu persetujuan", pilih nomornya, lalu **Setujui**. Stok berkurang pada tanggal dokumen.
3. Ajukan satu lagi, lalu **Tolak** dengan alasan. Stok tetap. Inventory melihat alasannya, memperbaiki, dan mengajukan lagi.

## Mockup
[![Kartu menunggu persetujuan, laptop](../modul/central-kitchen/referensi-persetujuan-terbuang/kartu-1280.png)](../modul/central-kitchen/referensi-persetujuan-terbuang/kartu-1280.png)
[![Rincian dengan Tolak dan Setujui](../modul/central-kitchen/referensi-persetujuan-terbuang/rinci-1280.png)](../modul/central-kitchen/referensi-persetujuan-terbuang/rinci-1280.png)
[![Popup Tolak](../modul/central-kitchen/referensi-persetujuan-terbuang/tolak-1280.png)](../modul/central-kitchen/referensi-persetujuan-terbuang/tolak-1280.png)
[![Kartu di HP](../modul/central-kitchen/referensi-persetujuan-terbuang/kartu-360.png)](../modul/central-kitchen/referensi-persetujuan-terbuang/kartu-360.png)

Data di gambar sintetis. Nomor dokumen tetap memakai penomoran CK yang sekarang (`ck.nomor('ST', …)`), bukan `TB-CK` di gambar.

## Bacaan (cukup ini)
- Database: `ck.dokumen` di `20261206000400_ck_satuan_faktur.sql` (cabang `ST`), `ck.aksi_draf_stok` di `20261127000500`, `ck_simpan_terbuang` di `20261128000400`, `ck_void_terbuang` dan `qc_dokumen_produksi` di `20261202000100`, `ck.catat_pergerakan` di `20261201001600`, `ck.periksa_akses` dan `ck_boleh_menulis` di `20261207000600`, kebijakan foto di `20261127000700`. Pastikan dulu tidak ada versi yang lebih baru di `main`.
- Layar: `central-kitchen/stok-opname/{layar,transaksi,konfirmasi-stok,isian-stok}.tsx|ts`, `_bersama/{status,kartu-ringkas-hari-ini,kartu-ringkas-bertab,dialog-konfirmasi}`.
- `docs/panduan/desain-kartu-ringkasan.md`, dan bagian Popup keputusan serta Popup Hapus di Hub.

## Hasil diminta
### A. Status dan stok (database)
1. Status baru di `ck.stok_terbuang`: **Menunggu persetujuan**, **Disetujui**, **Ditolak**, di samping Draf, Tersimpan, Void. Dokumen lama tidak diubah.
2. **Ajukan** (Draf → Menunggu persetujuan) menjalankan semua syarat final yang ada: minimal satu barang, jumlah > 0, alasan, foto tiap barang, barang aktif, stok cukup menurut tanggal dokumen. **Tidak ada** baris baru di `ck.peristiwa` maupun `ck.kartu_stok`, dan `ck.stok_saldo` tidak berubah nilainya.
3. **Setujui** (Menunggu persetujuan → Disetujui) mencatat pengurangan lewat `ck.catat_pergerakan` dengan **tanggal dokumen**, memakai jumlah, satuan, dan konversi yang tersimpan saat diajukan. Semua barang berhasil atau tidak satu pun. Stok kurang ditolak dengan pesan `STOK_MINUS` per barang seperti sekarang, dan status tetap Menunggu persetujuan. Bila sudah ada opname sesudah tanggal dokumen, aturan Telat Input yang ada berlaku tanpa rumus baru.
4. **Tolak** (Menunggu persetujuan → Ditolak): alasan wajib (spasi saja ditolak), disimpan di `ck.riwayat_status`, tanpa pergerakan stok. Dokumen Ditolak bisa diperbaiki: menyimpannya mengembalikan status ke Draf, foto lama tetap terpakai, lalu bisa diajukan lagi. Riwayat penolakan tidak hilang karena diperbaiki.
5. **Void** berlaku untuk Disetujui dan Tersimpan, dengan hak, alasan wajib, dan pengembalian stok yang sama seperti Void sekarang. Dokumen Menunggu persetujuan dan Ditolak tidak bisa di-Void, diubah isinya, atau dihapus langsung.
6. **Dokumen otomatis tetap "Tersimpan" dan langsung mengurangi stok:** (a) Tidak layak dari Log Produksi (`otomatis_qc`), (b) penyesuaian saat Void Faktur untuk bahan yang sudah dihapus (`limbah_hapus` / `otomatis_sistem`). Pengguna tidak boleh bisa meminta jalur otomatis ini lewat RPC.
7. **Hak di server, bukan hanya tombol:** Ajukan dan Perbaiki = peran yang sekarang boleh menulis Stok Terbuang. Setujui dan Tolak = **Purchasing, Manager, Owner**, termasuk untuk dokumen yang mereka ajukan sendiri. Inventory dan Finance ditolak `42501`, juga saat memanggil RPC langsung. Fungsi baru dicabut dari `public` dan `anon`.
8. Dua orang memutuskan bersamaan: kunci baris dokumen, hanya satu yang berhasil, stok berkurang sekali. Yang kedua mendapat pesan "Status dokumen berubah. Muat ulang."
9. Pembaca status `Tersimpan` ikut disesuaikan bila maksudnya "sudah mengurangi stok". Yang sudah ditemukan: nilai Terbuang dan rincian pergerakan di Beranda CK (dua tempat, versi terakhir di `20261202000100`). Cari sendiri sisanya, tulis di DEV tiap pembaca: diubah atau tidak perlu, dan alasannya. Dokumen Menunggu dan Ditolak tidak dihitung di angka mana pun.
10. Perubahan `ck.dokumen` hanya di cabang `ST`; PO, Faktur, dan Opname tidak berubah. Nomor migrasi di atas semua yang ada di `main`.

### B. Layar Stok Terbuang
1. Tombol final menjadi **Ajukan** dengan popup "Ajukan dokumen?". Simpan Draf tetap. Sesudahnya satu pesan saja.
2. Status baru tampil di daftar, detail, dan saringan Status: Menunggu kuning berikon jam, Disetujui hijau, Ditolak merah.
3. Kartu buka-tutup **Menunggu persetujuan** di atas daftar, hanya untuk Purchasing, Manager, Owner: jumlah dokumen, lalu Nomor, Tanggal, Total barang (HP: Nomor, Tanggal). Memuat semua yang menunggu tanpa terpengaruh saringan tanggal daftar. Mulai tertutup. Kosong: "Tidak ada dokumen yang menunggu persetujuan."
4. Detail Menunggu: isian terkunci. Purchasing, Manager, Owner melihat **Tolak** dan **Setujui** di bilah bawah; peran lain tidak. Popup Setujui menyebut stok berkurang memakai tanggal dokumen, dan menampilkan info Telat Input yang sudah ada.
5. Detail Ditolak: alasan penolakan terlihat tanpa menggulir ke riwayat, dan tombol **Perbaiki** untuk peran yang boleh menulis.
6. Aksi per status mengikuti mockup: Draf = Lihat, Ubah, Ajukan, Hapus; Menunggu = Lihat; Ditolak = Lihat, Perbaiki; Disetujui dan Tersimpan = Lihat, Void; dokumen otomatis = Lihat.
7. Stok Opname memakai layar yang sama: teks "Simpan final?" dan seluruh perilakunya **tidak berubah**.
8. Angka stok, daftar, dan kartu menyegarkan diri sesudah keputusan (peristiwa `ssn:mutasi-ck` yang ada).

Contoh kode mockup ada di laptop, hanya dibaca: `.worktrees/mockup-outlet-o1-r2/apps/web/app/prototipe/central-kitchen/stok-terbuang/`. Itu acuan tampilan; logika stoknya tiruan dan tidak disalin.

## Tidak termasuk
Stok Terbuang Outlet, perubahan Log Produksi, notifikasi lonceng, Production, serta mengubah data yang sudah ada.

## Uji
- **pgTAP baru, gagal sebelum dan lulus sesudah:** saldo dan jumlah baris kartu stok sebelum dan sesudah Ajukan, Setujui, Tolak, Void; tanggal mutasi = tanggal dokumen; dua barang dengan salah satunya kurang stok (tidak ada yang berkurang); stok cukup saat diajukan tetapi habis saat disetujui; opname di antara tanggal dokumen dan persetujuan; bahan dinonaktifkan selama menunggu (Setujui ditolak jelas, Tolak tetap bisa); Setujui dua kali; semua peran lewat RPC langsung; dua jalur otomatis tetap Tersimpan dan mengurangi stok; dokumen Tersimpan lama masih bisa di-Void.
- **Regresi:** Beranda CK (nilai Terbuang), Inventori Stok (kolom Terbuang dan kartu stok), Stok Opname, Log Produksi, Void Faktur. Sesuaikan tes lama yang mengandalkan final langsung mengurangi stok (antara lain `p5_*`, `p6k_terbuang`, `p10a`, `p14z3`, `p5-stok`, `p5-ui`, `p9t-*`, `p12h`, `bug10-tidak-layak`) **tanpa melemahkan** yang diperiksa.
- **Layar:** lima peran, ajukan sampai disetujui, tolak lalu perbaiki, dua tab memutuskan bersamaan, jaringan putus saat Setujui, tombol ditekan dua kali. 1280×720 dan 360×800, terang dan gelap; popup juga 360×520.
- Bandingkan tiap bagian dengan mockup dan tulis daftar bedanya di QA. Data uji sintetis.
- Catat di `docs/modul/central-kitchen/DEV-P132.md` dan `QA-P132.md`. Tambahkan status baru di bagian Label status Hub.

## Selesai bila
Semua butir A dan B terbukti oleh tes, CI cabang hijau, tidak ada beda tampilan yang tidak dicatat, dan tidak ada angka stok yang berubah sebelum Disetujui.
