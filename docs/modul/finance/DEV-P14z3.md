# DEV P14z3 — Satuan Faktur dan penyesuaian harga

- Form Faktur memakai pilihan satuan Bahan Baku, kartu barang HP, dan bilah aksi Faktur yang sudah ada. Isian **Isi sebenarnya** memakai InputAngka sebagaimana jumlah diterima. Di laptop isian ada pada sub-baris, di HP ada di kartu yang sama. Form menampilkan perkiraan berdasarkan konversi master.
- Migrasi `20261206000400_ck_satuan_faktur.sql` menyimpan nilai aktual opsional pada baris Faktur. Peristiwa stok menyimpan kuantitas pokok aktual secara eksplisit agar rasio berulang seperti 2.999 ÷ 3 tidak mengubah stok setelah hitung ulang atau Void. Peristiwa lama tetap dibaca memakai kuantitas dan rasio yang sudah disimpan.
- Sisa PO dihitung dari kuantitas pokok PO dan Faktur final. View menyediakan kolom kuantitas pokok untuk form. Kolom lama tetap memakai satuan PO untuk layar daftar dan rincian pesanan. Faktur memakai harga per pokok PO × konversi penerimaan. Harga otomatis dikunci oleh server untuk Faktur dengan nota. Opsi manual tanpa nota mengikuti hak yang sudah berlaku.
- Cek harga mengikuti editor P14z2. Isian memuat akhiran satuan, subtotal yang langsung berubah, dan label total PO serta total bayar. Tanda biru mengikuti lencana pembayaran. Foto nota masih dapat dibuka dari tombol kecil di atas perbandingan agar tabel memakai lebar layar laptop.
- Server memvalidasi satuan dari hasil baca terbaru dan mengunci baris Bahan Baku saat menambah satuan. Batas tiga satuan menghitung satuan aktif dan nonaktif. Akses hanya untuk Owner, Manager, dan Purchasing. RPC memperbarui perbandingan nota pada Faktur yang sedang dicek. Harga dan stok baru berubah setelah aksi harga yang sesuai, sementara Faktur lain tetap memakai data tersimpan.
- Hasil mentah AI tetap disimpan. Pencocokan memakai satuan terdaftar dan menormalkan angka pembanding ke satuan Faktur. Baris dengan beberapa satuan terdaftar digabung. Campuran yang masih berisi satuan tak dikenal perlu diperiksa karena satu rasio tidak cukup.
- Regresi P14b/P14z/P14z2 mengikuti nama baru Penyesuaian Harga Satuan dan total berlabel. Tes P4 mengikuti urutan kolom mockup dan sisa dalam satuan pokok, misalnya satu sak tersisa tampil sebagai 25.000 g.
- Form tanpa PO juga memakai konversi yang sama untuk harga otomatis dari foto. Bila satuan nota belum dikenal, harga diisi manual. Perubahan jumlah atau isi aktual menghitung ulang saran AI, dan isian harga manual tetap dipertahankan.
- Tes filter Tanpa nota mengaktifkan tombol dengan Enter dan memeriksa aria-pressed. WebKit mencegat klik otomatis di bilah yang dapat digeser, termasuk setelah scrollIntoView. Aplikasi dan asersi hasil filter tetap sama.

## Integrasi f223068

- Merge memakai perilaku P14z2 untuk pesan setelah simpan, Total bayar, aksi Lihat Faktur, dan Batal saat sudah siap dibayar. Editor P14z3 tetap memakai satuan Faktur, harga pembanding yang telah dikonversi, serta bawaan harga hasil konversi dengan presisi tersimpan. Rasio yang belum diterapkan ikut diperiksa saat Batal.
- Dari tes yang auto-merge, skenario P14z tetap menguji aksi setelah simpan dengan label satuan baru. Skenario P14z2 yang ditambahkan di main juga memakai label itu. Skenario menunggu Inventory sekarang menerima barang dalam kg dari PO butir dan menguji total sebelum dan setelah konfirmasi.
- Tambah satuan memperbarui saran harga pada baris yang bersangkutan. Setelah harga disimpan, pesan penambahan diganti oleh satu pesan hasil penyimpanan sesuai status terbaru.

## Sisa untuk PM

- Di tes filter P14z, WebKit mencegat klik otomatis pada bilah filter Faktur yang bisa digeser (`_bersama/bilah-filter.tsx:14`). Aktivasi keyboard dan hasil filter diuji. Sentuhan iPhone fisik belum diuji.

## Uji Owner di laptop

Jalankan dari worktree ini. Jalur 1 sudah diberi migrasi P14z3 dan datanya disimpan saat Supabase dimatikan. Siapkan Docker, pnpm, dan Chromium Playwright di laptop. Tes membuka browser lokal dengan sesi Owner uji dan membuat Faktur fiktif baru tiap percobaan.

```sh
export SSN_JALUR=1 NOTA_AI_MODE=contoh
pnpm jalur start
pnpm jalur build -- --webpack
P14Z3_UJI_OWNER=1 pnpm jalur test tests/p14z3-satuan-faktur.spec.ts \
  -g 'Faktur beda satuan' --project=chromium-1280 --headed
```

Saat browser berhenti di **Cek harga**, biarkan jeda Playwright aktif dan coba langsung di tab aplikasi.

1. Di baris Serai, isi `0,5`, pilih **Tambah satuan ikat**, lalu cek harga penyesuaian menjadi Rp14.000/kg.
2. Isi Alasan dan pilih **Pakai Penyesuaian Harga**. Pastikan hanya ada satu pesan berhasil, Total bayar Rp280.000, dan bilah menampilkan **Lihat Faktur**.
3. Ubah harga Telur menjadi Rp26.000/kg. Total menjadi Rp288.000. Pilih **Batal** → **Buang** untuk kembali ke Rp280.000. Ubah lagi, isi Alasan, lalu pilih **Simpan perubahan** dan **Lihat Faktur**. Pastikan dokumen yang terbuka berstatus Siap dibayar dengan total Rp288.000.
4. Untuk ukuran HP, ulangi perintah dengan `--project=chromium-360`. Setelah selesai, lanjutkan dari panel Playwright atau hentikan dengan Ctrl-C, lalu jalankan `pnpm jalur stop`.

Tes otomatis `p14z2-cek-harga.spec.ts` dengan filter `konfirmasi Inventory` menyiapkan Faktur fiktif yang menunggu barang tambahan, mengonfirmasi sebagai Inventory, dan memeriksa total dari akun Owner. Alur lokal memakai hasil baca nota tiruan.

## Diagnosis WebKit CI 47623583746

- Attempt 1 melaporkan 1.006 tes browser dan tiga tes aplikasi lama lulus. Log browser attempt ini tidak memuat kegagalan P11o Inventory atau P3 Owner. Di attempt 2, P11o gagal karena Cetak belum ada saat halaman PO masih menampilkan “Memuat dokumen…”. Retry melewati PO sampai daftar Rencana, lalu habis waktu. Snapshot terakhir menunjukkan kotak Cari fokus dengan nilai kosong. Log hanya melaporkan timeout dan penutupan konteks, sehingga urutan penyebab retry belum dapat dipastikan.
- Kedua percobaan P3 Owner di attempt 2 berhenti setelah membuka Ubah Bahan Baku. Snapshot masih menampilkan “Memuat dokumen…”. Asersi tidak menemukan isian SKU, sehingga nilai SKU kosong atau salah belum sempat diperiksa.
- Snapshot Markdown dibaca langsung dari hasil runner jalur CI. Tidak ada artefak yang diunggah ke run. Spec, fixture, Bahan Baku, Rencana Produksi, dan komponen bersama identik dengan main `f223068` sebelum penyesuaian ini. P14z3 mengubah pembacaan sisa/konversi PO, sedangkan pemuatan detail dan aturan aksi Cetak Inventory tetap memakai jalur yang sama.
- Tes menunggu tabel Barang Dipesan atau Satuan bahan yang menandai layar selesai dimuat sebelum menilai aksi dan nilai. Cari Rencana menunggu data induk dan daftar siap melalui tombol Buat Rencana, memakai helper pengetikan yang memeriksa nilai Cari sebelum memilih rencana. Pada pengujian lokal, pencarian Inventori Stok di P11o juga pernah berakhir dengan kolom Cari kosong. Pencarian itu sekarang menunggu tabel selesai dimuat, memakai helper yang sama, dan tetap membuka varian lewat nama aksi lengkap. Batas durasi tes, cek Cetak/Void, SKU, hasil pencarian, serta alur peran tetap berlaku. Tindakan Konfirmasi Inventory dan Lihat Faktur P14z2 tidak disentuh.
