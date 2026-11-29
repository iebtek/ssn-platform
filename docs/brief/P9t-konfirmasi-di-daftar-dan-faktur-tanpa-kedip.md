# P9t — Konfirmasi Hapus/Void tetap di halaman daftar + Faktur "Dari PO" tanpa kedip

> Dibuat PM 1 Des 2026, feedback minor owner. Dua bagian dikerjakan paralel:
> - **Bagian A (C#3)**: cabang `codex/p9t-a`, `.worktrees/p5`, jalur 3.
> - **Bagian B (C#1)**: cabang `codex/p9t-b`, `.worktrees/p3`, jalur 1.
>
> Keduanya dibuat dari `origin/main` setelah P9r (Inventori Stok) dan P9s digabung. PM memberi aba-aba. Gambar owner: `docs/modul/produksi-ck/referensi-owner-fase2-minor/12-faktur-dari-po-glitch-memuat.png`.

## Masalah 1 — Hapus/Void dari daftar malah pindah ke halaman detail
Owner: saat menekan Hapus atau Void dari menu aksi baris di **halaman daftar**, layar pindah dulu ke halaman detail, baru muncul popup konfirmasi. Yang benar: **popup konfirmasi muncul di halaman daftar itu sendiri**, dan halaman tidak berpindah.

Hasil cek PM:
- **Contoh yang benar**: Acuan Produksi `acuan-produksi/page.tsx:43,120,151`. Aksi Hapus hanya mengisi `calonHapus`, lalu dialog konfirmasi tampil di atas daftar.
- **Salah**:
  - Purchase Order dan Faktur: `purchase-order/pembelian.tsx:311` `buka(d, aksi)`, dipanggil dari `daftar.tsx:242,262` lewat `pilihAksi={buka}`. Fungsi ini memuat detail lalu membuka dialog.
  - Penjualan ke Outlet: `penjualan-ke-outlet/page.tsx:413,418` `buka(d); setAksi(...)`.
- **Belum dicek dan wajib diaudit**: Stok Opname dan Stok Terbuang (`stok-opname/layar.tsx:149` `aksi(mode, dokumen)`), Log Produksi, Rencana Produksi, Acuan Packing, Bahan Baku, Supplier, Pembeli, Harga Produk, dan menu daftar lain yang punya aksi baris.

### Aturan seragam
- Hapus, Void, Final, atau aksi berkonfirmasi lain yang dipicu dari **baris daftar** membuka dialog **di halaman daftar**. URL dan posisi gulir tidak berubah.
- Bila dikonfirmasi, aksi berjalan dan baris di daftar langsung diperbarui: hilang, atau statusnya berubah. Pesan berhasil tampil di halaman daftar.
- Bila dibatalkan, tidak ada perubahan apa pun dan halaman tetap di daftar.
- Teks, tombol, dan isian alasan Void sama dengan dialog yang sekarang tampil di detail. Pakai ulang komponen dialog yang sama, jangan membuat varian baru.
- Bila dialog butuh data detail, misalnya pemeriksaan stok minus sebelum Final, data itu diambil di latar sambil dialog tetap di daftar. Tombol konfirmasi boleh dinonaktifkan sebentar dengan penanda kecil, tetapi **halaman tidak pindah**.
- Aksi **Lihat** dan **Ubah** tetap membuka detail atau form, seperti sekarang.
- Aksi dari **halaman detail** tetap seperti sekarang.

### Pembagian
- **Bagian A (C#3)**: semua menu **selain** Purchase Order dan Faktur. Tulis tabel audit di DEV: menu, aksi, sebelum → sesudah, berkas:baris.
- **Bagian B (C#1)**: Purchase Order dan Faktur, beserta Masalah 2.

## Masalah 2 — Faktur "Dari PO": kedip memuat saat memilih sumber dan nomor PO (Bagian B)
Gambar 12: di form Faktur baru, saat Sumber diubah ke **Dari PO** lalu nomor PO dipilih, ada kedipan memuat sesaat. Tampilan berganti sebentar sebelum isinya muncul, dan owner merasa terganggu.

Dugaan PM: sejak P9j, daftar PO baru diambil saat memilih "Dari PO", dan barang PO diambil saat nomor dipilih (`isian-pembelian.tsx:165,172`, keadaan `sibuk`). Saat menunggu, isi form diganti penanda memuat lalu digambar ulang. Pastikan dulu penyebab sebenarnya dan tulis di DEV.

Yang diharapkan:
- **Tidak ada kedipan atau lompatan tata letak** saat memilih Dari PO dan saat memilih nomor PO.
- Daftar PO final **diambil diam-diam di latar sejak form Faktur baru dibuka**, jadi saat Dari PO dipilih, pilihannya sudah siap. Ini tidak boleh memperlambat buka daftar Faktur. Pengambilan dimulai saat form dibuka, bukan saat daftar dibuka.
- Saat barang PO sedang diambil, kartu Barang Diterima **tidak dikosongkan atau diganti** layar memuat penuh. Pakai penanda kecil di tempat, misalnya teks "Memuat barang PO…" di dalam kartu, dengan tinggi stabil, atau tampilkan isi lama sampai isi baru siap.
- Pilihan PO yang sudah pernah diambil dipakai ulang lewat cache CK yang ada.
- Hasil P9j tetap: buka daftar Faktur dan simpan Faktur tidak boleh lebih lambat. Bila menyentuh jalur yang diukur, sebut angka sebelum/sesudah dari `scripts/ukur/menu-p9h.mjs` untuk Faktur saja.

## Tes
- Spec baru `tests/p9t-konfirmasi-di-daftar.spec.ts`, bagian A dan B masing-masing menambah baris di tabel data spec yang sama. Bagian B membuat berkas lebih dulu, lalu bagian A menyesuaikan saat menggabungkan dengan main. Isinya, per menu yang punya aksi itu:
  - Buka daftar, pilih Hapus atau Void dari aksi baris.
  - Dialog tampil **dan URL masih alamat daftar**.
  - Batal: URL dan baris tetap.
  - Konfirmasi pada data contoh: baris hilang atau berubah status, dan URL masih daftar.
- Bagian B: tes Faktur Dari PO.
  - Penanda memuat penuh, atau kartu Barang Diterima yang kosong, **tidak pernah muncul** saat memilih sumber dan nomor PO. Contoh cara cek: amati elemen memuat dengan `page.waitForSelector(..., { state: "attached", timeout: kecil })` yang diharapkan gagal, atau rekam perubahan DOM.
  - Barang PO tampil setelah dipilih.
  - Jalankan dengan jaringan diperlambat agar kedipan pasti tertangkap bila masih ada.
- Regresi spec PO, Faktur, Penjualan, Opname, Terbuang, Acuan, dan Log yang ada lulus di Chromium 360/1280.

## Wilayah berkas
- **A**: berkas daftar dan aksi di `penjualan-ke-outlet/`, `stok-opname/`, `stok-terbuang/`, `log-produksi/`, `rencana-produksi/`, `acuan-packing/`, `bahan-baku/`, `supplier/`, `data-pembeli/`, `harga-produk/`, serta `_bersama/aksi-baris.tsx` bila perlu. **Tidak menyentuh** `purchase-order/` atau `faktur-pembelian/`.
- **B**: `purchase-order/**` dan `faktur-pembelian/**`, plus `_bersama/cache-ck.ts` bila perlu. **Tidak menyentuh** wilayah A.
- Bila salah satu bagian perlu mengubah komponen bersama, misalnya dialog konfirmasi bersama di `_bersama/`, tulis dulu di DEV dan beri tahu PM. Ubahan itu menjadi milik bagian A.
- Dokumen: `docs/modul/produksi-ck/DEV-P9t-a.md`/`QA-P9t-a.md` dan `DEV-P9t-b.md`/`QA-P9t-b.md`, `qa-screenshot/p9t/`.

## Kriteria selesai
- Tidak ada lagi aksi Hapus/Void/Final dari baris daftar yang memindahkan halaman. Tabel audit di DEV lengkap per menu.
- Faktur Dari PO tanpa kedipan, dan tesnya membuktikan.
- Typecheck, lint, unit, build, dan spec terkait lulus di Chromium 360/1280.
- DEV memuat bagian "Sisa untuk PM".
- Commit, push, lapor singkat, berhenti.
