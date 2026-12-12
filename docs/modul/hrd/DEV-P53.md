# DEV P53 · Rumus gaji dan uji mundur

**Status sebagian.** P53 menyediakan fungsi domain, kontrak, dan alat uji mundur lokal. Integrasi perhitungan otoritatif di server, pembatasan akses per peran, dan impor fiktif di Staging menjadi syarat P54/P55 sebelum alur gaji siap dipakai. Semua contoh P53 fiktif.

## Kontrak untuk P54 dan P55

`packages/domain/src/hrd/kontrak-gaji.ts` mengekspor `MasukanGajiBulanan`, `HasilGajiBulanan` dan `hitungGajiUntukRekap`. Pemanggil memilih skema gaji yang sudah ditetapkan untuk periode, mengambil versi tarif P52, dan menyatukan hasil absen, banding serta izin yang efektif per orang dan tanggal. Fungsi menolak tanggal ganda agar satu banding tidak menambah hari hadir kedua kali. Parameter historis disertakan langsung dalam masukan. Kontrak TypeScript ini dijalankan juga oleh skrip Node.

| Asal arsip | Masukan per orang |
|---|---|
| `Parameter` | Bulan sebagai tanggal pertama, batas dan ambang pembulatan jam, dasar Aktual/Standar, awal Shift malam, denda telat, ambang penggandaan denda atribut, dan fraksi pembayaran untuk skema khusus. Pastikan nilai berasal dari periode yang diuji. |
| `Master_Karyawan`, `Rekap_Gaji` I/BA/BD–BE/BI–BJ | ID stabil, kode Outlet, jabatan, skema yang sudah ditetapkan, tanggal keluar, tarif khusus, tunjangan khusus, loyalitas tetap dan setor tunai tetap. Tarif umum/khusus memakai bentuk P52. Kosong pada tarif khusus menjadi `null`; Rp0 tetap Rp0. Label tunjangan baru mengikuti P52. |
| `Absensi_Bersih` A/C/F–G, `Banding`, `Perizinan` | Tanggal dan pasangan jam, status sah/menunggu/ditolak, pengajuan yang sudah disetujui, batas jam izin sebagian, serta persetujuan lembur. Jam kerja P46/P50 dipilih berdasarkan tanggal absen. CK menghitung bagian jam reguler dan menit lembur secara terpisah. |
| `Atribut_Log` | Daftar tanggal tiap pelanggaran untuk orang itu. Denda atribut dikecualikan untuk CK. |
| `Input_Bulanan` E/F/H/I | Reward Checkpoint, selisih stok, bonus dan potongan lain. Selisih stok/potongan memakai tanda seperti di Sheet karena keduanya dikurangkan di TF 2. Label baru dan asal tunjangan manual P55 masih perlu disambungkan oleh pemanggil. |
| `Rekap_Gaji` J–AI, `Absensi_Bersih` AN | Angka acuan per ID untuk 27 komponen. Peta nama komponen ke huruf kolom ada di `kolomKomponenGaji`. Persentase ditulis sebagai fraksi. Agregat dihitung dengan menjumlahkan kolom acuan, kecuali fraksi TF 1. |

P47 menghitung jam harian dan P52 memilih tarif khusus serta membulatkan bagian lembur CK. Denda telat memakai jenjang dan batas frekuensi P50. Denda atribut mempunyai ambang sendiri seperti kolom Q. CK memakai setor dan loyalitas tetap, dengan komponen makan dan denda atribut Rp0 untuk perbandingan Sheet. TF 2 minus ditampilkan apa adanya. P54 tetap perlu menetapkan kelayakan masuk daftar gaji dan aturan periode yang sudah dibekukan.

Keputusan 137 mengikuti aturan hadir P47. Hari Outlet tanpa jam pulang dan tanpa banding lupa absen yang disetujui menyumbang nol hari hadir, jam, dan pembayaran berbasis hari itu. Jika arsip Sheet membayar hari tersebut, pembanding melaporkan selisih per komponen, per karyawan, dan pada agregat periode.

Keputusan 138 mempertahankan menit lembur CK dari jam masuk/pulang yang lengkap saat banding lupa absen disetujui. Untuk jadwal sampai 15.00, absen 07.00–15.30 menghasilkan 8 jam reguler dan 30 menit lembur. Awal lembur tetap bergeser sesuai menit telat dan mengikuti batas jam dibayar. Banding tanpa pasangan jam absen hanya menambah jam reguler.

### Beberapa segmen dalam satu hari Outlet

Untuk arsip, pemanggil memilih baris pertama yang lolos K dan menyertakan jam masuk/pulang baris tersebut. Isi `durasiMajooMenit` dengan jumlah menit segmen yang lolos I, yaitu setiap catatan dengan jam pulang dan durasi 60–960 menit. Jika tidak ada yang lolos karena catatan lengkap berdurasi di bawah 60 menit, P53 memakai pengganti jam maksimal V. Jeda antarsegmen tidak ikut dijumlahkan. Satu tanggal tetap satu baris agar denda, banding, transport, makan, dan lembur harian dihitung sekali. CK mengikuti pasangan jam pada baris K karena V/AN CK memakai F/G/Q dan tidak memakai jumlah L.

## Pembandingan K20

`scripts/hrd/uji-mundur-gaji.mjs` menerima satu atau dua periode JSON yang sudah dipetakan. Angka acuan fiktif dihitung terpisah dari fungsi domain. Proses menghitung ulang setiap kali perintah dijalankan. Ringkasan berkas hanya memuat bulan, jumlah baris dan jumlah temuan. Opsi rincian menulis ke berkas lokal baru di luar repo Git dengan hak baca/tulis akun pelaksana. Gunakan nama berakhiran `*.uji-mundur-gaji.json`. K20 menggantikan pembandingan live K10. Hasilnya merupakan bahan QA di luar layar sesuai r12-229.

## Perlu keputusan Owner

1. **Denda telat.** Sheet S/T/U mengenakan denda dari menit telat dan persetujuan banding Telat (P). Banding lupa absen (N) hanya memengaruhi jam pada V. P53 mengikuti Sheet dan menjumlahkan kejadian itu untuk ambang denda bulanan. P47 tetap mengembalikan nol pada `menitTelatGaji` saat banding lupa absen, dan tes P47 tetap lulus. Owner perlu memastikan apakah tampilan P47 perlu penyesuaian lanjutan.

2. **Banding lupa absen pada baris ditolak.** Sheet K mengeluarkan baris Tolak. Banding!O dan Rekap_Gaji J/K menambahkan satu hari penuh dari banding lupa absen yang disetujui. P53 mengikuti hari pengganti dan mengabaikan jam catatan yang ditolak untuk denda serta lembur CK. CK memakai jam kerja efektif pada tanggal tersebut; rumus arsip untuk banding tanpa baris K memakai durasi dari parameter CK baru.

3. **Shift lintas tengah malam.** Import Majoo lama menyalin durasi ke Data_Absen F. Sheet H/I/L/V membayar 10 jam untuk Outlet dalam dasar Aktual bila catatan 21.00–07.00 berisi durasi 10 jam dan lolos K. AH/AJ menandai jam tidak wajar untuk diperiksa, sementara R meniadakan denda pada jam shift malam. P53 memakai durasi yang tersedia untuk baris sah dan tidak menyimpulkan hari berikutnya dari jam saja. Konfirmasi cara P54 mencatat tanggal kerja dan durasi sah untuk shift malam dari aplikasi.

4. **Durasi Outlet di bawah satu jam.** Untuk pasangan jam lengkap pada hari sah, Sheet I/L tidak memasukkan durasi di bawah 60 menit dan V membayar batas jam bila tidak ada durasi lain yang lolos. P53 mengikuti hasil ini. Jam pulang kosong tetap mengikuti keputusan 137. Owner perlu memastikan apakah pembayaran penuh untuk durasi pendek yang sudah dinyatakan sah memang dimaksudkan.

5. **Beberapa segmen pada tanggal yang sama.** P53 menerima satu baris efektif per orang per tanggal. Untuk menyamai L, pemanggil menjumlahkan segmen valid ke `durasiMajooMenit` dan mengirim jam dari baris acuan K. Menentukan baris K, menggabungkan status foto/izin/banding, dan memetakan data mentah ke kontrak tetap pekerjaan pengimpor atau P54. Owner perlu memastikan perlakuan beberapa segmen pada aplikasi, khususnya jika status pemeriksaannya berbeda.

6. **CK tanpa jam pulang.** P53 tetap mencatat nol hadir, jam dan pembayaran hari untuk catatan tanpa pulang dan tanpa banding lupa absen disetujui. Jika K memilih baris tersebut, Sheet V memberi jam reguler penuh dan AN memberi nol lembur. Owner perlu memutuskan apakah CK mengikuti aturan hadir aplikasi pada selisih arsip ini.

7. **Status Menunggu di acuan Sheet.** K Sheet mengecualikan Tolak dan masih bisa menghitung Menunggu. P53 tetap menahan status Menunggu sampai sah sesuai kontrak P47. Contoh normal kini hanya memuat status yang sepakat di kedua acuan. Tes K20 terpisah membuktikan bahwa status Menunggu yang dibayar Sheet tetap memunculkan selisih. Owner perlu menetapkan perlakuan status ini saat arsip dibandingkan.

8. **Berkas pribadi di luar Git.** Direktori data-sumber dan keluaran *.uji-mundur-gaji.json diabaikan Git. Skrip menolak tujuan rincian di dalam repo, termasuk worktree dan tautan simbolik menuju repo. Berkas dibuat baru dengan izin lokal 0600. Butir ini mencatat pengaman repo publik untuk Owner.

9. **Serah terima sebagian.** Perhitungan otoritatif di server, pembatasan akses per peran, serta impor uji fiktif di Staging masih menjadi syarat P54/P55. Hasil arsip asli masih perlu diverifikasi lokal oleh PM/Owner sebelum pindah sesuai K20.

## Sisa untuk PM

- Titik panggil server P54/P55 masih perlu pemeriksaan peran dan pengambilan data otoritatif. Simulasi sekarang berjalan di proses Node lokal, tanpa penyimpanan batch atau migrasi.
- Jalankan alur fiktif di Staging setelah titik panggil berizin tersedia. PM/Owner melakukan verifikasi arsip asli hanya di lingkungan lokal setara Staging. K20 bagi P60 masih menunggu bukti selisih Rp0 per komponen dan periode.
