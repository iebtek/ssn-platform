# P52 · Pengaturan gaji

Pengaturan gaji ada di Head Office › Gaji. Owner dan HRD dapat menyimpan. Manager dapat membuka kedua tab dalam mode baca saja. Kedua RPC memeriksa peran di server. Tabel tarif privat dan memakai RLS. Pengaturan mengambil karyawan dengan Outlet selain Head Office yang belum keluar sebelum awal bulan kerja WIB, termasuk karyawan yang disembunyikan dari Team Outlet. P54 menentukan keanggotaan masing-masing rekap gaji.

## Pola layar

- Tab garis bawah dan tabel mengikuti Atur rute. Tab Per karyawan memakai pencarian dan filter di atas tab seperti Kategori per supplier pada Pengaturan Wallet. Tarif umum menyembunyikan bilah filter.
- Kedua tab memakai `TabelCK` untuk kolom pertama beku, gulir mendatar, dan pagination bersyarat. Keduanya memakai `InputAngka` untuk nominal. Tab Per karyawan mengikuti batas tinggi area gulir dari Harga Produk agar pagination muat bersama bilah simpan. Komponen bersama tetap dipakai apa adanya.
- Bilah Simpan/Batal dan dialog **Buang perubahan?** mengikuti Data Karyawan. Batal memulihkan isian tersimpan dan perpindahan tab meminta konfirmasi jika ada draf. Pencarian, filter, dan pindah halaman dalam tab Per karyawan mempertahankan perubahan yang belum disimpan. Saat Simpan ditolak, Batal lalu Buang memuat ulang tarif dari server. Pola bilah menempel mengikuti CheckPoint.

## Penyimpanan dan kompatibilitas

- Kedua tab disimpan dalam transaksi terpisah. Tab Tarif umum mengirim seluruh tarif. Tab Per karyawan mengirim seluruh isian dari setiap karyawan yang diubah, termasuk baris yang tersembunyi karena filter atau pergantian halaman. Jika satu baris ditolak, perubahan tab itu dibatalkan semua.
- Riwayat tarif menyimpan `berlaku_mulai`, revisi, waktu, dan pelaku. Perubahan menambah revisi. Simpan memeriksa revisi dasar yang dibaca editor untuk mencegah perubahan saling menimpa.
- Data Karyawan dan impor lama tetap memakai `hrd.karyawan.tarif_jam_khusus` dan `setor_tunai_tetap`. Seluruh jalur tulis mempertahankan dua nilai itu beserta riwayatnya dalam satu transaksi. Impor atau pembaruan lama menjaga label, tunjangan khusus, dan loyalitas yang sudah tersimpan. Migrasi membentuk versi awal dari nilai lama yang terisi. Halaman Data Karyawan, berkas akun P59, dan tabel jam kerja P46 tidak diubah.
- Belum ada tarif umum sebelum isian pertama disimpan. Contoh tarif fiktif berada di tes. PM memeriksa baseline produksi terhadap Sheet sebelum go-live.
- **Bulan mulai berlaku** — sesuai keputusan Owner 128, tarif mulai berlaku pada bulan kerja saat disimpan dalam WIB. Periode lama yang masih terbuka tetap memakai tarifnya sendiri. `hrd.bulan_mulai_tarif(waktu)` adalah satu fungsi aturan efektif dalam domain basis data HRD, dipakai oleh Simpan, impor lama, dan layar. Tes SQL memeriksa tengah malam WIB. Kolom `berlaku_mulai` menyimpan tanggal pertama bulan sehingga kebijakan dapat diubah di satu fungsi tanpa mengubah skema. [Keputusan 128](referensi-review-m4/keputusan-review-m4.md#ronde-19-owner-11-des-pertanyaan-draf-brief)

## Kontrak untuk P53

- Masukkan tanggal pertama bulan kerja dalam format `YYYY-MM-01`. P53/P54 dapat membaca `hrd.baca_tarif_gaji(bulan)` dari fungsi server berwenang. Untuk Owner, HRD, dan Manager, RPC `hrd_baca_tarif_gaji({ periode })` mengembalikan data yang sama. Memanggil tanpa periode menambahkan daftar karyawan untuk layar dan flag `boleh_ubah`. Finance mengambil angka lewat layanan rekap P54 sesuai hak aksesnya.
- Bentuk `TarifGajiPeriode` ada di `packages/domain/src/hrd/tarif-gaji.ts`. Hasil memuat `periode`, `umum` (tarif Outlet dan CK beserta revisinya, atau `null` jika belum ada), serta `per_karyawan` menurut ID stabil. Setiap bagian memilih revisi dengan bulan berlaku terbaru sampai bulan yang diminta, lalu revisi terakhir di bulan itu. Jika satu karyawan belum punya versi, pakai `tarifKaryawanKosong`. Saat `umum` kosong, P53 menunggu konfigurasi, atau menerima parameter arsip eksplisit pada jalur uji mundur.
- **Baseline P53/P60.** Bulan sebelum Simpan pertama belum punya tarif umum, sehingga bacaan `umum` mengembalikan `null`. Jika saat go-live masih ada periode lama yang terbuka, P60 perlu jalur pengisian baseline terverifikasi untuk bulan yang tepat. P53 memakai data arsip eksplisit saat uji mundur dan menangani `umum: null` sebagai belum dikonfigurasi. Simpan dari layar tetap mengikuti keputusan 128.
- P53 memasukkan identitas Outlet dan jabatan yang sesuai dengan periode hitung ke `tarifGajiBerlaku`. Nilai kosong berarti pakai standar bila ada. Rp0 menggantikan standar. Label bebas ikut ke rincian dan payslip saat karyawan mendapat tunjangan standar atau memakai nominal tunjangan khusus, termasuk override Rp0. Loyalitas dan Setor tunai masing-masing jatuh ke Rp0 jika kosong. Uang makan dan denda atribut untuk CK ditandai `null`. CK tidak mendapat tunjangan jabatan standar.
- Pakai `nominalLemburGaji` untuk kolom Z. Hari lembur disetujui memakai tarif harian di kedua kelompok. CK juga mendapat bagian menit lembur × tarif per jam ÷ 60, dibulatkan ke Rupiah sebelum dijumlahkan. P47/P50 memasok aturan jam dan denda telat.
- **Pembekuan P54/P57.** Saat menetapkan hasil beku, simpan nilai tarif yang benar-benar dipakai beserta nomor revisi tarif umum dan tarif karyawan jika ada. Rincian beku, pembayaran, dan payslip membaca data beku itu. Bacaan aktif bulan yang sama dapat berubah setelah Simpan berikutnya.

## Perlu keputusan Owner

- Keputusan Owner 129 mengukuhkan cakupan tab Per karyawan. Karyawan yang keluar sebelum awal bulan kerja WIB dikeluarkan dari daftar, jumlah karyawan, dan penyimpanan. Karyawan yang keluar pada bulan itu tetap dapat diatur. Pembacaan tarif untuk periode tertentu tetap menyertakan riwayat tarif.

- Keputusan Owner 130 menetapkan teks “Berlaku mulai bulan <nama bulan>”. Sesuai arahan PM untuk revisi ini, layar masih memakai teks mockup “Dipakai mulai periode berjalan”. Aturan yang berlaku tetap keputusan 128, sehingga periode lama yang masih terbuka mempertahankan tarifnya.

## Sisa untuk PM

- Periksa baseline produksi dan lakukan uji mundur terhadap arsip Sheet bersama P53.
- P54/P57 perlu menguji sendiri bahwa angka yang sudah dibekukan mempertahankan tarif asal setelah ada revisi baru pada periode yang sama.
