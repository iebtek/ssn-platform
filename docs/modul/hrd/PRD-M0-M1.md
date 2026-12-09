# PRD — HRD M0 + M1: Masuk Team Outlet, Data Karyawan, Komunikasi, Onboarding

- **Status**: **ACC owner 4 Des 2026** (1 A, 2 A, 3 A). Mockup acuan 100%: `docs/modul/hrd/referensi-mockup/mockup-hrd-lengkap.html` (v7.1) bagian **M0**, **M1** (kecuali kartu shift/absen) dan **M1 Broadcast · Panduan · Onboarding**.
- **Dasar**: `docs/modul/hrd/peta-migrasi.md` K1–K18, `struktur-master-hr.md`.
- **Prinsip peralihan (K4)**: Apps Script tetap jalan. M0+M1 tidak mengganti absen, pengajuan, atau gaji; hanya akun, data karyawan, komunikasi, dan onboarding.

## 1. Tujuan
1. Semua karyawan outlet dan CK punya akun sendiri (Google) di workspace **Team Outlet**.
2. Data induk karyawan pindah dari `Master_Karyawan` ke aplikasi; HRD mengelolanya di satu menu **Data Karyawan** (data + akun + persetujuan + onboarding + resign).
3. Owner/Manager/HRD bisa mengirim **Broadcast** dengan wajib konfirmasi; karyawan membaca **Panduan** (Peraturan SN, SOP) dari folder Google Drive.
4. Karyawan baru menjalani **Onboarding** di aplikasi sampai SPK ditandatangani.

## 2. Peran dan akses
Nama peran tetap tampil **Owner** (K19, owner 5 Des): halaman Masuk menyebut **HRD** ("diundang HRD", "hubungi HRD"), Kebijakan Privasi menyebut **Management**, pengirim pengumuman HRD tampil **Management**; tempat lain tetap Owner. Peran baru **crew** (tampil "Team Outlet").

| Aksi | Owner | Manager | HRD | Crew |
|---|---|---|---|---|
| Masuk Team Outlet (Beranda, Pengumuman, Panduan, Data diri, Onboarding) | ✓ | ✓ | ✓ | ✓ |
| Data Karyawan: lihat daftar/detail | ✓ | ✓ (tanpa NIK, KK, rekening) | ✓ | – |
| Data Karyawan: ubah, setujui, resign, cabut akses | ✓ | – | ✓ | – |
| Lihat data diri sendiri, ajukan perubahan | – | – | – | ✓ |
| Kirim Broadcast | ✓ | ✓ | ✓ | – |
| Kelola Dokumen (atur, Sinkron sekarang) | ✓ | – | ✓ | – |
| Onboarding HRD (centang langkah tatap muka) | ✓ | – | ✓ | SPV/Wakil SPV: hanya **Terima seragam** untuk outletnya |
| Impor awal Master_Karyawan (sekali, hari-H) | ✓ | – | – | – |

Menu Central Kitchen tetap hanya untuk peran pengelola. Semua aturan ditegakkan di server (RPC + RLS), tombol yang tidak boleh disembunyikan.

## 3. M0 — Masuk dan akun

### 3.1 Halaman Masuk (sudah ada, P14s)
Tetap. "Belum terdaftar? Klik di sini" → masuk Google → form **Daftar karyawan baru**.

### 3.2 Siapa boleh punya akun
- Karyawan **Tampil di Web** yang punya email di data karyawan: akun otomatis siap (undangan dibuat sistem saat impor/persetujuan). Saat pertama masuk Google, langsung masuk Team Outlet.
- Gmail yang **belum dikenal**: tetap bisa masuk Google, tetapi akunnya berstatus **pendaftar**: hanya melihat layar **Hubungkan akun** atau **Daftar karyawan baru**. Tidak bisa membaca data apa pun sampai HRD menyetujui.
- Ini mengubah aturan sekarang (Gmail tak diundang ditolak). Pengelola (Owner, Manager, HRD, Inventory, Purchasing, Logistik) tetap lewat undangan seperti sekarang.
- Akses dicabut (resign, Cabut akses) → sesi langsung berakhir (pola `periksa_token` yang ada).
- Batas sesi 1 hari sama dengan pengelola.

### 3.3 Hubungkan akun (mockup `hubung`)
Gmail tidak cocok dengan email mana pun → pilih Outlet + Nama sendiri → **Kirim ke HRD** → HRD menyetujui di Data Karyawan → email karyawan diganti Gmail itu (tercatat di riwayat) → akun aktif. Satu karyawan hanya satu akun.

### 3.4 Daftar karyawan baru (mockup `baru`)
Empat langkah (Data kerja, Data diri, Rekening, Foto) → **Kirim data** → status Menunggu persetujuan → HRD menyetujui → ID karyawan dibuat, akun aktif, **Onboarding** dimulai.

## 4. M1 — Data Karyawan

### 4.1 Data
Satu karyawan = satu baris, kolom mengikuti `Master_Karyawan` (lihat `struktur-master-hr.md`): ID (format lama, mis. `3-12`), nama lengkap/panggilan, outlet, jabatan (Staff, SPV, Wakil SPV, Kasir), Tampil di Web, Wajib absen, tarif/jam khusus, setor tunai tetap, skema manual, tgl tercatat, status onboarding, data diri (NIK, KK, tempat/tgl lahir, alamat, jenis kelamin, ukuran seragam), rekening (bank/e-wallet, nomor, atas nama, ShopeePay/GoPay/OVO), foto karyawan + foto KTP, tgl keluar + jenis resign, menggantikan ID, catatan.

- **Data rahasia** (NIK, KK, nomor rekening/e-wallet, foto KTP) disimpan terpisah dengan akses paling ketat; di layar tampil 4 digit akhir. Hanya Owner/HRD (kelak Finance: rekening) yang bisa membuka penuh, dan tiap buka tercatat. **Pengecualian (Owner 9 Des 2026, P24):** salinan SPK memuat NIK penuh dan boleh dibuka serta dicetak Owner, HRD, dan Manager; tiap pembukaan tercatat. Di luar salinan SPK aturan di atas tetap.
- Foto karyawan/KTP di penyimpanan privat Supabase (jumlah kecil). R2 (K8) diputuskan saat M4 untuk selfie absen.
- **Riwayat perubahan**: setiap ubah data tercatat (siapa, kapan, dari → ke), tampil di detail (pengganti `Master_Log`).

### 4.2 Layar (mockup `daftarkar`, `detkar`, `setuju`, `resign`, `diri`)
- **Data Karyawan** (HRD): satu daftar, BilahFilter CK (Outlet, Jabatan, Status, Akun), tanpa kartu angka, tanpa tombol Undang. Baris "Menunggu persetujuan" untuk karyawan baru, perubahan data, hubungkan akun.
- **Detail karyawan**: Data kerja, Akun & akses (Gmail, Kirim ulang, **Cabut akses**), Rekening, Onboarding, Riwayat; tombol **Resign / dikeluarkan** dan **Simpan**. Tombol merusak memakai pola Void/Hapus CK.
- **Persetujuan**: bandingkan data lama vs baru per kolom; Setujui / Tolak + catatan.
- **Resign / dikeluarkan**: tgl keluar, jenis (baik-baik / mendadak / dikeluarkan), pratinjau aturan bayar (hanya disimpan; dihitung di M5); akun otomatis dicabut setelah tgl keluar.
- **Data diri** (Team Outlet): lihat data sendiri; **Ajukan perubahan** → masuk persetujuan HRD.

### 4.3 Beranda Team Outlet (M1)
Mengikuti Opsi A tanpa bagian yang menunggu modul lain:
- Sapaan + tanggal + outlet.
- Baris **pengumuman wajib** terbaru.
- Kartu **Onboarding** (gradien) untuk karyawan baru.
- **Kartu shift + tombol Absen** dan **Tim hari ini** baru muncul di M4. Selama itu tombol **Absen (Apps Script)** membuka Web App lama. **Pengajuan saya** muncul di M2; selama itu tautan ke Apps Script.

### 4.4 Impor awal (hari-H)
- Layar **Impor data karyawan** (Owner, sekali pakai): unggah CSV hasil ekspor tab `Master_Karyawan`, pratinjau, temuan (email kosong/ganda/bukan Gmail, ID ganda), lalu Impor. Data pribadi langsung dari laptop Owner ke aplikasi; PM tidak memegang berkasnya.
- Semua baris diimpor (aktif dan resign, untuk riwayat), akun hanya disiapkan untuk **Tampil di Web** dengan email valid (34 per 4 Des). Email bermasalah masuk daftar "Perlu dicek HRD".
- Setelah impor, layar terkunci (bisa dibuka ulang oleh PM lewat migrasi bila perlu ulang).

## 5. Komunikasi

### 5.1 Broadcast (mockup `bclist`, `bcbuat`, `umum`, `umumbaca`, `wajibbuka`)
- Pengirim: Owner, Manager, HRD. Penerima: semua / per outlet / per jabatan. Hanya di aplikasi, tanpa WhatsApp. Lampiran foto/PDF opsional.
- **Wajib konfirmasi** + batas tanggal: saat aplikasi dibuka muncul jendela "Wajib dibaca" (boleh Nanti); tombol konfirmasi aktif setelah isi digulir sampai akhir; jam tercatat.
- **Absen pulang tertahan** sampai konfirmasi (K18): aturannya disiapkan sebagai fungsi server `ada_wajib_belum_konfirmasi`, dipakai saat Absen pindah ke aplikasi (M4). Selama absen masih di Apps Script, yang berlaku hanya jendela pengingat.
- Status: **Terkirim** (tanpa wajib), **Belum konfirmasi**, **Sudah konfirmasi**, dengan ikon. Tabel Broadcast: Judul, Penerima, Dikirim, Konfirmasi (n/total), Status, **Ingatkan** (memunculkan jendela lagi di HP yang belum).

### 5.2 Dokumen dan Panduan (mockup `dok`, `dokatur`, `panduan`, `panduanbaca`)
- Sumber: setiap kategori dapat memakai folder Google Drive privat berisi Google Docs. Sumber Template SPK memakai satu Google Docs tersendiri. Sumber dibaca oleh **akun robot Google** (Pelihat saja). Owner membuat akun robot sekali (dipandu PM).
- Sinkron: tombol **Sinkron sekarang** di Sumber dokumen dan jadwal otomatis **seminggu sekali** (Senin 06.00 WIB). Dokumen baru langsung tersedia di Panduan untuk sasaran sesuai aturan bawaan kategori.
- Isi Docs disimpan sebagai teks rapi (judul, paragraf, daftar, tabel sederhana, gambar) dan tampil dengan huruf aplikasi; isi bisa dicari.
- Atur per dokumen bila berbeda dari bawaan kategori: Berlaku untuk (Semua / Team Outlet / Central Kitchen / Head Office), Wajib dibaca, Ikut onboarding. Bila dokumen wajib berubah, HRD memilih **Perubahan kecil** (tanpa konfirmasi ulang) atau **Perubahan penting** (semua penerima konfirmasi ulang) + catatan "Yang berubah".
- Konfirmasi baca Panduan wajib sama dengan Broadcast.

## 6. Onboarding (mockup `onb`, `spk`, `onbhrd`)
- Mulai saat HRD menyetujui karyawan baru. 7 langkah: Lengkapi data diri · Baca Peraturan SN · Baca SOP (dokumen "Ikut onboarding" yang berlaku untuk outlet/jabatannya) · **Tanda tangan SPK** · Terima seragam (SPV/Wakil SPV outlet atau HRD) · Meeting onboarding (HRD) · Masuk grup WA (HRD).
- Kemajuan diukur **per langkah**, bukan hari. Pengingat ke HRD bila belum selesai setelah 5 hari (aturan lama, hanya pengingat).
- **SPK**: template Google Docs di folder Dokumen (kategori Template), kolom isian `{{nama}}`, `{{jabatan}}`, `{{outlet}}`, `{{tgl_mulai}}`, `{{id}}`. Tanda tangan HRD sudah tercetak di template (3B). Karyawan mencentang "sudah membaca" lalu tanda tangan dengan jari.
- **Tanpa meterai** (1A). Bukti disimpan: isi SPK final, gambar tanda tangan, jam server, akun Google, perangkat/peramban, dan **sidik dokumen (SHA-256)** sehingga perubahan diam-diam bisa ketahuan. PDF diunduh lewat pola cetak CK; salinan tersedia di Data diri.
- Tabel Onboarding HRD: satu baris per karyawan baru, kolom per langkah, status = langkah yang sedang dikerjakan.

## 7. Data (gambaran, dirinci di brief)
Skema `hrd`: `karyawan`, `karyawan_rahasia`, `karyawan_riwayat`, `pengajuan_data` (daftar baru, perubahan, hubungkan akun), `outlet` (00–05 + Head Office), `broadcast`, `broadcast_penerima` (dibaca, dikonfirmasi), `dokumen`, `dokumen_versi`, `dokumen_konfirmasi`, `onboarding_langkah`, `spk`. Peran `crew` di `public.peran`; akun crew tersambung ke `hrd.karyawan`.

## 8. Tidak termasuk
Absen, jadwal, freelance (M4); Perizinan/Banding/Kompensasi (M2); Lapor kerusakan (M3); gaji (M5); layar Pengguna gabungan (M6); KPI (M7). Rancangan menu Team Outlet untuk itu tetap terlihat di mockup tetapi belum dibangun.

## 9. Kriteria selesai
- Gmail tak dikenal tidak bisa membaca data apa pun (dites di server). Crew tidak bisa membuka Central Kitchen maupun data karyawan lain.
- Manager tidak bisa membaca NIK/KK/rekening (kecuali NIK di salinan SPK, P24); pembukaan data rahasia tercatat.
- Impor CSV contoh (data palsu) menghasilkan akun untuk Tampil + email valid, dan daftar temuan yang benar.
- Broadcast wajib: jendela muncul, konfirmasi hanya setelah gulir habis, hitungan n/total benar, Ingatkan berfungsi.
- Sinkron Dokumen dengan **mode contoh** (tanpa Google sungguhan) di lokal/CI; perubahan penting meminta konfirmasi ulang.
- SPK: sidik dokumen cocok dengan isi tersimpan; mengubah isi membuat sidik tidak cocok.
- Playwright Chromium 360/1280 + WebKit 360; tampilan = mockup.

## 10. Pembagian kerja
| Brief | Isi | Agent |
|---|---|---|
| **P15a** | M0 akun crew + pendaftar, Hubungkan akun, Daftar baru, Data Karyawan (daftar, detail, persetujuan, resign, data diri), impor awal, Beranda Team Outlet M1, ganti nama workspace "Team Outlet" | C#3 |
| **P15b** | Broadcast + wajib konfirmasi, Dokumen sinkron Drive + Panduan, Onboarding + SPK | C#2 (setelah P14u), mulai dari cabang P15a setelah skema `hrd.karyawan` dipush |

## 11. Terbuka
| No | Hal | Usulan PM |
|---|---|---|
| T1 | Gmail tak dikenal boleh masuk sebagai pendaftar (bukan ditolak) | **Diputuskan**: Ya, wajib untuk Hubungkan akun dan Daftar baru |
| T2 | Impor awal lewat layar unggah CSV oleh Owner | **Diganti 5 Des (owner)**: tanpa tombol Impor di web; PM memasukkan master karyawan (.xlsx) lewat backend ke Staging lalu Prod saat rilis, semua kolom kecuali No. KK (NIK ikut). Isi data tidak lewat chat/repo. Foto lama (±459 tautan Google Drive) ikut dipindah ke penyimpanan privat (owner 5 Des 2 B, 5 A: lewat sambungan Google Drive, dicocokkan dengan ID file) |
| T3 | Manager boleh melihat Data Karyawan tanpa data rahasia | **Diputuskan**: Ya |
| T4 | Beranda M1 menampilkan tombol ke Absen Apps Script sampai M4 | **Diputuskan**: Ya |
| T5 | Uji Staging 5 Des: Hubungkan akunmu dan Daftar baru | **Diputuskan**: ikut mockup (nama dipilih dari daftar karyawan outlet yang belum terhubung Gmail, nama saja; panel maskot di laptop; langkah bulatan bernomor; Tanggal bergabung wajib; No. HP di Data kerja). **No. KK dihapus total.** Validasi: NIK 16 angka unik, HP 08 10–13 angka, kode pos 5 angka, tempat lahir huruf, umur 17–60, alamat ≥10, seragam S–XXL, provinsi/kota dari daftar; tidak berlaku mundur untuk data lama. Brief P15e |
