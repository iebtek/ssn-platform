# DEV P176-C · Stok Opname Outlet

Dasar `149b4974` memuat revisi C2 dan gabungan P176-A/B. Cabang `codex/p176-c` memakai satu migrasi `20261227060000_p176c_opname_outlet.sql`, sesudah PO Outlet.

## Dokumen dan stok

- Tabel privat menyimpan dokumen, satuan historis, revisi, riwayat, alokasi nomor, dan tanda pengulangan permintaan. RPC menentukan outlet Crew dari sesi. Draf Crew tidak membawa angka pembanding. Finance membaca Draf tanpa izin tulis. Cetak meminta RPC memeriksa status Tersimpan lagi.
- `outlet.terapkan_gerakan_stok` menerima pasangan bahan–outlet, tanggal, jenis kolom, nomor urut dokumen, ID pemicu, dan ID posisi. Penulis D/E/F/G mengunci outlet serta daftar bahan berurutan sebelum memanggil fungsi itu dalam transaksi sumber. Buku menyimpan baris awal, pembalikan, dan penyeimbang secara tambah-saja. Dua rujukan pada baris penyeimbang menunjuk ke pemicu dan posisi patokan. Baris lama tanpa kolom posisi tetap dibaca.
- Draf dan opsi isian untuk Finance dan pengelola menandai pasangan tanpa kartu stok sebagai Awal. Final memakai pemeriksaan yang sama, dan Crew tidak menerima tanda maupun angka pembanding saat Draf.
- Sesuai keputusan Owner 28 Des, hanya Selisih Hitung yang menjadi patokan Telat Input. Contoh dalam pgTAP memakai Opname Awal 20 pada 10 Jan dan Faktur 5 bertanggal 8 Jan yang dicatat belakangan. Saldo menjadi 25. Urutan harian mengikuti buku CK dengan Awal, gerakan reguler, lalu hitungan. Nomor dokumen stabil menjadi pemutus urutan. Rekap menempatkan fisik pertama di Awal. Total penyesuaian di Detail Opname menjumlahkan Selisih Hitung dan Telat Input.
- `outlet.tandai_penerimaan_modal` dipanggil oleh transaksi Faktur atau Terima Mutasi saat gerakan tersebut menetapkan nilai modal. Panggilan diulang secara aman dan menyimpan penerimaan pertama. Harga kosong dan nol dibedakan. Audit perubahan harga awal dipertahankan per pasangan bahan–outlet. D/G perlu menghubungkan penanda ini ke transaksi penerimaan mereka.
- Draf kosong dan nol ikut menahan hapus bahan. Semua status menahan hapus outlet. Penutupan outlet tetap mengizinkan penyelesaian dokumen lama. Void menolak pembalikan yang membuat saldo minus atau memunculkan stok bahan terhapus atau yang sudah dilepas dari outlet.

Simpan Opname menerjemahkan hanya constraint batas kuantitas di kartu stok dan saldo. Constraint lain diteruskan dengan galat aslinya.

## Pola layar

- Sidebar memakai pola P137 dan urutan grup PRD. Daftar dan pemilih barang mengikuti Purchase Order Outlet. Daftar memakai TabelCK, filter bawaan, dan pagination bersama. Detail Stok memakai tautan dokumen seperti Inventori Stok CK dan menyertakan periode asal pada tautan kembali.
- Kartu jadwal memakai isi Kartu Opname CK dan penghitung P13a/P13b. Daftar Semua Outlet menambahkan identitas outlet. Di laptop, Opname sekarang mengisi sisa jadwal untuk outlet terpilih atau melanjutkan Draf hari itu dengan mempertahankan hitungan sebelumnya.
- Informasi Dokumen, pindah outlet dan Catatan mengikuti Purchase Order Outlet. Rincian barang, angka, dan cetak memakai komponen Opname CK, dengan kop Seblak Ngambek seperti cetak PO Outlet. Batal serta konfirmasi hapus/void memakai dialog bersama. Dialog master menggunakan penahan PO Outlet sebagai pola.
- Catatan penerapan 189 A ada di [Design Hub](../../panduan/design-system/index.html#stok-opname-outlet).

## Isian HP

Orchestrator menetapkan kartu per barang pada formulir Stok Opname Outlet di bawah 640 px. Kartu mengikuti pola KartuBarangHP dan ringkasan Opname CK sebelum P136. Daftar, pemilih barang dan detail tetap memakai tabel geser. Buat, Ubah dan Opname sekarang mengikuti hak peran pada semua lebar.

## Perubahan di luar lingkup

`apps/web/app/_hrd/absensi/kamera.tsx` tetap memanggil `HTMLVideoElement.play()` setelah stream kamera terpasang, tetapi penolakannya diabaikan tanpa membuka layar "Izinkan kamera". Perubahan ini diperlukan karena CI WebKit sebelumnya gagal memulai bingkai pada pembukaan kamera kedua meski izin sudah diberikan.
