# QA P84 · Revisi uji Alur 1

## Hasil uji

| Butir | Hasil dan bukti |
|---|---|
| 1 · Istilah | Lulus. P21b dan P59 memeriksa pilihan Crew, label tabel, filter, dan riwayat akun. P52 memeriksa label kolom tarif. Revisi final memeriksa nama ruang kerja dan Beranda, Privasi, Semua Crew di Broadcast, serta Crew Outlet untuk Dokumen dengan nilai server `team_outlet`. |
| 2 · Menu HRD | Lulus. P35 mengecek tautan dan akses langsung untuk Owner, Manager, HRD, Finance, Logistik, Inventory, Purchasing, dan Crew. Jejak halaman Periode gaji mengikuti HRD → Gaji. Laci HP diuji di Chromium. Sidebar ciut diuji dengan Enter dan panah kanan sampai Periode gaji terbuka. |
| 3 · Header tunjangan | Lulus. P55 memeriksa tenggat TF 2 tetap tampil dan kedua teks yang dihapus sudah tidak tampil. |
| 4 · Tarif umum | Lulus. P52 mengukur posisi kotak isian tiap kolom pada baris Tarif per jam dan Lembur. Selisih paling banyak 1 px. Teks cek lembur CK sesuai M6. |
| 5 · Jam kerja | Lulus. P50 menguji dua mode tampilan Outlet/CK, simpan versi CK dengan nominal lama, validasi tanggal mundur, Batal, dan akses Manager. WebKit sempat melewati batas waktu pada pemilih tanggal dan lulus saat tes diulang tersendiri. |
| 6 · Pemilih bulan | Lulus. P50 memeriksa 12 tombol, bulan yang dikunci, panah tahun, dan pemilihan via Enter. |
| 7 · Omzet per Outlet | Lulus. P50 memeriksa empat kolom, perpindahan Outlet, serta tanda Abaikan yang terbawa saat berganti Outlet dan impor ulang. |
| 8 · Konfirmasi impor | Lulus. P50 memeriksa hari baru, sama, dan perubahan omzet pada hari yang sudah ada. Simpan nonaktif untuk berkas Beda dan Batal tidak memanggil penyimpanan. Tangkapan 360 px menunjukkan lembar penuh. Tes browser memakai berkas Excel fiktif dan respons simpan terkontrol. |
| 9 · Periode gaji | Lulus. P54 menguji pilih bulan lain, tahap TF 2, tautan Transfer, tautan Temuan termasuk Banding/Izin di HP, izin Finance, rekap, dan penutupan periode. Saat QA, kolom pertama menutupi tautan Temuan di HP. Lebar keterangan diperbaiki dan klik tautan lulus pada pengujian ulang. |
| 10 · Kartu ringkasan | Lulus. P13f menguji pilihan jadul yang tersimpan tetap mulai tertutup dan tes P49 membuktikan kartu kembali tertutup setelah berpindah halaman. Tangkapan menunjukkan keadaan tertutup dan terbuka. P28 membuktikan empat langkah onboarding Crew langsung terlihat tanpa tombol lipat. Panel Temuan tampil langsung. |
| 11 · Jarak bawah | Lulus. P84 membandingkan Supplier (tabel bersama) dengan Inventori Stok. Tes keseragaman daftar membandingkan 14 menu CK di kedua lebar. Pengukuran manual bawah pagination Omzet serta catatan Denda telat dan Tanggal merah masing-masing 16 px di 360 dan 1280 px. |

### Lingkungan dan cakupan

- Jalur lokal 2. Typecheck lulus untuk empat paket. Lint lulus dengan tiga peringatan lama pada arsip mockup dan panel runner. Vitest melaporkan 420 lulus dan dua dilewati. Tes Node dan build statis lulus.
- Playwright Chromium 360/1280 mencakup 148 skenario lulus setelah tiga kegagalan awal diuji ulang, dengan empat dilewati. Dua kegagalan awal pada daftar CK terjadi sebelum pengukuran karena penyimpanan contoh belum aktif. WebKit 360 mencakup 28 skenario lulus setelah pengujian ulang, dengan satu dilewati.
- Setelah keputusan final Owner, typecheck, lint, tes unit, dan build kembali lulus. Chromium 360/1280 menghasilkan 96 lulus dan dua dilewati pada paket tes label, akses, dan onboarding.
- Tujuh tes regresi kartu (P13b, P13c, P13e, P14b, P15b, P22, P22b) memperhitungkan keadaan tertutup setelah muat ulang atau saat tab kartu dipasang kembali. Semuanya lulus di Chromium 360/1280 dan WebKit 360, total 21 skenario. Tes cek harga juga lulus dengan Edge lokal mode contoh. Tes Faktur tetap memeriksa hasil simpan saat kembali dari formulir yang menggunakan daftar yang masih terpasang.
- Audit browser 55 rute di tiap ukuran menemukan 49 rute bertabel atau berkartu. Tidak ada limpahan halaman pada ukuran yang diukur. Sepuluh pagination yang muncul punya jarak bawah minimal 16 px. Form Banding Crew lokal menampilkan pesan pembatasan pada data contoh; alur Banding bukan bagian revisi ini.
- Tes Edge lokal periode gaji dilewati pada putaran ini, begitu juga skenario dengan alamat aplikasi lama. Penyimpanan dan RLS Staging, berkas Majoo asli, login Google nyata, dan perangkat fisik belum diuji. CI cabang diperiksa PM setelah push.

## Langkah uji Owner di HP

1. Masuk ke HRD → Jadwal → Pengaturan jadwal → Omzet Majoo. Pilih berkas, lihat angka Hari baru, lalu simpan. Buka kembali berkas yang sama dan cek angka Sama. Coba berkas dengan omzet berbeda pada tanggal yang sama, lalu tekan Batal dan pastikan tabel belum berubah.
2. Pindah tab Outlet, lalu cek apakah Abaikan pada tanggal yang sama berlaku di tiap Outlet. Buka pemilih bulan. Kembali ke Jam kerja dan buka Ubah untuk Outlet dan CK untuk mengecek tulisan lembur serta tautan Pengaturan gaji.
3. Buka laci menu dan masuk ke HRD → Gaji. Periksa Periode gaji, Tarif umum, dan Tunjangan/Penyesuaian. Buka Analisa di Jadwal, pindah halaman, lalu kembali ke Jadwal dan cek kartu tertutup lagi.
4. Gulir ke kaki Denda telat, Tanggal merah, dan Omzet dengan lebih dari 25 hari. Pastikan catatan atau pagination punya ruang sebelum tepi bawah.

## Tangkapan layar terang

Tangkapan diambil dari sesi UI lokal dengan data contoh.

| Layar | HP | Laptop |
|---|---|---|
| Akses akun dan riwayat peran Crew | [360 px](qa-screenshot/p84/akses-crew-360.png) | [1280 px](qa-screenshot/p84/akses-crew-1280.png) |
| Ruang kerja Crew dan Beranda Crew | [360 px](qa-screenshot/p84/ruang-kerja-crew-360.png) | [1280 px](qa-screenshot/p84/ruang-kerja-crew-1280.png) |
| Privasi Crew | [360 px](qa-screenshot/p84/privasi-crew-360.png) | [1280 px](qa-screenshot/p84/privasi-crew-1280.png) |
| Sasaran Semua Crew di Broadcast | [360 px](qa-screenshot/p84/broadcast-pemilih-crew-360.png) | [1280 px](qa-screenshot/p84/broadcast-pemilih-crew-1280.png) |
| Cakupan Crew Outlet di Dokumen | [360 px](qa-screenshot/p84/atur-dokumen-360.png) | [1280 px](qa-screenshot/p84/atur-dokumen-1280.png) |
| Langkah onboarding selalu terbuka | [360 px](qa-screenshot/p84/onboarding-baru-360.png) | [1280 px](qa-screenshot/p84/onboarding-baru-1280.png) |
| Menu HRD untuk Owner | [360 px](qa-screenshot/p84/menu-owner-360.png) | [1280 px](qa-screenshot/p84/menu-owner-1280.png) |
| Menu HRD untuk Finance | [360 px](qa-screenshot/p84/menu-finance-360.png) | [1280 px](qa-screenshot/p84/menu-finance-1280.png) |
| Tunjangan/Penyesuaian | [360 px](qa-screenshot/p84/tunjangan-360.png) | [1280 px](qa-screenshot/p84/tunjangan-1280.png) |
| Tarif umum | [360 px](qa-screenshot/p84/tarif-umum-360.png) | [1280 px](qa-screenshot/p84/tarif-umum-1280.png) |
| Tarif per karyawan | [360 px](qa-screenshot/p84/tarif-per-karyawan-360.png) | [1280 px](qa-screenshot/p84/tarif-per-karyawan-1280.png) |
| Jam kerja | [360 px](qa-screenshot/p84/jam-kerja-360.png) | [1280 px](qa-screenshot/p84/jam-kerja-1280.png) |
| Ubah jam kerja Outlet | [360 px](qa-screenshot/p84/ubah-jam-outlet-360.png) | [1280 px](qa-screenshot/p84/ubah-jam-outlet-1280.png) |
| Ubah jam kerja CK | [360 px](qa-screenshot/p84/ubah-jam-ck-360.png) | [1280 px](qa-screenshot/p84/ubah-jam-ck-1280.png) |
| Pemilih bulan | [360 px](qa-screenshot/p84/pemilih-bulan-360.png) | [1280 px](qa-screenshot/p84/pemilih-bulan-1280.png) |
| Omzet harian per Outlet | [360 px](qa-screenshot/p84/omzet-harian-360.png) | [1280 px](qa-screenshot/p84/omzet-harian-1280.png) |
| Omzet dengan pagination | [360 px](qa-screenshot/p84/omzet-pagination-360.png) | [1280 px](qa-screenshot/p84/omzet-pagination-1280.png) |
| Konfirmasi hari baru | [360 px](qa-screenshot/p84/konfirmasi-hari-baru-360.png) | [1280 px](qa-screenshot/p84/konfirmasi-hari-baru-1280.png) |
| Konfirmasi menimpa | [360 px](qa-screenshot/p84/konfirmasi-menimpa-360.png) | [1280 px](qa-screenshot/p84/konfirmasi-menimpa-1280.png) |
| Periode gaji | [360 px](qa-screenshot/p84/periode-gaji-360.png) | [1280 px](qa-screenshot/p84/periode-gaji-1280.png) |
| Langkah aktif Periode gaji | [360 px](qa-screenshot/p84/periode-langkah-360.png) | [1280 px](qa-screenshot/p84/periode-langkah-1280.png) |
| Temuan Periode gaji | [360 px](qa-screenshot/p84/periode-temuan-360.png) | [1280 px](qa-screenshot/p84/periode-temuan-1280.png) |
| Denda telat dan catatan kaki | [360 px](qa-screenshot/p84/denda-telat-360.png) | [1280 px](qa-screenshot/p84/denda-telat-1280.png) |
| Tanggal merah dan catatan kaki | [360 px](qa-screenshot/p84/tanggal-merah-360.png) | [1280 px](qa-screenshot/p84/tanggal-merah-1280.png) |
| Kebutuhan orang | [360 px](qa-screenshot/p84/kebutuhan-orang-360.png) | [1280 px](qa-screenshot/p84/kebutuhan-orang-1280.png) |
| Butuh per hari | [360 px](qa-screenshot/p84/butuh-per-hari-360.png) | [1280 px](qa-screenshot/p84/butuh-per-hari-1280.png) |
| Analisa Jadwal tertutup | [360 px](qa-screenshot/p84/analisa-jadwal-tertutup-360.png) | [1280 px](qa-screenshot/p84/analisa-jadwal-tertutup-1280.png) |
| Analisa Jadwal terbuka | [360 px](qa-screenshot/p84/analisa-jadwal-terbuka-360.png) | [1280 px](qa-screenshot/p84/analisa-jadwal-terbuka-1280.png) |
| Data Karyawan tertutup | [360 px](qa-screenshot/p84/data-karyawan-tertutup-360.png) | [1280 px](qa-screenshot/p84/data-karyawan-tertutup-1280.png) |
| Data Karyawan terbuka | [360 px](qa-screenshot/p84/data-karyawan-terbuka-360.png) | [1280 px](qa-screenshot/p84/data-karyawan-terbuka-1280.png) |
| Maintenance tertutup | [360 px](qa-screenshot/p84/maintenance-tertutup-360.png) | [1280 px](qa-screenshot/p84/maintenance-tertutup-1280.png) |
| Maintenance terbuka | [360 px](qa-screenshot/p84/maintenance-terbuka-360.png) | [1280 px](qa-screenshot/p84/maintenance-terbuka-1280.png) |
| Tugas maintenance tertutup | [360 px](qa-screenshot/p84/tugas-maintenance-tertutup-360.png) | [1280 px](qa-screenshot/p84/tugas-maintenance-tertutup-1280.png) |
| Tugas maintenance terbuka | [360 px](qa-screenshot/p84/tugas-maintenance-terbuka-360.png) | [1280 px](qa-screenshot/p84/tugas-maintenance-terbuka-1280.png) |
| Laporan CheckPoint tertutup | [360 px](qa-screenshot/p84/laporan-checkpoint-tertutup-360.png) | [1280 px](qa-screenshot/p84/laporan-checkpoint-tertutup-1280.png) |
| Laporan CheckPoint terbuka | [360 px](qa-screenshot/p84/laporan-checkpoint-terbuka-360.png) | [1280 px](qa-screenshot/p84/laporan-checkpoint-terbuka-1280.png) |
| Faktur Pembelian tertutup | [360 px](qa-screenshot/p84/faktur-pembelian-tertutup-360.png) | [1280 px](qa-screenshot/p84/faktur-pembelian-tertutup-1280.png) |
| Faktur Pembelian terbuka | [360 px](qa-screenshot/p84/faktur-pembelian-terbuka-360.png) | [1280 px](qa-screenshot/p84/faktur-pembelian-terbuka-1280.png) |
| Stok Opname tertutup | [360 px](qa-screenshot/p84/stok-opname-tertutup-360.png) | [1280 px](qa-screenshot/p84/stok-opname-tertutup-1280.png) |
| Stok Opname terbuka | [360 px](qa-screenshot/p84/stok-opname-terbuka-360.png) | [1280 px](qa-screenshot/p84/stok-opname-terbuka-1280.png) |
| Log Produksi tertutup | [360 px](qa-screenshot/p84/log-produksi-tertutup-360.png) | [1280 px](qa-screenshot/p84/log-produksi-tertutup-1280.png) |
| Log Produksi terbuka | [360 px](qa-screenshot/p84/log-produksi-terbuka-360.png) | [1280 px](qa-screenshot/p84/log-produksi-terbuka-1280.png) |

Tambahan [submenu HRD lewat keyboard](qa-screenshot/p84/submenu-keyboard-1280.png).
