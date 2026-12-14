# PRD — HRD M3: Maintenance, Logistik, dan Ambil barang

> Draf 10 Des 2026, disusun PM dari kode Apps Script (`operations/Maintenance.js`, `Logistik.js`, `Inventory.js`, `kpi/KPI Maintenance.js`) **dan** rumus di Sheet "KPI & Log HO" (tab `Log_Kerusakan`, `Log_Berangkat`, `Log_Tiba`, `Parameter_Rute`, `Master_KPI`), ditambah keputusan Owner 10 Des. Mockup: `referensi-mockup/mockup-hrd-v3-m0-m3.html` bagian M3. Belum ada izin implementasi.

**Tujuan:** memindahkan tugas lapangan Head Office (perbaikan, pengiriman, pengambilan barang) dari Sheet dan form anonim ke aplikasi dengan bukti foto, lokasi, dan jam server, supaya hasilnya bisa dinilai (KPI dan tunjangan) tanpa menyunting Sheet.

## 1. Peran dan menu

| Peran | Menu |
|---|---|
| Crew outlet (pelapor) | Team Outlet › **Lapor kerusakan** (menu 1) |
| Owner, Manager | Head Office › **Maintenance** (menu 2: validasi dan verifikasi); Logistik › **Laporan CheckPoint**, **Atur rute** |
| Pelaksana maintenance | Head Office › **Tugas maintenance** (menu 3) |
| Logistik | Head Office › Logistik › **CheckPoint**, **Ambil barang** |
| Purchasing | Faktur pembelian: bagian **Pengambilan barang** dan konfirmasi Tidak bisa diambil |

Pelaksana maintenance memakai peran **Logistik** (seperti operasional sekarang). Maintenance dan Logistik adalah dua grup menu terpisah di Head Office. Request jemput barang milik Inventory **dihapus**.

## 2. Maintenance

### Alur
1. **Lapor** (Crew outlet): outlet, lokasi (termasuk Kendaraan dan Lainnya), nama aset, deskripsi, 1–3 foto, jam server. Status awal **Perlu validasi**. Laporan palsu ditahan oleh validasi: yang belum divalidasi tidak dihitung apa pun.
2. **Validasi** (Owner/Manager, Detail 1): Validasi = Valid, Tidak valid, atau Dobel; Tingkat = Ringan, Sedang, Berat, Di luar kategori; Pelaksana = Sendiri atau Vendor; **Jatuh tempo SLA**. Tidak valid atau Dobel = Dikecualikan, tidak masuk hitungan.
3. **Nominal tunjangan** otomatis dari Tingkat dan Pelaksana (tabel di bawah). Di luar kategori atau penyesuaian: nominal manual **wajib** dengan catatan validasi. Nominal terlihat oleh Owner, Manager, dan pelaksana (Owner 10 Des).
4. **Pengerjaan** (pelaksana, Detail 3): tidak ada tombol Mulai. **Simpan draf** pertama (foto dan catatan tanpa menandai selesai) mencatat jam mulai dari server dan mengubah status jadi Ditangani; lalu Selesai dengan minimal 1 foto dan catatan. Langsung Selesai tanpa draf: jam mulai sama dengan jam selesai (Owner 10 Des).
5. **Verifikasi** (Owner/Manager, Detail 2): Sesuai atau Belum sesuai. Belum sesuai wajib beralasan, laporan kembali ke Tugas maintenance pelaksana (Detail 4) dengan alasan tampil di atas. Waktu verifikasi tercatat otomatis.
6. **Koreksi manual** pada status akhir tetap ada (Owner/Manager, alasan wajib): Selesai, Belum selesai, Dikecualikan.
7. **Sesuai / Belum sesuai** bisa langsung dari baris daftar, termasuk beberapa laporan sekaligus (centang). Satu alasan Belum sesuai berlaku untuk semua yang dipilih. Validasi tidak bisa massal karena butuh tingkat, pelaksana, dan jatuh tempo per laporan. **Kotak centang hanya aktif pada baris Perlu verifikasi** (di Laporan CheckPoint: hanya Perlu dicek), supaya satu aksi massal selalu berlaku untuk semua yang dipilih.

Status akhir: Koreksi bila ada; Tidak valid/Dobel = Dikecualikan; Valid + belum mulai = Diteruskan (tampil Belum dikerjakan); mulai = Ditangani; selesai = Selesai (menunggu verifikasi); lalu Terverifikasi.

### Nominal tunjangan per laporan
| Tingkat | Sendiri | Vendor |
|---|---|---|
| Ringan | Rp25.000 | Rp10.000 |
| Sedang | Rp50.000 | Rp25.000 |
| Berat | Rp100.000 | Rp50.000 |
| Di luar kategori | manual | manual |

Angka ini isian pemilik (tab `Master_KPI`), bukan kode: di aplikasi harus bisa diubah Owner.

### SLA dan KPI (aturan di Sheet)
- **Jatuh tempo SLA** diisi validator per laporan. Tidak ada pengecekan atau pengingat SLA berkala (koreksi Owner 10 Des; pemicu 30 menit di Apps Script tidak dipakai). Label **Lewat SLA** dihitung saat layar dibuka.
- Bulan sebuah laporan = bulan **jatuh tempo SLA**. Yang dinilai: laporan Valid dengan Tingkat, Pelaksana, dan Jatuh tempo lengkap.
- **Selesai** = pelaksana menandai Selesai **dan** Owner/Manager memverifikasi Sesuai.
- Skor bulan = laporan selesai ÷ laporan dinilai. **Pokok maintenance** = skor × maks pokok (isian pemilik, saat ini Rp150.000), dibulatkan Rp1.000.
- **Tunjangan** = nominal tiap laporan selesai yang jam Selesai-nya ≤ Jatuh tempo SLA. Selesai terlambat tetap selesai untuk pokok, tunjangan Rp0.
- Lintas bulan: belum selesai sampai akhir bulan jatuh tempo = gagal di bulan itu; bila selesai dan terverifikasi bulan berikutnya, dihitung selesai di bulan jatuh temponya dengan tunjangan Rp0, tanpa hukuman ganda. Laporan tetap di Tugas maintenance sampai selesai terverifikasi atau Dikecualikan.
- Status bulan: Menunggu verifikasi (n), Berjalan, Tidak ada laporan, Final. Hanya Final dibaca payroll (M5); bulan terkunci tidak dihitung ulang.
- Foto disimpan 60 hari (ikut aturan K8 peta migrasi).

## 3. Logistik

### CheckPoint pengiriman (Logistik)
- **Berangkat** dari Central Kitchen dan **Tiba** di tiap outlet: foto kamera, GPS, **jam server**. Offline: antrean di HP, jam HP, ditandai offline, terkirim otomatis maksimal 3 hari; Owner memeriksa sampling. Catatan yang dikirim lewat antrean offline, atau yang jam HP-nya berselisih lebih dari **5 menit** dari jam server, selalu masuk **Perlu dicek** (tidak langsung Tepat); Laporan punya penanda dan filter Offline, Detail menampilkan jam HP dan jam server (Owner 10 Des 2 A).
- Jam dibandingkan batas di Atur rute: **Tepat** atau **Telat**; telat wajib memilih penyebab. Urutan tiba dihitung otomatis dari urutan kedatangan.
- Di luar radius atau GPS bermasalah (checkpoint dilakukan tetapi lokasinya gagal terbaca): **Perlu verifikasi**, alasan wajib. Tanpa koreksi, tidak dihitung tepat sampai dicek.
- Tidak ada catatan sama sekali pada hari rute = dihitung tidak tepat waktu.
- **Pengiriman di luar jadwal** (kasus khusus) **tetap dihitung** (Owner 10 Des): bukan hari rute atau outlet di luar rute tetap bisa dicatat seperti biasa, ditandai **Di luar jadwal** (tanpa batas jam), masuk Perlu dicek. **Setujui** = dihitung satu pemberhentian tepat waktu; **Tolak** = tidak dihitung sama sekali (tanpa hukuman). Berbeda dari Apps Script, yang menandainya Tidak dihitung kecuali sudah didaftarkan sebagai Tambah rute.

- Titik GPS dan radius Central Kitchen serta outlet mengikuti tabel titik di Sheet lama (dipakai juga absensi).

### Laporan CheckPoint (Owner/Manager)
Satu layar Berangkat dan Tiba; filter Bulan, Jenis, Outlet, Status; kartu ringkasan berisi tabel (Perlu dicek, Telat bulan ini); **Setujui / Tolak** (Owner 10 Des) langsung di baris dan bisa beberapa sekaligus (Setujui = lokasi diterima, status mengikuti jam; Tolak = tidak dihitung tepat, alasan wajib); Detail memuat foto dan lokasi; **Koreksi** (Tepat, Telat, Tidak dihitung) dengan alasan; Barang lengkap dicentang Owner saat sampling.

### Atur rute (Owner/Manager)
- Hari rute berlaku hanya bila barisnya terisi. Isi sekarang: **Selasa** outlet 01–04, berangkat 09.00, tiba 09.30, 12.30, 15.30, 17.30; **Jumat** outlet 01 dan 05, berangkat 14.00, tiba 14.30 dan 16.30.
- **Pengecualian**: Tidak jalan (libur), Diganti (pelaksana tidak masuk, tanggal tidak dihitung), Tambah rute (outlet dan batas jam sendiri). Tanggal Tidak jalan atau Diganti tidak bisa dipilih sebagai tanggal ambil di Faktur.

### Ambil barang lewat Faktur pembelian
- Menggantikan Request jemput barang (Inventory). Saat Purchasing membuat faktur ia mengisi: **Diambil tim Logistik** (ya/tidak), **Ambil kapan**, **Diantar ke** (Central Kitchen, 5 outlet, atau **Alamat lain** dengan isian alamat wajib; alamat lain tanpa cek radius dan tidak ikut penilaian rute), catatan. Kolom Barang di daftar Logistik dibuat lebar: dua baris lalu “+N lainnya”.
- Logistik melihat daftar di **Ambil barang**: **Sudah diambil** (foto, lokasi, jam server) atau **Tidak bisa diambil** (Supplier tutup, Barang belum siap, Lainnya; foto atau lokasi). Lokasi hanya dicatat, tanpa radius. Aksi boleh di luar hari ambil dengan centang konfirmasi, dicatat "di luar jadwal".
- **Konfirmasi Tidak bisa diambil** oleh Purchasing (pembuat faktur): Terima (tidak dihitung gagal) atau Tolak (dihitung tidak terambil); tanpa tanggapan 3 hari otomatis diterima. (Owner 10 Des, menggantikan Inventory.)
- Status akhir: Koreksi owner bila ada (Terambil, Tidak terambil, Dikecualikan, Dibatalkan); rute Tidak jalan/Diganti = Dikecualikan; tidak terambil sampai tanggalnya lewat = Tidak terambil.
- Perubahan di Faktur pembelian menyentuh area Central Kitchen: brief terpisah dan wajib mengikuti halaman Faktur yang ada.

Pemberitahuan laporan baru, tugas baru, dan Belum sesuai: **lonceng di aplikasi saja** (Owner 10 Des).

### KPI Logistik (dihitung dan ditampilkan nanti di modul KPI, M3 hanya menyediakan datanya; Owner 10 Des)
Parameter di Sheet (isian pemilik, tab `Master_KPI`): Berangkat bobot 15, toleransi telat 2 kali per bulan; Tiba tepat waktu bobot 25, target 90%; Barang lengkap bobot 25, target 95%, minimal 8 pemberhentian disampling per bulan; Penjemputan supplier bobot 35, target 90%; maksimal tunjangan Rp300.000; skor di bawah 60% = Rp0.

> **Owner 14 Des 2026 (P91):** pencatatan Berangkat dihapus dari aplikasi. Bobot Berangkat (15) **belum diputuskan** penggantinya; wajib ditanyakan ke Owner sebelum modul KPI dibuat. Angka di atas adalah aturan Sheet lama.

## 4. Data (sketsa, skema `hrd`)
`kerusakan` (laporan, validasi, tingkat, pelaksana, jatuh tempo, nominal otomatis/manual, catatan, mulai, selesai, verifikasi, alasan, koreksi, foto laporan dan selesai), `log_berangkat`, `log_tiba`, `rute_param`, `rute_pengecualian`, `ambil_barang` (terhubung ke faktur), `param_maintenance` (nominal, maks pokok, pembulatan). Foto di penyimpanan Supabase dengan masa simpan 60 hari.

## 5. Terbuka
1. Pengecualian rute dan Request jemput lama yang masih berjalan saat hari-H diselesaikan manual.
