# DEV P11c · Sambung Acuan dan impor resep

Acuan Produksi, riwayat versi, Kemasan jual, kategori, dan Acuan Packing memakai RPC dan view CK. Daftar dan katalog mengikuti sesi serta cache CK seperti Bahan Baku. Detail resep memakai modal dari server, termasuk salinan harga versi Diganti. Draf yang sedang diedit memakai hitungan domain dan harga terkini. Pembuatan produk baru menunggu Simpan Draf atau Aktifkan. Jika simpan lanjutan gagal setelah produk dibuat, ID hasil pembuatan dipakai kembali selama form terbuka.

Impor mengikuti dialog Bahan Baku. Owner memeriksa satu tab HPP Database di peramban, melihat ringkasan dan nama yang perlu ditinjau, lalu mengirim calon Draf. Produk yang belum cocok unik di master dikeluarkan dari pengiriman dan dihitung sebagai dilewati. Server mengulang pemeriksaan dan menentukan hasil akhir, termasuk melewati produk yang sudah memiliki versi atau tercatat pernah diimpor. Aktivasi hasil impor yang ditandai perlu ditinjau memerlukan konfirmasi. Berkas sumber tetap di laptop.

Status Produk ditampilkan baca saja. RPC saat ini menyediakan Nonaktifkan bagi Owner/Manager lewat dialog Hapus produk yang sudah dipakai. Menyalakan kembali produk lewat sakelar memerlukan kontrak server tersendiri. Lencana Prototipe tetap tampil.

## K2 · Hasil cek workbook

`python3 scripts/ck/cek-impor-resep.py --masalah` menghasilkan 28 Draf, 10 usulan varian Kemasan jual, 24 Draf perlu ditinjau, dan 0 usulan Acuan Packing lengkap. Sebanyak 18 Produk belum memiliki usulan Kemasan jual.

- Parser menghitung 96 nama sumber sebelum filter Dagang. Menghitung ulang dengan aturan yang sama dan menyertakan **Bumbu Kuah Creamy Kerry** menghasilkan 99. Tiga nama tambahannya adalah **CK Cheese kerry Pure**, **CK Keju Bubuk Kerry Mix**, dan **Premix F**. **Kulit sisa produksi Minyak Bawang** masuk laporan usulan hasil sampingan. Parser tidak melaporkan bahan tanpa padanan pada Draf yang dihasilkan.
- Dari 16 produk historis, hasil real awal kosong pada **CK-Cilok**, **CK-Tahu Cirawang**, **CK-Bakso Keju**, dan **CK-Kulit Ayam Krispi**. **CK-Adonan Wonton** mendapat hasil real awal dari koreksi yang tercatat. Total yang dihasilkan parser menjadi 13.
- **Bumbu Kuah Creamy Kerry** muncul sebagai keputusan Owner. **CK-Dimsum Goreng Keju** perlu keputusan terkait Adonan Wonton tanpa daun Pre.
- Isi dan komposisi belum lengkap pada **CK-Minyak Bawang 150ml**, **CK-Minyak Bawang 250ml**, **CK-Chili Oil Dimsum 10ml**, **CK-Chili Oil Dimsum 250ml**, **CK-Chili Oil Dimsum 300ml**, **CK-Wonton 10pcs**, **CK-Dimsum 10pcs**, **CK-Dimsum Goreng Keju 4pcs**, **CK-Saos Mentai 70g**, dan **CK-Saos Mentai 250g**.

Fixture Bumbu Kencur di P11a menguji hasil produksi, sementara fixture modal per porsi belum memiliki data lengkap untuk membuktikan angka pembanding P11c. Lihat DEV-P11a.

## Sisa untuk PM

- Inventaris tes yang terikat data prototipe dicatat di QA-P11c.
- Owner dapat meninjau hasil K2, termasuk keputusan tentang Bumbu Kuah Creamy Kerry, sebelum impor Staging.
- Uji paralel sempat menemukan deadlock saat penyiapan data memanggil RPC lama `ck_impor_awal` bersamaan dengan perubahan Acuan. Persiapan tes kini memakai RPC per-record dan seed harga lokal. Urutan kunci RPC impor data induk perlu diperiksa sebelum menjadwalkan impor data induk dan perubahan Acuan bersamaan.
