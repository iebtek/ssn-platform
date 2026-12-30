# DEV P176-E · Stok Terbuang Outlet

## Kontrak sumber yang dipetakan

- Brief utama `P176-EFG-inventory-outlet.md` mengunci alur Draf → Menunggu persetujuan → Disetujui/Ditolak, revisi Ditolak menjadi Draf yang tidak bisa dihapus, Void beralasan, cetak hanya Disetujui, serta pemeriksaan saldo historis saat Ajukan dan Setujui.
- P176-C menjadi sumber aktif untuk buku stok Outlet. Implementasi memakai `outlet.posisi_stok`, `outlet.stok_saldo`, `outlet.kartu_stok`, `outlet.urutan_posisi_stok`, dan `outlet.terapkan_gerakan_stok` dari migrasi `20261227060000_p176c_opname_outlet.sql`. P176-C juga menjadi pola akses `outlet.periksa_opname`, penguncian outlet/bahan, pembalikan, dan Telat Input.
- P132 menjadi acuan perilaku persetujuan Stok Terbuang di Central Kitchen. P176-E menyimpan kontrak yang sama untuk alasan, riwayat, dan status, dengan buku stok Outlet P176-C sebagai sumber saldo.
- P2a dan migrasi P146-1b menjadi sumber pasangan bahan–outlet, satuan, konversi server, saldo, dan harga. Satuan historis disalin ke baris dokumen saat Simpan.
- PRD Logistik Pengantaran dan P139 menetapkan bahwa semua Mutasi yang Final masuk Pengantaran barang, Draf tidak membuat tugas, dan tugas memiliki bukti ambil/serah. P176-E tidak membuat atau mengubah tugas pengantaran. Kontrak itu ditinggalkan untuk P176-F/G sesuai brief.

## Pemakai, skema, RPC, RLS, dan wilayah berkas

- Pemakai layar ada di `apps/web/app/outlet/stok-terbuang/`. Owner, Manager, dan Purchasing dapat memutuskan. Crew dibatasi ke outlet sesi. Finance membaca dan mencetak saja. Hak ini diperiksa ulang di server.
- Migrasi baru adalah `supabase/migrations/20261230060000_p176e_stok_terbuang_outlet.sql`.
- Tabel privatnya adalah `outlet.stok_terbuang`, `outlet.stok_terbuang_baris`, `outlet.stok_terbuang_riwayat`, `outlet.nomor_stok_terbuang`, dan `outlet.aksi_stok_terbuang`. Semua tabel mengaktifkan RLS, mencabut akses langsung, dan hanya RPC publik yang diberi `EXECUTE` ke `authenticated`.
- RPC publiknya adalah `outlet_opsi_terbuang`, `outlet_daftar_terbuang`, `outlet_detail_terbuang`, `outlet_simpan_terbuang`, dan `outlet_aksi_terbuang`. Aksi tunggal menangani Setujui, Tolak, Hapus Draf, dan Void dengan token permintaan idempoten.
- `outlet.stok_tersedia_terbuang` menghitung saldo dari tanggal dokumen sampai posisi setelahnya, termasuk patokan Selisih Hitung. `outlet.proses_stok_terbuang` hanya menulis kartu pada Setujui atau Void. Draf, Ajukan, Tolak, dan kegagalan tetap tanpa gerakan saldo.
- Wilayah UI mengubah menu Outlet di `apps/web/app/gaya/workspaces.ts` dan penjaganya di `workspaces.test.mjs`, kontrak RPC di `packages/db/src/database.types.generated.ts`, layar baru, tes `supabase/tests/p176e_stok_terbuang_outlet.test.sql` dan `tests/p176e-stok-terbuang-outlet.spec.ts`, serta bukti di `docs/modul/outlet/qa-screenshot/P176-E/`.

## Implementasi dan pola UI

- Daftar meniru Stok Opname Outlet dan Purchase Order Outlet dengan `TabelCK`, filter bersama, status sebelum Aksi, dan pagination bersama. Nomor dokumen berupa teks biasa dan detail dibuka lewat Aksi.
- Detail/form meniru `BilahAksi`, `DialogHapus`, `DialogVoid`, `KartuCatatan`, `PilihTanggal`, `Pilihan`, `InputAngka`, dan tabel bersama dari Stok Opname/Purchase Order. Detail tersimpan baca saja. Catatan berada di kartu paling bawah.
- Pesan hasil aksi dikelola dari induk halaman sehingga satu aksi menghasilkan satu pesan setelah RPC selesai.
- Keputusan teknis memakai satu RPC aksi untuk menjaga idempotensi dan revisi dalam satu pintu server. Tidak ada keputusan bisnis baru yang diambil.

## Koreksi review terakhir

- `outlet_aksi_terbuang` kini membatasi Void di server ke Owner, Manager, dan Purchasing. Tombol Void di daftar/detail memakai matriks yang sama, sehingga Crew dan Finance hanya membaca atau mencetak sesuai haknya.
- Detail RPC yang berisi `bahan_id` dan `pesan` dipetakan oleh `rincianGalatBaris` ke baris bahan. Form mempertahankan isian dan menampilkan pesan pada baris yang salah.
- Foto wajib per barang diturunkan dari LOCK CK-2/P132 dan pola privat P176-D. Outlet memakai bucket privat `outlet-terbuang-foto`, JPEG maksimal 2 MB, signed URL, dan jalur `dokumen_id/baris_id.jpg`. RPC mengikat foto ke `foto_path`, mempertahankan foto saat revisi Draf/Ditolak, dan menolak Ajukan bila objek foto per baris belum ada.
- Form menyimpan Draf lebih dahulu ketika perlu mendapatkan ID baris, mengunggah foto, lalu menyimpan ulang atau Ajukan. Foto lama tidak dibuang saat revisi. Tidak ada perubahan pada buku stok, hak Setujui/Tolak, P176-F/G, Production, atau Staging.

## Kontrak yang diuji

- Draf tidak mengubah saldo atau kartu stok.
- Ajukan memeriksa saldo historis tanpa menulis gerakan. Setujui memeriksa ulang lalu mengurangi saldo tepat sekali pada tanggal dokumen.
- Setujui ulang dengan token yang sama mengembalikan hasil yang sama dan tidak menggandakan kartu.
- Tolak menyimpan alasan dan riwayat. Draf revisi Ditolak boleh diperbaiki, tetapi tidak boleh dihapus.
- Void beralasan menambah kartu `Void Terbuang`, membalik gerakan pada tanggal asal, dan menutup cetak.
- Finance ditolak menulis atau memutuskan. Cetak ditolak selain status Disetujui.

## Sisa untuk PM

- P176-F dan P176-G belum diimplementasikan sesuai batas tugas.
- CI tiga proyek, login Google sungguhan, iPhone asli, printer fisik, dan data Staging belum diuji.
- Build Turbopack default tidak memberi kemajuan pada mesin ini. Build akhir diverifikasi dengan `next build --webpack` melalui jalur build lokal.
- Koreksi kedua belum diuji dengan Supabase lokal pada jalur ini karena aturan bersama menetapkan hanya C#1 yang menyalakan Supabase sebelum P3a. pgTAP dan browser akan dijalankan oleh CI setelah push.

## Diagnosis CI SHA 814ccd52 dan koreksi tindak lanjut

- Run `52675505737` gagal pada `check` langkah `pnpm jalur test-db`, serta WebKit shard 1 dan 2 pada langkah browser. Build Staging berhasil.
- Akar teknis tiga bukti adalah policy storage Outlet yang menjalankan `exists` langsung pada tabel privat `outlet.stok_terbuang_baris` dari konteks `authenticated`. Policy storage tidak boleh mengandalkan hak SELECT tabel privat. Upload mendapat HTTP 400, validasi foto tidak menemukan objek, lalu alur browser turunannya tidak menemukan status Menunggu persetujuan.
- Koreksi ini memindahkan pemeriksaan baris Draf ke fungsi `security definer` `outlet_izin_foto_terbuang` dan pemeriksaan hapus ke `outlet_izin_hapus_foto_terbuang`. Policy hanya memanggil fungsi tersebut, sehingga akses tabel privat tetap tertutup dan hak Outlet tetap diperiksa melalui `outlet.periksa_opname`.
