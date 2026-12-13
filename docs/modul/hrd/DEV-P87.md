# DEV P87 · Pengajuan contoh Alur 4

P87 menyediakan dua izin pribadi untuk verifikasi di Staging. Pemohonnya `CONTOH P87 01` dan `CONTOH P87 02`, dengan tanggal 5 dan 6 Desember 2026. Outlet 01 dipilih sebagai lokasi tetap dan wajib aktif. Keduanya tersembunyi, tidak wajib absen dan tanpa akun, tarif, pembayaran, foto atau bukti. Nomor, ID, pilihan pendaftar dan kelompok memakai ruang P87 sendiri. Pengisian memakai baris fixture langsung dengan pemicu database aktif, sehingga alur pembuatan izin Crew, nomor urut resmi dan proses kirim lonceng tidak dipanggil. Owner tetap memutuskan lewat alur resmi.

## Pemeriksaan di database

- `cek` memakai transaksi baca saja dengan potret yang konsisten. Ringkasannya mencakup jumlah karyawan, pengajuan, izin menunggu dan penanda yang cocok, serta kesiapan lokasi, periode, jendela waktu dan hasil pemeriksaan awal. `cek`, `isi` dan `hapus` memakai pemeriksaan rujukan yang sama. Katalog FK dibaca dengan SQL biasa dan predikatnya dipakai pada potret yang sama. FK independen diperiksa per ID constraint. Kolom dalam satu FK majemuk diperiksa bersama. Riwayat putusan resmi diperiksa sebagai bagian dari bentuk set P87. Rujukan terlarang membuat `cek` melaporkan `aman=false` dan jumlah keseluruhan baris set yang tertahan.
- `isi` dan `hapus` memakai satu transaksi serializable. Tabel sasaran dan prasyarat dikunci dengan `NOWAIT` sebelum ada view, kueri katalog atau snapshot transaksi. Kunci bulan mengikuti P54. Baris sasaran dikunci sebelum pengecekan rujukan. `isi` hanya berjalan dari 7 Desember hingga sebelum 1 Januari 2027 menurut jam database WIB. Jendela dan status periode diperiksa lagi sebelum commit.
- Empat baris diperiksa dari seluruh bentuknya, termasuk identitas, lokasi, status, keputusan yang ditopang riwayat dan kolom yang harus kosong. Identitas tumpang tindih, data parsial, akun tertaut, perubahan pemicu, dan rujukan asing membuat transaksi berhenti. P52 tetap menjalankan pemicu tarif. Tarif kosong pada dua contoh tidak membuat versi tarif.
- Sebelum dan sesudah mutasi, sidik SHA-256 baris HRD dan tabel Wallet terkait dibandingkan di server. Empat baris contoh dikecualikan dari sidik sesuai kunci persisnya. Nomor urut, bukti, audit, notifikasi, jadwal, tarif, logistik, Maintenance dan data non-P87 ikut diperiksa. Data mentah dan sidik ini tetap di sesi database. Keluaran publik hanya status tetap, angka agregat dan hasil prasyarat.
- Pemeriksaan gaji memakai `hrd.p54_masukan` dan `hrd.p54_overlay` untuk November, Desember dan Januari. Aturan kelayakan mengambil rumus `kelayakan.sql`. Sumber gaji tetap bisa membaca hari izin P87 lewat `tanggal_asal`. Untuk memastikan contoh tidak masuk rekap, alat menolak hari hadir atau banding yang bisa mengesahkan kehadiran, calon Tidak tampil, dan penerima transfer. Potret orang lain, tanggal hadir sah terakhir, kelayakan, temuan lain, dan catatan transfer harus sama. Selisih yang diizinkan saat isi hanya dua izin menunggu di periode sasaran.
- `hapus` hanya membersihkan dua permohonan dan dua pemohon yang identitasnya cocok penuh, masih menunggu dan bebas rujukan. Pemeriksaan mencakup relasi database yang bisa ikut menghapus baris, serta rujukan jadwal, pemeriksaan absen, pengganti dan snapshot gaji. Set yang tertahan dilaporkan utuh dengan jumlah dan alasan tetap. Dua keputusan normal membuat set tetap disimpan bersama riwayatnya.

## Dampak dan bukti

Beranda dan Temuan Desember bertambah dua izin menunggu saat pengisian, lalu kembali setelah kedua putusan. Perubahan sumber ikut mengganti tanda versi P54 dan tanda yang dibaca alur transfer P57 pada periode terbuka. Pemeriksaan tanda lama tetap berlaku. Tutup periode Desember baru dapat dibuka pada 3 Januari 2027 pukul 00.00 WIB, sesudah jendela pengisian berakhir. Selama uji Owner, gunakan Verifikasi pengajuan dan hindari menutup periode atau memproses pembayaran.

Di lokal, RPC verifikasi berjalan dengan identitas uji Owner dan peran pembanding. Tes menghitung ulang gaji dengan fungsi domain asli sebelum isi, sesudah isi dan sesudah putusan. Percobaan menutup periode memakai bulan pembanding yang sudah mencapai tenggat, fungsi penutupan asli, dan transaksi yang dibatalkan. Permintaan dengan tanda basi ditolak. Permintaan memakai hasil terbaru berhasil pada pembanding awal dan sesudah putusan. Tenggat Desember dicek terpisah sampai batas WIB yang tepat.

P86 membaca agenda dan penghitung lewat alur yang sudah ada. Contoh tanpa jadwal dan tanpa absen hanya ikut penghitung Verifikasi yang sesuai. Kesesuaian gabungan dengan cabang P86 perlu dicek PM setelah keduanya bertemu di `main`.

## Operasi Orchestrator

1. Cocokkan commit yang ditinjau dengan CI cabang, CI `main`, versi workflow dan status migrasi Staging. Periksa riwayat bahwa izin pengisian belum dipakai.
2. Jalankan **Pengajuan contoh P87 Staging** dari `main` dengan **cek**. Sebelum isi, harapkan `aman=true`, `lokasi=true`, `terbuka=true`, `jendela=true`, dan ketiga jumlah data P87 nol. Hentikan bila hasil hilang, tidak lengkap atau berbeda.
3. Dengan izin satu kali yang tercatat, jalankan **isi** sekali. Izin habis saat dipicu. Harapkan `terisi`, masing-masing dua karyawan dan pengajuan, dua menunggu, empat penanda cocok, nol tertahan. Pada kegagalan atau hasil ambigu, hentikan dan periksa lewat tindakan baca saja.
4. Jalankan **cek** lagi dan cocokkan jumlahnya sebelum mempersilakan Owner mencoba Setujui dan Tolak. Cari `CONTOH P87` dengan bulan Desember 2026, Jenis **Perizinan** dan status **Menunggu HRD**. Sesudah dua putusan, cek dua status dengan mengosongkan filter status.
5. **hapus** untuk pekerjaan kelak dengan izin Owner terpisah. Set yang sudah diputus akan melaporkan `ada_putusan` dan jumlah baris tertahan, dengan jejak tetap tersimpan.

Workflow berbagi antrean migrasi Staging dan memerlukan koneksi DB Staging beserta CA yang sudah tersedia. Pemeriksaan tujuan memakai ref Staging dari repo dan TLS `verify-full`. Sertifikat ditulis sementara dengan akses terbatas ke proses runner. `cek` dapat dijalankan ulang. Job tulis percobaan kedua ditolak. Batas waktu atau benturan kunci membatalkan transaksi dan menjadi alasan berhenti.

Integrasi CI ikut dijalankan dari `scripts/data-contoh/test_lokal.py` setelah Supabase jalur CI dinyalakan oleh langkah cakupan DB yang sudah ada. Suite dan workflow P83 tetap memakai jalur masing-masing.
