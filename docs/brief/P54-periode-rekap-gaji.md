# P54 · Periode, Rekap, Rincian gaji dan Tutup periode (cabang `codex/p54`)

**Tujuan:** HRD dan Finance memeriksa angka dan temuan sebelum membayar, lalu menyimpan hasil periode secara utuh agar riwayat tetap bisa ditelusuri.

Baca: `docs/brief/P46-P60-aturan-bersama.md`, antrean paket 9, mockup final `docs/modul/hrd/referensi-mockup/mockup-hrd-v4-m4.html`, `docs/modul/hrd/referensi-review-m4/keputusan-review-m4.md` nomor 7, 23, 27, 44–52, 63–64, 68, 79, 109, 114–115, 121 dan r12-229/233/234. Baca juga `docs/modul/hrd/peta-migrasi.md` M5/K8/K20. Perilaku lama: `SN-Sistem/docs/modul/rekap-gaji/PRD.md`, `src/core/Code.js` (`eligibleInfo_`, alur arsip), `src/core/Stempel.js`.

## Butir (satu commit per butir)

1. **Domain + tes.** Bulan kalender absen, tanggal target TF di bulan berikutnya, status rekap dan aturan penutupan sebagai aturan teruji. Pakai hitungan P53 dan rekap sah P48. Absen Perlu dicek belum dihitung. Verifikasi siapa masuk daftar gaji terhadap `eligibleInfo_`, termasuk karyawan Tampil yang tidak wajib absen. Minta PM menyelesaikan kasus itu untuk aturan Tidak tampil (64).
2. **Database + RLS + RPC.** Layanan server untuk periode, rekap dan rincian dengan identitas karyawan serta komponen hitung yang konsisten. Penutupan atomik, tercatat dan aman diulang: kunci snapshot angka, absensi dan pengajuan bulan itu, cegah edit lintas jalur, pertahankan data bulan baru. Koordinasikan kunci ini dengan P46/P47/P48/M2 dan jalur tulis P55. Periode terkunci masih menerima status pembayaran resmi dari P57. Sediakan kontrak P55 untuk penyesuaian dan P57/P58 untuk pembekuan TF 1, pembayaran dan publikasi TF 2. HRD dan Finance perlu akses baca sesuai layar, Owner/Manager/HRD boleh menutup. Pastikan role dan route di server serta menu.
3. **`periode` — Periode gaji (7, 23, 27, 47–49, 63, 68, 79, 114).** Pemilih periode, empat kartu angka sesuai mockup, pakai stepper bersama: Batas banding tgl 2 pukul 23.59 → TF 1 tgl 5 → TF 2 tgl 15 → Tutup periode manual (sekitar tgl 16 anjuran). Kartu langkah aktif punya aksi sesuai langkah, termasuk Rekap gaji dan tujuan Transfer karyawan P57. Temuan dihitung ulang saat dibuka, berisi jumlah dan tautan ke sumber. Temuan memberi peringatan. Pakai WIB, sama dengan tenggat di P47. Tanpa Transparansi dan kartu masa banding.
4. **`rekap`, `rekap-saring` — Rekap gaji (23, 115).** Buka dari Periode gaji. Cari nama, filter Outlet/Jabatan/Status, tombol Export (format dan cakupan dikonfirmasi PM), klik baris membuka rincian. Status kolom kedua: Belum dibayar, Sudah TF 1, Sudah TF 1 & TF 2, Menunggu beserta sebab. Filter mengelompokkan semua sebab Menunggu menjadi satu pilihan. Urutan nominal TF 1, TF 2, Total. Pakai status pembayaran resmi dan jaga periode saat kembali.
5. **`rinci` — Rincian gaji (79, 109, 121, r12-233).** Komponen format payslip bersama: identitas, Kehadiran, Transfer 1/2, total dan keterlambatan. Kartu Transfer serta status terbit. Sebelum TF 2 dibayar, pita Draf perhitungan, angka hanya untuk peran berwenang dan Unduh PDF nonaktif. Setelah terbit, tampilkan kop dan gunakan status/data slip resmi. Bagikan WA dan penerbitan/versi payslip dikerjakan di P58. Pembayarannya P57. Tambahkan komponen bersama ke hub.
6. **`tutup` — Tutup periode (27, 47, 63, 64, 79).** Tampilkan kondisi TF 1/2, Seblak Berkah, jumlah tanpa absen, retensi foto dan daftar orang belum dibayar. Absen belum dicek ditampilkan jumlahnya serta tautan Perlu dicek. Kedua peringatan tetap mengizinkan penutupan oleh peran yang sah. Terapkan Tidak tampil bagi cakupan yang disepakati (64), dapat dipulihkan HRD. Geser layar ke bulan berikutnya dan bulan lama dapat dibuka kembali sebagai riwayat. Sambungkan retensi foto sesuai aturan yang dikonfirmasi PM. Penutupan sendiri tidak menerbitkan payslip.

## Bergantung

- P48 untuk hasil absen sah, atribut dan tautan temuan. P53 untuk rumus. Koordinasikan sumber status dengan P56/P57. P54 menyiapkan kontrak, P57/P58 memasok pembayaran/penerbitan dan PDF payslip. Saat belum ada sumber, tampilkan belum tersedia. Jangan mengisi angka atau status pembayaran rekaan.

## Wilayah berkas

- Halaman baru Periode/Rekap/Rincian di `apps/web/app/head-office/`, komponen bersama `apps/web/app/_hrd/`, menu `apps/web/app/gaya/workspaces.ts`, hub, `packages/domain/src/hrd/`, migrasi P54 `20261218005400`–`20261218005499`, tipe DB, tes dan DEV/QA P54.

## Selesai bila

- Angka rekap, rincian dan export cocok untuk periode dan cakupan yang sama. Tabel bersama, pagination bersyarat, satu pesan per aksi, tabel HP geser (termasuk dialog/kartu), kartu angka ikut `docs/panduan/desain-kartu-ringkasan.md`.
- Tes server membuktikan penutupan dengan transfer tertunda dan absen Perlu dicek, tanpa perubahan data bulan depan. Uji penutupan ulang, larangan perubahan sumber periode lama, akses Crew/Finance yang dibatasi, serta status transfer resmi yang tetap bisa diperbarui.

## Cara uji Owner

- Di HP, buka Periode gaji contoh, ikuti tautan Temuan, saring Rekap dengan Menunggu dan buka Rincian Draf. Tutup periode contoh yang masih punya pembayaran dan absen tertunda, lalu cek bulan baru terbuka dan angka bulan lama tetap sama.

## Mockup

Tangkapan dari mockup desain asli dengan data contoh atau disamarkan. Klik gambar untuk memperbesar.

### Ringkasan dan temuan — Periode gaji

[![Mockup Ringkasan dan temuan — Periode gaji](../modul/hrd/referensi-mockup/p54/periode.png)](../modul/hrd/referensi-mockup/p54/periode.png)

Mockup memberi label Tidak tampil otomatis untuk karyawan tanpa absen. Cakupan aturan ini mengikuti konfirmasi di brief.

### Daftar gaji outlet dan CK — Rekap gaji

[![Mockup Daftar gaji outlet dan CK — Rekap gaji](../modul/hrd/referensi-mockup/p54/rekap.png)](../modul/hrd/referensi-mockup/p54/rekap.png)

### Filter Status terbuka — Rekap gaji

[![Mockup Filter Status terbuka — Rekap gaji](../modul/hrd/referensi-mockup/p54/rekap-saring.png)](../modul/hrd/referensi-mockup/p54/rekap-saring.png)

### Draf sebelum TF 2 dibayar — Rincian gaji

[![Mockup Draf sebelum TF 2 dibayar — Rincian gaji](../modul/hrd/referensi-mockup/p54/rinci.png)](../modul/hrd/referensi-mockup/p54/rinci.png)

### Dialog Tutup periode — Periode gaji

[![Mockup Dialog Tutup periode — Periode gaji](../modul/hrd/referensi-mockup/p54/tutup.png)](../modul/hrd/referensi-mockup/p54/tutup.png)

Mockup mencontohkan penghapusan foto otomatis setelah tiga bulan dan status Tidak tampil otomatis. Retensi foto dan cakupan Tidak tampil mengikuti konfirmasi di brief.

[File sumber HTML](../modul/hrd/referensi-mockup/mockup-hrd-v4-m4.html) — GitHub menampilkan kode sumbernya.
