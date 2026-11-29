# Panduan uji tim CK — Fase 1 Stok dan Pembelian (langkah 17)

> Draf 28 Nov 2026, disusun PM. Dipakai **setelah** langkah 15 (uji alur otomatis) dan langkah 16 (persiapan Prod) selesai. Tim mencoba di **Staging** dengan data latihan, bukan data asli. Acuan: PRD bagian 7 "Fase 1 — Stok dan Pembelian".

## Sebelum mulai (dikerjakan Owner)
1. Undang akun Google tiap penguji di aplikasi dan beri perannya: **Manager** atau **Inventory**. Owner menguji sebagai Owner.
2. Kirim link Staging ke grup tim CK: `https://stag.sngroup.workers.dev/central-kitchen/`
3. Sampaikan: ini **tempat latihan**. Data boleh diisi bebas, nama barang diberi awalan `[Uji]` (mis. `[Uji] Tepung Terigu`), dan tidak memengaruhi stok asli maupun Majoo.
4. Waktu per orang ±45 menit. Pakai **HP sendiri**, lalu bila sempat ulangi beberapa langkah di laptop.

## Cara melapor masalah
Tiap ada yang aneh, kirim ke grup atau ke Owner:
1. **Tangkapan layar** (seluruh layar HP).
2. **Langkah**: tadi menekan apa saja, urut.
3. **Harapan**: seharusnya terjadi apa.
4. Peran yang dipakai dan jenis HP.

Contoh: "Inventory, HP Android. Buka Faktur dari PO-2611-0012, isi Diterima 3, tekan Simpan. Muncul tulisan merah, padahal sisa PO masih 5."

## Bagian A — Semua peran (Owner, Manager, Inventory)
- [ ] Buka link, tekan **Masuk dengan Google**, pilih akun sendiri. Langsung masuk ke Beranda Central Kitchen.
- [ ] Buka menu (garis tiga di kiri atas HP). Ada grup **Data Utama**, **Stok**, **Pembelian**.
- [ ] Ketuk breadcrumb di atas (mis. "Stok ▾"). Muncul menu kecil untuk pindah ke menu lain di grup itu.
- [ ] Pindah-pindah menu terasa cepat (patokan ≤ ½ detik). Saat memuat, muncul kerangka tabel abu berkilau, bukan layar kosong.
- [ ] Tinggalkan aplikasi di latar belakang ±5 menit (buka WhatsApp dulu), lalu kembali. Data tetap tampil, tidak "Memuat…" terus.
- [ ] Semua tulisan terbaca, tidak ada yang terpotong atau bertumpuk, dan halaman tidak bisa digeser ke samping (tabel boleh digeser di dalam kotaknya).

## Bagian B — Inventory (alur harian)
**Data Utama**
- [ ] Buat Bahan Baku `[Uji] Tepung` dengan satuan dasar **g**, tambah satuan **sak = 25.000 g** dan **kg = 1.000 g**. Isi Min.
- [ ] Coba buat bahan lain dengan SKU yang sama. Harus ditolak dan pesannya menyebut bahan pemakai SKU itu.
- [ ] Buat Supplier `[Uji] Toko Makmur`. Coba buat lagi dengan nama sama: harus ditolak.
- [ ] **Hapus** Bahan Baku/Supplier tidak bisa dilakukan Inventory (tombol tidak ada, atau ditolak dengan pesan jelas).

**Pembelian**
- [ ] Buat **Purchase Order** ke `[Uji] Toko Makmur`: `[Uji] Tepung` 2 sak + 1 barang lain. Simpan Draf dulu, lalu buka lagi dan Simpan final. Nomor PO terbit, status **Menunggu**.
- [ ] Cetak PO: tampil rapi di A4 dengan logo.
- [ ] Buat **Faktur Pembelian** dari PO itu, terima **1 sak** saja, Simpan final. Status PO jadi **Diproses**.
- [ ] Buat Faktur kedua untuk sisanya. Status PO jadi **Diterima**. Kolom Sisa tidak pernah minus.
- [ ] Buka **Inventori Stok** → `[Uji] Tepung`. Stok bertambah **50.000 g** (2 sak).

**Stok**
- [ ] Buat **Stok Opname**. Hitung `[Uji] Tepung` sebagai `1 sak + 2 kg + 3 g`. Setelah disimpan, stok jadi **27.003 g** dan selisihnya terlihat.
- [ ] Buat **Stok Terbuang** `[Uji] Tepung` 500 g. Simpan final **tanpa foto** harus ditolak; dengan foto berhasil. Stok berkurang 500 g.
- [ ] Coba Stok Terbuang lebih besar dari stok yang ada. Harus ditolak per baris dengan pesan jelas. Simpan Draf tetap boleh.
- [ ] **Void** Stok Terbuang tadi. Stok kembali seperti sebelum dibuang.
- [ ] Buka **Detail Stok** `[Uji] Tepung`. Pergerakan stok cocok dengan dokumen di atas; ikon mata membuka dokumennya.
- [ ] Barang di bawah Min tampil status **Menipis** (kuning).

## Bagian C — Manager
- [ ] Kerjakan Bagian B singkat: satu PO, satu Faktur, satu Opname.
- [ ] Harga beli dan harga modal terlihat di Bahan Baku, PO, Faktur, Detail Stok.
- [ ] **Hapus** Bahan Baku yang belum pernah dipakai: berhasil. Hapus `[Uji] Tepung` yang sudah dipakai: ditolak dengan pesan jelas.
- [ ] **Void** satu Faktur. Stok dan harga modal kembali seperti sebelum Faktur itu, status PO ikut kembali.
- [ ] Void Faktur yang membuat stok jadi minus: harus ditolak.

## Bagian D — Owner
- [ ] Semua yang ada di Bagian C bisa dilakukan.
- [ ] Minta satu akun berperan **HRD** atau **Logistik** mencoba membuka link CK: harus ditolak, tidak melihat data apa pun.
- [ ] Bandingkan angka stok `[Uji] Tepung` di Inventori Stok dengan hitungan manual dari semua dokumen yang dibuat tim hari itu.

## Bagian E — Penilaian tampilan khusus Owner
Sejak langkah 15b, robot tidak lagi memotret dan membandingkan tampilan. Yang di bawah ini hanya dinilai Owner (HP dan laptop, tema terang dan gelap):
- [ ] Warna, bentuk kartu, toolbar, ikon, garis, bayangan, dan huruf cocok dengan acuan yang sudah disetujui.
- [ ] Kalender (pilih tanggal dan rentang): bulatan tanggal, pita rentang, pilihan cepat, dan gulir di HP terasa nyaman.
- [ ] Tabel transaksi dan data utama rapi: proporsi nama/harga, kolom beku saat digeser di HP, catatan kecil di bawah nama, nama satuan terbaca, ikon hapus, dan warna lencana status.
- [ ] Menu dan judul: penanda menu aktif, breadcrumb, efek saat disorot, jarak antarbagian, bagian bawah halaman, dan tombol konfirmasi.
- [ ] Tema gelap terbaca di semua layar, termasuk formulir, daftar, pesan galat, dan dialog.
- [ ] Pindah menu terasa cepat di HP asli. Menu yang pernah dibuka tampil seketika, lalu garis tipis di atas menandakan data sedang diperbarui.

## Setelah uji
- PM merangkum semua laporan ke `QA-UJI-TIM.md`, memilah: bug (diperbaiki sebelum Prod), usulan (dibahas Owner), salah paham cara pakai (masuk panduan pengguna).
- Owner memutuskan apakah fase 1 siap rilis ke Prod. Sebelum rilis, PM menulis rilis note di `docs/rilis/`.
