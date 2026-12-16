# DEV P104 · Beranda Crew dan Absen

- Beranda dan rute lama memakai alur yang sama dari `_hrd/absensi/depan.tsx`. Tombol kamera mengikuti ikon Absen dari Design hub. Dialog Libur mengikuti DialogKonfirmasi di Jadwal. Dialog pengumuman mengikuti kepala, isi, dan kaki dialog keputusan Pengajuan. Daftar Pilih teman tetap memakai TabelCK.
- Tombol Baca memakai outline kecil dalam kartu PengumumanBeranda. Tombol Absenkan teman / freelance memakai outline 36 px dan Users 14 px. Pemakai PengumumanBeranda hanya Beranda Crew. PengingatWajib tetap terpisah.
- PM memilih untuk mempertahankan Perlu dicek setelah absen lengkap. RPC Hari Absen menampilkan Libur dari jadwal efektif. Riwayat dan Rekap tetap memakai aturan lama.
- Pemeriksaan pulang memakai akun subjek, termasuk ketika kiriman datang dari antrean offline. Data dialog teman hanya memuat jumlah dan judul ringkas. Dialog teman tidak memberi akses ke pengumuman orang lain. Klien memakai `tahan_pulang` khusus subjek. Nilai `pengumuman` yang sebelumnya menahan tombol berdasarkan pelaku dinetralkan di pembaca bersama sehingga formulir lama dan halaman Freelance masih bisa memakai pembaca tersebut. Definisi aktif `hrd_catat_freelance` mengganti blok P51 terakhir dan mengizinkan pulang meski Crew pencatat punya kewajiban konfirmasi. Definisi P51 terdahulu ditimpa oleh migrasi yang sudah ada.
- Tim hari ini hanya membaca outlet dari akun tertaut melalui pemeriksaan P97. Data berisi nama panggilan, status, dan jam. Jika nama panggilan kosong, gunakan kata pertama nama. Telat dihitung dari menit masuk WIB, toleransi outlet, dan izin masuk sebagian yang disetujui.
- Avatar dan garis waktu merupakan pengecualian khusus Beranda dari PM. Keduanya tercatat sebagai **DRAF untuk review** di Design hub. Keadaan kosong memakai IsiTabelKosong. Pengajuan terbaru mengikuti urutan waktu kirim dari RPC dan ditampilkan tiga baris.

## Urutan migrasi

1. `20261221010600_hrd_absen_hari_libur.sql`
2. `20261221010601_hrd_tahan_pulang_subjek.sql`
3. `20261221010602_hrd_tim_hari_ini.sql`

Nomor disesuaikan agar P104 diterapkan setelah P98 dan P105. Isi ketiga berkas SQL identik dengan versi sebelumnya.

## Rujukan menu yang diperiksa

- Pendaftaran layar `/outlet/absen/` tetap dipakai penjaga akses. Daftar sidebar dan pencarian menu memuat Riwayat absen dan Jadwal. Tautan Absen tim membuka Pilih teman dan mendukung dibuka di tab lain.
- Rujukan navigasi aktif diperbarui pada Beranda, Pilih teman, tes akses P97, tes Absen/Freelance P46 dan P51, tes daftar P88, serta Design hub. Tes P15a dan Area memperbarui pemeriksaan tombol Apps Script. Tes bilah P14z memeriksa tombol di dalam kartu di Beranda dan rute lama. Tes kamera tetap membuka alamat langsung. Pencarian rujukan pemberitahuan tidak menemukan tujuan ke menu Absen.
- Tautan balik internal kamera, ringkasan, dan hasil masih menuju alur Absen yang aktif. Halaman lama tetap menampilkan keadaan akun belum tertaut dan Kantor Pusat.

## Sisa untuk PM

- `apps/web/app/outlet/freelance/page.tsx:114` masih berisi Kembali ke Absen. PM juga dapat membersihkan pembacaan angka lama di baris 60 bersama perubahan halaman tersebut.
- `docs/modul/hrd/PRD-M0-M1.md:68` dan `:124` mencatat Apps Script sebagai rute peralihan sampai M4. Rujukan menu pada `docs/modul/hrd/DEV-P88.md:135`, `:147`, dan `docs/modul/hrd/DEV-P97.md:15` mencatat pengujian versi lama.

## Revisi tinjauan PM

- Owner tertaut bisa membuka Pilih teman dari Beranda dan rute Absen lama, serta mencatat masuk dan pulang teman satu outlet. Catatan tetap menyimpan akun dan karyawan Owner sebagai pelaku. Manager dan HRD tertaut hanya bisa mencatat absen sendiri.
- Owner tertaut dapat melihat pilihan shift Freelance, mengambil selfie dan mencatat masuk/pulang pada outlet sesi. Shift aktif dari outlet lain tidak menawarkan aksi. Pendaftaran tetap memakai hak Crew dan aturan nama P105. Migrasi tambahan `20261221010603_hrd_owner_absen_dan_antrean.sql` berlaku sesudah tiga migrasi P104.
- Jika server menahan kiriman pulang, perangkat menyimpan alasan bersama ID dan foto kiriman dalam IndexedDB. Akun sendiri menerima judul dan tautan pengumuman yang wajib dikonfirmasi. Wakil menerima nama teman, judul, dan keterangan bahwa teman harus mengonfirmasi lewat akunnya sendiri. Antrean menggunakan ID semula setiap kali mengirim ulang.
- Tombol Baca memakai outline standar 36 px. Teks Libur menyebut bahwa Perlu dicek tampil setelah masuk dan pulang tercatat, dengan pengecualian lembur disetujui. Aturan Riwayat dan Rekap tetap memakai perhitungan yang sudah ada.

### Crew tanpa akun aktif

- Daftar teman dan catatan masuk memakai ID karyawan. Keduanya tersedia bagi karyawan satu outlet yang aktif dan tampil di web walau belum punya akun. Pengumuman wajib juga terikat ke ID karyawan. Pelaku wakil, termasuk Owner, tidak dapat mengonfirmasi atas nama subjek.
- Jika profil Crew belum tertaut, Crew memilih namanya lewat Hubungkan akun dan HRD menyetujui pengajuan yang cocok. Pengumuman tetap muncul setelah akun diaktifkan karena ID karyawan sama. Jika akses Crew sebelumnya dicabut, gunakan alur akun karyawan yang berlaku di Data Karyawan, termasuk Aktifkan kembali bila status karyawan sudah keluar. Pemeriksaan P59 mencatat perubahan akses.
- Setelah Crew mengonfirmasi sendiri, kiriman wakil yang masih berlaku dapat dikirim ulang. Jika hari sudah berganti dan jam pulang kosong, Banding Pulang kosong tersedia untuk akun Crew sesuai fase dan tenggat Banding. Persetujuan HRD berlaku pada koreksi perhitungan kehadiran menurut aturan Banding. Jalur ini tidak mengonfirmasi pengumuman dan tidak mencatat ulang kejadian kamera. Acuan `PRD-M0-M1.md` §3.3, `PRD-M2.md` §4, dan `DEV-P59.md`.

### Pilih teman saat onboarding

- Beranda menyembunyikan tombol teman selama langkah onboarding 1–4 belum tuntas. Ini mengikuti mockup yang disetujui. Setelah menu Absen dihapus, Crew onboarding tidak punya pintasan terlihat ke Pilih teman. Alamat lama `/outlet/absen/?pilih=teman` masih bisa dibuka oleh Crew yang berhak.
- Opsi A, rekomendasi, pertahankan mockup dan gunakan rute langsung bila perlu. Opsi B, setelah persetujuan tampilan, tampilkan satu tombol outline Absenkan teman / freelance setelah kartu progres. Tidak ada perubahan tampilan onboarding untuk membuka pintu itu pada revisi ini.

## Integrasi P105 dan tindak lanjut pemulihan

- Cabang ini menggabungkan head P105 `0e65087e`. Konflik Design hub diselesaikan dengan mempertahankan bagian Beranda Crew dan Kartu ringkasan kehadiran. Tes Freelance gabungan mencakup nama satu kata P105 serta shift Owner P104. Revisi ini memakai validasi dan peran pendaftaran yang sudah ditetapkan P105.
- Simulasi gabung P98 `0f7f17e7`, P102 `19b03859`, P105, lalu P104 berhasil tanpa konflik tambahan. Nomor migrasi P104 tetap `20261221010600`–`20261221010603`.
- Popup wakil memberi petunjuk Crew untuk memilih Hubungkan akun saat masuk dan menghubungi HRD bila perlu. Tombol tunggal Mengerti menutup popup. Crew penerima tetap mengonfirmasi lewat akun sendiri.
- Setelah tanggal berganti WIB, Crew tertaut dapat mengirim Banding Pulang kosong dalam fase yang diizinkan. HRD memutus lewat Verifikasi pengajuan. Putusan tidak mengisi kejadian kamera atau mengonfirmasi pengumuman. Rute langsung Pilih teman saat onboarding tetap `/outlet/absen/?pilih=teman`. Beranda onboarding mengikuti layout mockup yang sudah disetujui.
