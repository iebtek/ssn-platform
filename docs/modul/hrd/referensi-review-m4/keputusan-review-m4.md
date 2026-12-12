# Review mockup M4 Absensi — keputusan Owner (grill, 10 Des 2026)

Gambar acuan Owner: `owner-166.png` … `owner-175.png` di folder ini.

## Langsung diterapkan (pesan Owner)
- Dashboard HRD: kolom **Diabsenkan** dibuang.
- Layar "Tercatat" (fl2) di HP dirapikan.
- Periksa foto jadi tabel (acuan susunan `owner-173.png`), tetap memakai tabel bersama.

## Ronde 1
1. A — Team Outlet › Absensi = **Absen** (layar depan) · **Absen tim** · **Riwayat absen**.
2. A — Layar depan Absen: kartu shift hari ini + satu tombol besar Absen masuk → berubah jadi Absen pulang, pintasan Absenkan teman / Freelance, jam server.
3. A — Absen pulang normal: selfie → lokasi → kirim, hasil "Tercatat · Absen pulang · kerja X j Y m"; pulang sebelum jadwal pilih Sakit/Izin; tertahan pengumuman wajib.
4. A — Freelance: halaman berisi tabel freelance terdaftar (cari, Masuk/Pulang) + tombol **Daftar freelance baru** membuka formulir sendiri, lalu lanjut selfie.
5. B — Baris "Pulang: Dari Absen tim" di layar Tercatat **dibuang**.
6. B — Daftar status Riwayat dikoreksi Owner; Owner minta contoh "Masuk kosong" dan "Belum dicatat" dulu (ronde 2).
7. A — Kartu Dashboard HRD = gaya kartu angka Beranda CK (angka, lencana pojok, bagian bawah keterangan, bisa diklik).
8. A — Periksa foto kolom: pilih · Nama (outlet) · Tanggal · Masuk (foto+jam) · Pulang (foto+jam) · Total jam · Penanda · Status · Aksi Tolak/OK · Catatan; foto diketuk diperbesar; Tolak wajib alasan; HP: Nama beku, Status kolom 2, Aksi kanan.
9. B — Dashboard HRD juga menampilkan daftar Onboarding (bukan hanya tautan ke Data Karyawan).
10. A — Layar Rekap absen digambar: per orang per periode gaji (Hadir, Telat, Alpa, Izin, Sakit, Cuti, Libur, total jam) + rincian per hari.

## Ronde 2 (dasar: `temuan-jadwal-apps-script.md`)
1. A — Jadwal = Masuk/Libur per orang per hari (pola Sen–Min); jam masuk/pulang per outlet; Telat dari jam masuk outlet.
2. A — Edit di web: tabel per outlet, ketuk kotak ganti Masuk/Libur, Tambah orang, Pakai pola contoh (Template_Pola); wajib Berlaku mulai (hari ini/nanti) + Alasan → Simpan versi; riwayat versi (siapa, kapan, apa, alasan); absen memakai versi sesuai tanggal berlaku.
3. A — Semua peringatan sheet dibawa sebagai peringatan (tidak menahan simpan): lencana per orang + daftar per outlet di bawah tabel; cek Kasir tetap mati.
4. A — Baris **Butuh** per hari dari omzet Majoo + tangga, peringatan Kurang orang; unggah file Majoo; tangga + pengali tanggal merah di Pengaturan HRD.
5. A — Daftar tanggal merah per bulan di Pengaturan Jadwal (kebutuhan ×1,3, laporan).
6. A — Validasi_Jadwal jadi bagian Rekap absen (status per hari, filter Perlu dicek = Alpa, Di luar jadwal, menunggu); dibekukan bulanan.
7. A — Status: Hadir (hijau); Telat N mnt, Pulang cepat, Di luar jadwal, Menunggu (kuning); Masuk kosong / Pulang kosong, Alpa, Foto ditolak (merah); Izin / Sakit / Cuti, Tukar jadwal, Lembur (biru); Libur, Belum dicatat (abu).
8. A — Masuk/Pulang kosong belum dihitung hadir sampai Banding lupa absen disetujui; tombol Banding di baris Riwayat.
9. A — Rencana gaji dari jadwal ditunda ke M5.

## Ronde 3 (review mockup v4, gambar `owner-178.png` … `owner-189.png`)
Langsung diterapkan (pesan Owner):
- Banner "Sinyal hilang?" hanya muncul saat HP terdeteksi tanpa internet.
- Pulang cepat (Sakit/Izin + alasan) dan alasan lokasi tampil di halaman selfie yang sama, di bawah kartu Ringkasan (bukan layar terpisah).
- Daftar freelance baru: No. WhatsApp dan No. rekening/e-wallet tidak boleh sama dengan freelance terdaftar; bila sudah ada, pakai akun yang ada.
- Dashboard HRD: daftar Onboarding berjalan tidak di Dashboard (tetap di Data Karyawan); Dashboard cukup menampilkan Perlu pengganti sebagai kartu kotak.
- Cuti dihapus dari Rekap absen, rincian, dan daftar status (tidak ada jenis Cuti di M2).
- Kartu angka di rincian Rekap dibuat lebih berwarna.
- Gaji HO dikeluarkan dari M5 → backlog bersama monitoring KPI.
- Payslip PDF mengikuti format slip di sheet.
Masih dibahas: jam shift sesuai aturan Apps Script/sheet, perlu tidaknya alur periode gaji (Cek_Admin), alur Input bulanan yang lebih mudah, grouping menu HRD, layar kamera selfie.

### Jawaban Owner ronde 3 (10 Des)
1. A — Selfie: kamera depan penuh layar dengan lingkaran panduan wajah, label Absen masuk/pulang, tombol potret bulat; lalu foto diam + Ambil ulang / Pakai foto; lokasi dicek di latar; halaman kembali ke foto kecil + Ringkasan (nama, outlet, jam server, lokasi) + isian tambahan bila perlu + Kirim. Izin kamera ditolak → panduan cara mengizinkan.
2. B — Freelance duplikat (No. WhatsApp atau No. rekening/e-wallet sama): cukup pesan galat "Nomor sudah terdaftar"; Crew mencari sendiri di tabel freelance lalu memakai akun itu. Tidak ada kartu "Pakai akun ini".
3. A — Dashboard HRD: kartu ke-4 di baris atas = **Perlu pengganti** (menggantikan "Onboarding telat"): angka posisi, lencana outlet paling lama kosong, baris bawah per outlet; klik → tab Perlu pengganti di Data Karyawan.
4. A — Kartu angka rincian Rekap berwarna sesuai status: Hadir hijau, Telat kuning, Alpa merah, Izin/Sakit biru, Libur abu; Total jam merah brand.
5. A — Menu HRD: Dashboard HRD; Karyawan (Data Karyawan, Freelance); Absensi (Rekap absen, Periksa foto); Jadwal (Jadwal, Pengaturan jadwal); Pengajuan (Verifikasi pengajuan); Gaji (Periode gaji, Input bulanan, Payslip). **Komunikasi tetap modul tersendiri** (Broadcast, Dokumen), tidak masuk HRD, karena dipakai tim lain juga. Maintenance, Logistik, Finance tetap grup sendiri. Riwayat versi jadwal di dalam layar Jadwal.
Masih terbuka: nomor 6–9 (jam kerja per outlet, alur periode gaji, Penyesuaian gaji, contoh payslip), cara menentukan nominal Check Point dan Selisih stok.

### Jawaban Owner ronde 4 (10 Des)
6. A — Jam kerja per outlet (biasa 09.45–21.45, Kaliombo 10.15–22.15, CK 07.00–15.00), toleransi telat 5 mnt, denda Rp5.000/Rp25.000 (>20 mnt) ×2 bila >5 kali sebulan, pulang cepat >30 mnt (CK 0) wajib Sakit/Izin, lembur CK per menit; diatur per outlet di Pengaturan jadwal; angka pasti dicocokkan ke sheet PROD.
7. A — Periode gaji 4 langkah: Transparansi → TF 1 (tgl 5) → TF 2 + payslip (tgl 15) → Tutup periode; periode baru otomatis tgl 16; Cek temuan jadi panel peringatan yang selalu tampil.
8. Belum diputuskan — Owner: Input bulanan = tunjangan dan potongan yang berubah tiap bulan, memang diinput bulanan; minta pendekatan yang mudah dikelola. PM membaca tab Input bulanan di sheet dulu.
9. Owner: ikuti tab **Payslip** di sheet (`owner-192-payslip-sheet.png`), ada 3 mode: Team Outlet, CK, HO; payslip web menyesuaikan ketiganya. PM membaca tab Payslip di salinan sheet.
8. A (jawaban akhir, 14 A) — Input bulanan = tabel per periode: karyawan × Check Point, Selisih stok, Bonus (+), Potongan lain (−) + Catatan (wajib bila Bonus/Potongan lain); alat Bagi selisih stok outlet, Isi satu outlet sekaligus, filter Hanya yang terisi; kolom Setor tunai dan Cek atribut dibuang. Owner: lebih mudah, tidak banyak klik.
15. A — Selisih stok outlet dibagi proporsional hari masuk di periode, bisa diubah manual per orang sebelum simpan.
16. A — Payslip web mode Outlet dan CK di M5, susunan isi mengikuti sheet; Owner: tampilan dirapikan supaya lebih rapi dan bagus karena sudah di web (bukan salinan kaku sheet). Mode HO murni dan Gabungan menyusul bersama Gaji HO (backlog).
Berikutnya: grill Analisa kebutuhan tim (baris Butuh dari omzet harian bulan sebelumnya per outlet).

### P42 (Owner 10 Des)
10. B — CheckPoint yang ditolak aturan saat online lalu dikirim ulang ≤5 mnt sejak percobaan pertama memakai jam server percobaan pertama; >5 mnt memakai jam kirim ulang. Jam percobaan dicatat server, bukan jam HP.
11. Judul antrean berisi kiriman yang ditolak saat online: "Antrian data masuk ke sistem (Online)"; semua offline tetap "Antrean offline".
12. A — P42 digabung setelah CI hijau + tinjauan bersih. 13. A — C#1/C#2 menunggu aba-aba M4. 22. A — C#3 mengerjakan 10 B + 11 di cabang P42.

## Ronde 5: Analisa kebutuhan tim (dasar: `temuan-jadwal-apps-script.md` bagian Tambahan 10 Des)
17. A — Acuan omzet 1 bulan penuh sebelum bulan target, rata-rata per hari Sen–Min per outlet (tanpa omzet 0, Abaikan, tanggal merah); CK tidak ikut; outlet tanpa data → "Belum ada data omzet".
18. A — Tangga global dibenarkan: <1,7 jt = 3 orang, 1,7 = 4, 2,4 = 5, 3,2 = 6, 4,0 = 7, 4,9 = 8, 5,9 = 8 (sheet salah: langsung 9), ≥7,1 jt = 9; batas bisa diubah di Pengaturan jadwal.
19. A — Terjadwal = semua orang di jadwal outlet (SPV, Wakil, Kasir, Staff); freelance tidak dihitung, dipakai menutup kekurangan.
20. A — Layar Jadwal: baris Butuh per hari di bawah Terjadwal (merah kurang, kuning lebih) + kartu ringkasan per outlet (rata-rata omzet Sen–Min, kebutuhan, orang ideal vs aktif, mis. "Kurang 1 orang").
21. A — Tanggal merah: kebutuhan dari omzet × 1,3; tambahan orang lewat pengajuan Lembur, pola jadwal tidak diubah.

## Ronde 6: review mockup v5 (gambar `owner-193.png` … `owner-196.png`)
23. A — Rekap gaji dibuka dari Periode gaji; Seblak Berkah masuk grup Finance.
24. A — Isi satu outlet sekaligus tidak menimpa angka terisi kecuali dicentang "Timpa".
25. A — Tanggal merah maks 10 per bulan.
26. A — "Foto ditolak" punya tombol Banding.
Permintaan Owner:
- Periode gaji (`owner-193`): UI dibuat lebih menarik dan rapi.
- Input bulanan (`owner-194`): tambah kolom Outlet.
- Payslip (`owner-195`): Owner mempertanyakan tombol "Buat semua payslip" → usul PM: dibuang (PDF dibuat saat slip dibuka/dikirim).
- **Transparansi** harus punya menu (acuan tab `Transparansi` di sheet; tidak ada tab bernama "Transparansi Jadwal"). Akses semua tim: HRD, Manager, Owner di menu HRD; workspace Team Outlet juga bisa, **hanya data outletnya sendiri**.
- Tutup periode (`owner-196`): tanggalnya **tidak tetap tgl 16**; bisa lebih cepat atau lebih lama, tgl 16 hanya anjuran. Ini mengoreksi 7 A ("periode baru otomatis tgl 16").
27. A — Periode boleh ditutup walau masih ada transfer belum dibayar, setelah peringatan berisi daftar orangnya; mereka tetap tercatat belum dibayar dan masih bisa ditandai Sudah TF.
28. B — Team Outlet juga melihat jadwal Masuk/Libur outletnya sendiri (hanya baca); HRD tidak perlu mengirim PDF jadwal.

## Ronde 7: transfer Finance terekap ke Wallet (grill, 10 Des)
Owner: transfer gaji outlet, Seblak Berkah, dan freelance oleh Finance otomatis terekap ke Wallet, sama seperti Kompensasi.
Fakta: Kompensasi saat Sudah TF → pengeluaran di akun Wallet outlet penerima (5 akun, Pengaturan Wallet), kategori Beban Karyawan, antre + coba lagi bila gagal (`20261210002500_hrd_wallet_kompensasi.sql`, PRD-M2). Wallet punya subkategori Gaji Karyawan, Bonus karyawan, Tunjangan Makan (`finance/referensi-kompensasi/kategori-beban-karyawan.png`). App lama: freelance Rp5.500/jam, HRD Setujui lalu Finance "Sudah TF" per baris; Seblak Berkah 2 voucher × Rp20.000/bulan, TF Jumat ke-2 dan ke-4 ke e-wallet, di luar gaji (`SN-Sistem/src/attendance/Freelance.js`, `src/payroll/Seblak Berkah.js`).

Pertanyaan menunggu jawaban Owner (A = rekomendasi):
29. Akun Wallet — A: akun outlet penerima (5 akun Kompensasi + 1 akun CK di Pengaturan Wallet). B: Finance pilih akun sumber tiap transfer.
30. Isi catatan — A: satu catatan per outlet tiap Tandai Sudah TF. B: satu per orang.
31. Subkategori — A: gaji + freelance = Gaji Karyawan, Seblak Berkah = Bonus karyawan, Kompensasi tetap Beban Karyawan, diberi label jenis. B: semua Beban Karyawan.
32. Tempat — A: satu menu Finance › Transfer karyawan (tab Gaji, Freelance, Seblak Berkah, Kompensasi): centang → Tandai Sudah TF → bukti. B: menu terpisah.
33. Bukti — A: wajib, 1+ berkas per penandaan. B: tidak wajib.
Setelah dijawab: tambahkan layar transfer freelance dan Seblak Berkah ke mockup.

### Jawaban Owner 29–33 (10 Des)
29. Akun Wallet mengikuti konteks: Kompensasi → wallet outlet terkait; gaji → wallet sesuai unit orangnya (team outlet → wallet outletnya, CK → wallet CK, HO → wallet HO). Total **7 akun**: 5 outlet, CK, HO.
30. B — satu catatan Wallet **per orang**.
31. A — gaji + freelance = Gaji Karyawan; Seblak Berkah = Bonus karyawan; Kompensasi tetap Beban Karyawan; diberi label jenis.
32. A — satu menu Finance › Transfer karyawan (tab Gaji, Freelance, Seblak Berkah, Kompensasi).
33. **Satu bukti per orang** (di-TF masing-masing).

### Jawaban Owner 35–37 (10 Des)
35. A — Baris transfer: bank + nomor rekening bertombol salin + **Unggah bukti**; begitu berkas dipilih langsung Sudah TF dan tercatat di Wallet; tanggal = hari ini, bisa diubah.
36. A — **Batalkan** dengan alasan wajib: kembali Belum TF dan catatan Wallet dihapus (kemampuan hapus lewat API belum dibuktikan, uji dulu sebelum dibangun); bukti salah cukup ganti berkas.
37. A — Biaya admin opsional per orang, dicatat di Wallet sebagai pengeluaran terpisah.
Usul PM yang tidak dikoreksi Owner: Seblak Berkah → wallet unit orangnya; freelance → wallet outlet tempat bekerja hari itu.

Permintaan baru Owner (10 Des): payslip yang sudah final bisa dicek tim lewat menu di SN System.

### Jawaban Owner 38–40 (10 Des)
38. **B** — Slip muncul di akun karyawan setelah HRD **menutup periode** (bukan saat TF 2 ditandai). Akibatnya langkah 3 Periode gaji = "TF 2", slip terbit di langkah 4 Tutup periode; tombol WA aktif setelah periode ditutup.
39. A — Karyawan hanya melihat slipnya sendiri; **SPV dan Wakil tidak bisa** melihat slip tim outletnya. HRD, Manager, Owner melihat semua.
40. A — Tombol WA mengirim pemberitahuan + tautan ke Payslip saya (login), bukan berkas PDF.
41. **B** — Slip orang yang belum dibayar saat periode ditutup **ditahan** sampai TF-nya ditandai Sudah TF (lalu muncul di Payslip saya).

## Ronde 8: review mockup v6 (gambar `owner-197.png`, `198`, `199`, `201`)
- Absen masuk (`owner-197`): laptop dua kolom, foto penuh di kiri, Ringkasan di kanan.
- Absen pulang (`owner-198`): juga dua kolom dan diringkas supaya tidak memanjang ke bawah.
- Riwayat absen (`owner-199`): ikon Banding diganti (ikon pesawat kertas terbaca seperti "kirim pesan").
- Jadwal (`owner-201`): Owner bingung cara pindah outlet (chip filter "Outlet" kurang jelas) → PM: ganti jadi tab outlet di atas tabel.
42. A — Radius 100 m semua outlet dan CK. 43. A — Titik asli dipasang lewat migrasi (P43, C#1).

## Ronde 9 (10 Des)
- Owner bertanya ID karyawan dari mana. Fakta: ID = nomor outlet + "-" + nomor urut (mis. `3-12`), dibuat saat HRD menyetujui pendaftaran (`20261205000900_hrd_validasi_dan_hubungkan.sql:824`), format sama dengan sheet; NIK KTP disimpan terpisah sebagai data rahasia dan dicek tidak ganda.
- Rekap absen (`owner-202`): "Perlu dicek" harus punya aksi untuk memvalidasi; absen yang masuk Perlu dicek **belum terhitung** sampai divalidasi.
44. A — Baris "Perlu dicek" (kuning, belum terhitung) di rincian per hari punya **Sah** (jadi terhitung) dan **Tolak** (alasan wajib, tidak dihitung, crew masih bisa Banding); tab Perlu dicek bisa centang massal Sah/Tolak; riwayat siapa dan kapan.
45. A — Isi Perlu dicek: Di luar jadwal (masuk hari libur, bukan lembur disetujui), lokasi luar radius / GPS gagal, jam tidak wajar (masuk ≥ 20.00 atau kerja > 12 jam). Alpa dan Masuk/Pulang kosong tidak masuk (ubah lewat Banding crew).
46. A — Foto belum diperiksa tetap terhitung sampai ditolak di Periksa foto.
47. A — Belum dicek saat periode ditutup = tetap tidak dihitung; di Transparansi bertanda "?"; Tutup periode menampilkan peringatan jumlahnya, tetap bisa ditutup.

## Ronde 10: Transparansi dan batas banding (grill, 10 Des)
- Owner: Riwayat absen per orang + tombol Banding sudah menggantikan Transparansi; crew memang tidak perlu tahu data teman (termasuk satu outlet).
48. A — **Transparansi dihapus total** (HRD dan Team Outlet; membatalkan permintaan ronde 4). Riwayat absen saya ditambah kartu ringkasan (Hadir, Telat kali/menit, Total jam, Lembur, Pelanggaran atribut) dan baris pelanggaran atribut. Langkah 1 Periode gaji jadi "Batas banding"; Unduh PDF per outlet dibuang.
49. A — Batas banding otomatis **tgl 2 bulan berikutnya jam 23.59** (banding November s/d 2 Des 23.59), tanpa pengaturan HRD; HRD verifikasi tgl 3–4 sebelum TF 1 tgl 5.
50. A — Lewat tgl 2, tombol Banding bulan itu tertutup (mengganti aturan P37 "tetap diterima, ditandai Terlambat").
51. A — Baris yang ditolak HRD (Perlu dicek atau foto) setelah tgl 2 tetap bisa dibanding sampai periode ditutup; disetujui = koreksi masuk TF 2.
52. A — Pelanggaran atribut dicatat HRD di **Periksa foto** (centang atribut yang tidak dipakai: Topi, Apron, Sarung tangan, Sepatu); hasilnya masuk Riwayat absen crew.
53. A — Kartu ringkasan Riwayat absen hanya hitungan (hari, kali, menit, jam), tanpa nominal rupiah; denda hanya di Payslip saya.
54. A — Aturan batas banding tgl 2 (49–51) ditampung sebagai kartu revisi P37 (`BUG-18`), dikerjakan bersama temuan uji P37.
55. A — Mockup v9 menerapkan 48–53.

## Ronde 11: Transfer karyawan dirapikan (10 Des)
- Owner (`owner-207-transfer-karyawan.png`): tabel Finance › Transfer karyawan kurang rapi (9 kolom, baris tidak sama tinggi, ikon tanpa judul kolom).
56. A — Satu baris rata per orang: Nama (unit di bawah) · Status (gabung Wallet: Belum TF / Sudah TF / Sudah TF · Wallet gagal) · Nominal · Rekening (bank · nomor satu baris + salin) · Tgl TF · Aksi (ikon rata kanan: Unggah; Lihat bukti, Ganti bukti, Batalkan; Coba lagi bila Wallet gagal). Unggah/Ganti bukti membuka dialog: berkas bukti, tanggal TF (bawaan hari ini), biaya admin (bawaan 0).
57. A — Kolom Akun Wallet disembunyikan bawaan, bisa ditampilkan lewat menu Kolom.

## Ronde 12: review v10 (Owner 11 Des, gambar `ronde12/r12-207` s.d. `r12-241`)
Langsung diterapkan (perintah Owner, tanpa pilihan):
- Step progress (`r12-207/208`) disamakan dengan stepper Finance; masuk design system hub.
- Judul kolom **Aksi** di semua tabel yang kolom kanannya berisi ikon/tombol; ikon absenkan dan pulang freelance (`r12-210`) diganti ikon clock in / clock out.
- Jadwal Team Outlet (`r12-212`): hapus "Telat dari …, toleransi 5 mnt". Rekap absen (`r12-213`): hapus "gaji dibayar TF 1 … TF 2 …". Filter Periode = per bulan; bulan berjalan menampilkan 1 s.d. hari ini.
- Tab kategori tabel (Semua / Perlu dicek, `r12-215`) memakai tab garis bawah seperti Rekap per orang / Perlu dicek (`r12-216`); masuk hub: halaman dengan 2 tabel atau lebih memakai tab garis bawah.
- Kartu angka berwarna (`r12-217`) diberi gradasi 7% dengan warna sekarang (hijau, kuning, merah, biru, abu); masuk hub.
- Baris Perlu dicek diberi kolom Aksi (`r12-218`). Pagination rincian (`r12-219`) mengikuti hub.
- Mockup mode edit untuk Jam kerja per outlet, Denda telat, Tangga kebutuhan orang (`r12-222/224`).
- Filter "Status TF" → "Status" (`r12-228`). Kartu Masa banding Apps Script vs Aplikasi dihapus dari web (`r12-229`); pembandingan dicatat di luar sistem sebagai bahan uji.
- Input bulanan → **Tunjangan/Penyesuaian · <bulan>** (`r12-230`); tombol Isi satu outlet sekaligus dihapus (`r12-231`).
- Alat Bagi per outlet (`r12-232`) juga untuk **Reward Checkpoint** outlet (+), selain Selisih stok (−); pembagian berdasar hari masuk.
- Payslip tampil di halaman rincian rekap gaji per karyawan (`r12-233`); menu Payslip dan kartu Kirim payslip dihapus (`r12-234`).
- Ikon aksi hitam semua (`r12-237`); Bagikan = kirim WA dengan kalimat dari sheet, diubah: payslip dicek di aplikasi masing-masing.
- Tombol "Simpan pengaturan" → "Simpan" (`r12-238`).
- Pengaturan Wallet digabung dengan halaman token Wallet (`r12-240`); Akun Wallet = daftar akun dari Wallet; kategori dipilih dari dropdown kategori Wallet; transfer HRD tanpa label QRIS/Tunai/TF.
- "Check Point" → **Reward Checkpoint** (`r12-241`), keterangan "Input bulanan" dihapus.
Jawaban ronde 12 (11 Des):
58. A — Absen tim dihapus dari Team Outlet; Absenkan teman hanya menampilkan nama teman satu outlet yang belum absen hari ini.
59. A — Kolom kanan Riwayat absen berjudul Aksi: tombol Banding atau "Lewat batas banding" (abu, ikon gembok).
60. A — Perlu dicek berwarna **ungu** = menunggu aksi HRD; warna ke-6 ditambahkan ke hub (status.html).
61. B — Tambah orang ke jadwal: cari karyawan semua outlet; popup "terdaftar di <outlet>, tetap tambahkan?"; Masuk di dua outlet pada tanggal sama hanya **diberi peringatan**, tetap bisa disimpan.
62. A — Tanggal merah sinkron otomatis tiap bulan dari kalender Google "Hari Libur di Indonesia"; HRD tetap bisa tambah/hapus tanggal khusus.
63. B — Tutup periode oleh Owner, Manager, HRD; boleh ditutup walau ada transfer belum dibayar, dengan peringatan berisi daftar orangnya (27 A tetap).
64. A — Karyawan tanpa absen satu periode otomatis Tidak tampil saat periode ditutup; HRD bisa menampilkan lagi.
65. A — Status freelance: Berjalan (biru), Menunggu HRD (ungu), Menunggu pembayaran (kuning), **Sudah dibayar** (hijau, Owner: ganti dari "Sudah TF"), Ditolak HRD (merah).
66. A — Biaya admin dicatat di Wallet sebagai transaksi terpisah dengan **kategori sama** dengan transaksinya (mis. Gaji Karyawan).
67. A — Payslip saya untuk Team Outlet tetap ada; Bagikan WA membuka halaman itu.
68. A — Semua stepper memakai gaya Periode gaji (lebar penuh, selesai hijau, sekarang merah, keterangan, HP tegak); masuk hub.
69. A — Impor Majoo: beberapa file sekaligus (satu per outlet); omzet = Total Penjualan dihitung sekali per No Transaksi, dijumlah per outlet per hari; tampil cek jumlah transaksi dan total vs ringkasan file.
70. A — Pengaturan Seblak Berkah di Finance › Seblak Berkah mengikuti sheet (umum + per outlet per bulan, aturan layak, batal alpa oleh HRD).
71. A — Outlet berstatus "Seblak berkah + bonus checkpoint" otomatis dapat Reward Checkpoint (dibagi per hari masuk); outlet lain 0.
72. A — Kalimat WA payslip dari sheet (Parameter P_TemplateWA), tautan PDF diganti tautan aplikasi menu Payslip saya; dikirim lewat WA di HP pengirim.
73. A — HRD › Gaji › **Pengaturan gaji**, 2 tab: Tarif umum (tarif per jam, transport + uang makan per hari outlet/CK, lembur, tunjangan jabatan standar SPV/Wakil SPV, denda atribut) dan Per karyawan (satu tabel semua karyawan, filter Outlet/Jabatan, isi langsung Tunjangan jabatan khusus, Loyalitas, Setor tunai, Tarif khusus; kosong = ikut tarif umum; satu Simpan).
74. A — "Sudah TF" → **Sudah dibayar** (pasangan Belum dibayar) di semua layar: Freelance, Transfer karyawan, Rekap gaji, Seblak Berkah.
75. A — Mockup v11 menerapkan ronde 12 + hub diperbarui (stepper, tab garis bawah, kartu angka gradasi, judul Aksi selalu tampil, warna ungu).

## Ronde 13: review v11 (Owner 11 Des, gambar `ronde13/r13-242` s.d. `r13-247`)
Langsung diterapkan (perintah Owner):
- Rincian rekap gaji per karyawan (`r13-243`) memakai format yang sama dengan payslip (identitas, Kehadiran, Transfer 1, Transfer 2).
- Tombol Bagikan WA payslip dihapus dari HRD (`r13-244`); pindah ke Finance › Transfer karyawan.
- Peringatan "Catatan wajib" di Tunjangan/Penyesuaian (`r13-245`) tidak boleh membuat baris memanjang: cukup bingkai merah + ikon, teks lengkap saat diketuk/diarahkan; jumlahnya tetap di bilah bawah ("1 perlu catatan").
- Status Seblak Berkah per outlet (`r13-247`) berbentuk toggle on/off.
- Fakta: lembur "per menit" = aturan sheet khusus CK (menit setelah jam pulang × Rp6.500/jam); outlet per hari Rp10.000. Kategori Wallet per supplier **sudah ada di Staging** (form Supplier, `ck.supplier.kategori_wallet`).
76. A — Label lembur: "Per hari (nominal tetap)" / "Per jam (dihitung per menit)"; isian nominal menyesuaikan (Rp…/hari atau Rp…/jam).
77. A — CK ikut layar Jadwal biasa (tab 00-Central Kitchen, pola awal Masuk Sen–Sab, HRD ubah per hari); tabel Hari khusus CK tidak dipakai.
78. A dengan catatan — Pengaturan gaji › Tarif umum dua kolom Team Outlet dan CK; yang tidak berlaku untuk CK tampil "tidak berlaku". Owner: CK **punya tunjangan jabatan dengan nama berbeda** (sheet: semua CK berjabatan Staff, satu orang punya Tunj. Jabatan Rp150.000 khusus) → nama ditanyakan.
79. B — Tombol WA payslip per baris di Finance › Transfer karyawan aktif per orang begitu TF 2-nya Sudah dibayar; payslip terbit per orang saat itu dan langsung terlihat di Payslip saya (menggantikan "payslip terbit saat Tutup periode"); filter Belum dikirim WA.
80. A — Seblak Berkah punya pilihan bulan (bawaan bulan berjalan); bulan depan bisa diatur lebih awal (menyalin bulan sebelumnya); bulan lewat = riwayat hanya baca; tidak bergantung Tutup periode gaji.
81. A — Status Seblak Berkah per outlet = dua toggle: Dapat Seblak Berkah, dan Bonus checkpoint (aktif hanya bila Dapat on; on = Reward Checkpoint otomatis).
82. A — Absenkan teman juga menampilkan teman yang sudah masuk tapi belum pulang (ikon clock out, tanpa jam masuk).
83. A — Pengaturan Wallet punya tabel Kategori per supplier (dropdown kategori Wallet, satu Simpan, kategori yang hilang di Wallet ditandai merah); isian di form Supplier tetap.
84. A — Kiriman Wallet gagal: Coba lagi (bisa ganti akun/kategori dulu), Tandai sudah dicatat manual, Coba lagi semua yang gagal; Coba lagi kompensasi juga untuk Owner.
85. A — Batalkan pembayaran (Owner, Manager, alasan wajib): faktur kembali Siap bayar, catatan Wallet dihapus otomatis; bila Wallet menolak → tugas "hapus manual di Wallet". Berlaku juga untuk kompensasi dan transfer karyawan.
86. A — Wallet mati: coba ulang otomatis dengan jeda makin panjang s.d. 24 jam (status Menunggu Wallet) sebelum gagal; banner "N kiriman tertahan" saat token terputus; Putuskan minta konfirmasi.
87. Owner (koreksi 11 Des) — **Biaya admin tetap dicatat** dan berlaku untuk semua pembayaran (supplier dan semua transfer HRD); rincian ditanyakan ulang (ronde 13b).
88. A — Brief P44 "Wallet: kategori per supplier, pemulihan, pembatalan, akun CK/HO" untuk C#1, tanpa menunggu M4; tampilan mengikuti mockup Pengaturan Wallet v12 yang dicek Owner dulu.
- Keputusan teknis PM: tiap kiriman Wallet membawa kode unik (nomor BYR/pengajuan) di catatan dan dicocokkan dengan kode itu; kategori disimpan dengan ID-nya.
89. B — Tunjangan jabatan CK tanpa tarif standar: diisi per orang di Pengaturan gaji › Per karyawan dengan nama/label bebas.

### Ronde 13b: biaya admin di semua pembayaran (11 Des)
Pembayaran yang kena: Bayar supplier (Staging, satu pembayaran bisa banyak faktur), Kompensasi (Staging), Gaji TF 1/TF 2, Freelance, Seblak Berkah (M5, mockup).
90. A — Isian Biaya admin (bawaan Rp0) di semua pembayaran; dicatat Wallet sebagai transaksi terpisah dengan akun dan kategori sama, catatan "Biaya admin · <nomor pembayaran>" (66 A berlaku lagi).
91. A — Satu pembayaran supplier untuk banyak faktur = satu isian biaya admin; tidak mengubah nilai faktur atau status lunas.
92. A — Biaya admin beban perusahaan: tidak memotong gaji, tidak tampil di payslip/rekap gaji.
93. A — Catatan biaya admin mengikuti induknya: Batalkan hapus keduanya; Coba lagi kirim yang belum tercatat; Tandai manual untuk keduanya; Ganti bukti bisa ubah biaya admin dan Wallet ikut diperbarui.
94. A — Kolom Biaya admin (bisa disembunyikan lewat Kolom) + total bulan itu di Laporan Pembayaran dan Transfer karyawan.
95. A — P44 mencakup biaya admin Bayar supplier dan Kompensasi; gaji/freelance/Seblak Berkah bersama M5.

### Ronde 14: review v12 (11 Des, `ronde14/r14-249..256`)
Langsung diterapkan (perintah Owner):
- Akun yang boleh dipakai untuk pembayaran supplier (`r14-254`) berbentuk toggle, bukan kotak centang.
- Popup WA memakai ulang popup Kirim ke WA yang sudah ada (`central-kitchen/_bersama/dialog-kirim-wa.tsx`, dipakai PO, Penjualan ke outlet, Rencana produksi), kode dan desain; dicatat di design system hub.
- Hub hanya memuat satu model tab: garis bawah merah (`r14-253`); kotak geser bukan model tab.
- Semua tabel di mockup disisir ulang terhadap aturan ⋯ dan tab tabel; tabel aplikasi yang belum sesuai dicatat sebagai usulan tugas terpisah (menunggu ACC).
- Fakta: API Wallet 2.1.1 punya `DELETE /v1/api/{type}` (records, maks 10 ID, cek references dulu) dan `PATCH /v1/api/records`; aplikasi menyimpan `transaksi_wallet_id`. Aturan ⋯ sudah ada di komponen `AksiBaris` (jumlah aksi maks tabel > 2 → ⋯ semua baris).
96. A — Status di Transfer karyawan dipisah dua kolom: **Status bayar** (Belum/Sudah dibayar) dan **Status Wallet** (Tercatat/Menunggu Wallet/Gagal); di HP kolom ke-2 = Status bayar.
97. A — Kolom WA dan filter WA dihapus; aplikasi tidak melacak WA terkirim.
98. A — Popup WA pemberitahuan gaji tanpa lampiran PDF: pesan + tautan Payslip saya; komponen popup WA ditambah pilihan tanpa lampiran.
99. Owner — Ikon WA tetap yang sekarang (gelembung chat, sama dengan "Kirim ke WA" di aplikasi).
100. B — Pengaturan Wallet: kartu Sambungan (token, tiga keadaan, toggle akun supplier) tetap di atas, lalu tab garis bawah: Kategori supplier · Akun per unit · Kategori transfer HRD.
101. A — Aturan hub: dua tabel atau lebih dalam satu halaman → tab garis bawah, satu tabel tampil; kecuali tabel di dokumen/slip, di dialog, dan tabel isian formulir.
102. A — Kotak geser (pilihan bersegmen) hanya untuk pilihan di formulir (Metode bayar, Voucher 1/2); pindah tampilan selalu tab garis bawah. Transfer karyawan: tab sejajar Gaji TF 1 · Gaji TF 2 · Freelance · Seblak Berkah · Kompensasi.
103. A — Aturan hub: pengaturan aktif/nonaktif selalu toggle; kotak centang hanya untuk memilih baris tabel atau daftar periksa.
104. A — Batalkan: catatan Wallet (dan biaya admin) dihapus otomatis lewat API; Wallet mati → dicoba ulang s.d. 24 jam, lalu "Gagal hapus" dengan Coba lagi / Tandai sudah dihapus. "Hapus manual di Wallet" hanya untuk baris Tercatat · manual (nomor catatan Wallet tidak diketahui).
105. A — Aturan hub ⋯ (mengikuti `AksiBaris`): bila satu baris saja punya > 2 aksi, semua baris tabel itu memakai ⋯ (termasuk baris 1 aksi); aksi yang tidak berlaku tidak dimunculkan; sama di HP dan laptop.

### Ronde 15: review v13 (11 Des, `ronde15/r15-257..259`)
Langsung diterapkan (perintah Owner): halaman dengan tab tabel → bilah filter (cari, filter, Kolom) di **atas** tab; berlaku untuk semua halaman sejenis dan jadi aturan hub (`r15-257`).
- Fakta: layar `r15-259` adalah Rincian gaji di HRD › Rekap gaji (HRD/Owner/Finance), bukan tampilan karyawan; karyawan melihat Payslip saya kosong sampai TF 2 dibayar.
106. A — Satu bilah filter di atas tab berlaku untuk semua tab; angka di tab ikut filter; filter yang tidak berlaku di tab aktif disembunyikan; isi menu Kolom mengikuti tab aktif.
107. A — Tab Kategori supplier: cari supplier + filter Kategori (termasuk "Tidak ada di Wallet") + Pagination bersama (tampil bila baris > ukuran halaman terkecil); hanya supplier aktif.
108. A — "Akun per unit" → tab **Akun transfer karyawan** (kolom Unit · Dicatat keluar dari akun Wallet; keterangan: gaji, freelance, Seblak Berkah, kompensasi karyawan unit ini dicatat keluar dari akun ini); tab ketiga → **Kategori transfer karyawan**.
109. A — Rincian gaji sebelum payslip terbit tetap menampilkan angka untuk HRD/Owner/Finance, tetapi kop "SLIP GAJI KARYAWAN" diganti pita "Draf perhitungan · belum terbit · tidak terlihat karyawan"; kop slip muncul setelah terbit.
110. A — Tabel di dalam kartu ringkasan tidak dihitung aturan 101 (boleh di dalam kartu); Kebutuhan tim kembali ke kartu Analisa Jadwal.
111. A — Tugas P45 (C#2): rapikan 13 layar aplikasi ke aturan ⋯, tab tabel (+ filter di atas tab), kotak geser, toggle; setelah mockup v14 OK.
112. A — Pilihan mandiri v13 disetujui: toggle untuk semua on/off, Voucher 1/2 jadi filter, Simpan per tab di Pengaturan Wallet, baris rekening kosong tanpa aksi.

113. Owner (11 Des) — Istilah tempat kerja karyawan selalu **Outlet** (termasuk 00-Central Kitchen dan Head Office); kata "unit" tidak dipakai di layar mana pun, termasuk judul kolom tab Akun transfer karyawan (mengubah 108). Berlaku juga untuk brief P44, P45, dan seterusnya.

### Ronde 16: review v14 (11 Des, `ronde16/r16-261..263`)
114. Owner — Kartu angka di Riwayat absen (`r16-261`) diganti ke gaya kartu ringkasan seperti `r16-262`: ikon + judul, angka besar hitam + satuan, baris keterangan, gradasi merah. Berlaku untuk semua kartu angka sejenis (ikuti `docs/panduan/desain-kartu-ringkasan.md`).
115. Owner — Rekap gaji (`r16-263`): "Status TF 1" dan "Status TF 2" digabung jadi **satu kolom Status**: Belum dibayar · Sudah TF 1 · Sudah TF 1 & TF 2 · Menunggu (dengan sebab, mis. Rekening kosong). Urutan kolom uang: **TF 1, TF 2, Total**. Untuk kolom gabungan ini label tersebut menggantikan "Sudah dibayar" (74).

### Ronde 17: OK mockup v15 (11 Des)
116. Owner — Mockup v15 **OK**. Mockup + design system hub di-commit; brief P44 (C#1) dan P45 (C#2) ditulis dan dijalankan. M4/M5 tetap menunggu aba-aba Owner.
117. B — Teks petunjuk kotak cari di aplikasi dibiarkan dulu (tidak masuk P45).
118. A — Di HP, tombol Banding di tabel Riwayat absen cukup ikon.

### Ronde 18: pertanyaan brief P57–P59 (11 Des)
119. Owner — Satu akun hanya satu peran; tidak ada peran ganda atau akses beberapa workspace. Bila butuh akses lebih, perannya dinaikkan (mis. Manager). (P59)
120. A — Riwayat perubahan akses: Owner melihat semua, HRD hanya baris Crew. (P59)
121. B — Payslip yang sudah terbit lalu angkanya berubah karena penyesuaian: terbit ulang sebagai versi baru bertanda Revisi; versi lama tetap tersimpan. (P58)
122. B — Unggah bukti dan Ganti bukti di Transfer karyawan boleh Finance dan Owner. (P57)

## Ronde 19 (Owner 11 Des, pertanyaan draf brief)

123. A — Absen saat tanpa sinyal memakai jam HP saat tombol ditekan, berlaku maksimal 3 hari, ditandai "offline" supaya HRD bisa memeriksa (sama dengan sistem sekarang). Lewat 3 hari ditolak, HRD mengisi manual.
124. A — Tarif gaji (Pengaturan gaji): HRD dan Owner mengubah, Manager hanya melihat.
125. A — Tanggal merah lebih dari 10 sebulan: tambahan manual HRD didahulukan, sisanya diisi dari kalender Google; perubahan manual tidak tertimpa saat sinkron.
126. A — Absen Crew CK ikut aplikasi baru (K6, mockup v15: Team Outlet = karyawan outlet + CK); catatan lama "absen CK tetap di Apps Script" tidak berlaku lagi. (P46, Owner 11 Des)
127. A — Foto selfie disimpan di bucket privat Supabase, dihapus otomatis 3 bulan setelah periode gajinya ditutup (retensi K8 tetap); pindah ke Cloudflare R2 bila penyimpanan terpakai ±700 MB dari kuota 1 GB. (P46/P54, Owner 11 Des)
128. A — Tarif gaji yang disimpan berlaku mulai bulan kerja saat disimpan (WIB); periode gaji yang masih terbuka tidak ikut berubah, angka yang sudah dibekukan tetap tarif asal. (P52, Owner 11 Des)
129. A — Daftar tarif per karyawan menyembunyikan karyawan yang keluar sebelum awal bulan berjalan; yang keluar di bulan berjalan tetap tampil. (P52, Owner 11 Des)
130. A — Teks bilah simpan Pengaturan gaji menjadi "Berlaku mulai bulan <nama bulan>", menggantikan "Dipakai mulai periode berjalan" di mockup. (P52, Owner 11 Des)
131. A — Alamat akun pengelola di Data Karyawan tetap tampil utuh untuk Owner, di daftar maupun dialog pengelola; dialog akun karyawan tetap tersamar. (P59, Owner 11 Des)
132. A — Konfirmasi absen yang dicatatkan teman (absen wakil) menampilkan nama orang yang diabsenkan; absen sendiri tanpa nama. Menjawab "Perlu keputusan Owner" di DEV-P46. (P46, Owner 11 Des)
133. A — Jadwal: versi baru yang tanggal berlakunya mendahului versi yang sudah dijadwalkan tidak membatalkannya; versi mendatang tetap berlaku pada tanggalnya (berbeda dari Sheet lama, yang menggantinya). (P49, Owner 12 Des)
134. A — Jadwal lintas Outlet: status absen dicek ke jadwal Outlet tempat absen tercatat; tanpa absen dianggap terjadwal bila ada Masuk di salah satu Outlet. (P49, Owner 12 Des)
135. A — Orang yang ditambahkan ke jadwal Outlet (selain CK) mulai dari semua hari Libur, lalu HRD memilih hari Masuk. (P49, Owner 12 Des)
136. A — Jadwal: Owner, HRD, dan Manager boleh menyimpan versi, sama seperti tab Jam kerja. (P49, Owner 12 Des)
