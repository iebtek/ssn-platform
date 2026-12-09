# Serah terima: chat PM kedua (Broadcast, Dokumen/Panduan, Onboarding, SPK)

> Dibuat 8 Des 2026. Dua chat PM bekerja di satu proyek, satu panel, satu CI.

## Pembagian
- Chat 1: revisi HRD (P21), lalu M2 dan seterusnya. Chat 2: Broadcast, Dokumen & Panduan, Onboarding, SPK.
- Agent: agent bebas dipakai chat mana pun (siapa cepat dia dapat, Owner 8 Des). Sebelum menjalankan, baca ulang `alat-pm/agents.json`: kosong = `judul` "Siaga" dan tidak ada proses `codex exec resume` untuk sesinya. Tandai dulu (`brief`, `judul`, `cabang`, `chat`: nama topik) baru jalankan. Agent tetap milik chat itu sampai tugasnya selesai dan CI hijau, lalu `judul` kembali "Siaga" dan `chat` dihapus. Jangan menyela atau melanjutkan agent bertanda chat lain.

## Aturan chat 2
1. Awali dengan `/pm-mulai`, lalu baca berkas ini.
2. Bila semua agent terpakai: lanjutkan diskusi, mockup, dan brief; brief yang sudah di-ACC masuk `todo` di `papan.json` dan dijalankan begitu ada agent kosong. Isi `antre_sejak` (ISO, WIB) dan `chat` supaya tampil di antrian panel; hapus `antre_sejak` saat dijalankan. Yang antre duluan dapat duluan, kecuali Owner bilang "urgent" (`urgent: true`).
3. Berkas bersama (`docs/STATUS.md`, `alat-pm/agents.json`, `papan.json`, `tugas-ok.json`): baca ulang tepat sebelum diubah, ubah hanya baris miliknya, jangan menimpa seluruh berkas.
4. Git di folder utama: `git add` jalur eksplisit, commit, `git pull --rebase --autostash origin main`, lalu push. Gabung ke `main` satu per satu; tunggu CI main chat lain selesai.
5. Selama P21a belum di `main`, jangan menyuruh agent mengubah `workspace-shell.tsx`, `workspaces.ts`, `apps/web/app/_hrd/**`, `outlet/**`. Diskusi, grill, dan mockup boleh langsung.
6. Kode brief: pakai P22 ke atas. Epic tugas ditulis di kunci `epic` pada `papan.json`.

## Sudah diputuskan (jangan dibahas ulang)
- Pengumuman untuk Team Outlet lewat **lonceng** di kanan atas (dikerjakan P21a). Menu sidebarnya dihapus.
- Akun yang terhubung ke karyawan tetap punya fitur Team Outlet apa pun perannya (P21a).

## Temuan Owner yang ditunda ke chat 2
- Menu Onboarding muncul di akun karyawan, padahal menurut Owner seharusnya tidak ada.
- Tampilan Onboarding di detail karyawan kurang jelas.
- Menunggu jawaban Owner: akun robot Google untuk sinkron Dokumen.

Acuan: `docs/brief/P15b-hrd-broadcast-dokumen-onboarding.md`, `docs/modul/hrd/referensi-mockup/mockup-hrd-lengkap.html` bagian "M1 Broadcast · Panduan · Onboarding".

## Hasil cek kode chat 2 (8 Des), bahan revisi P22
- Menu Onboarding karyawan muncul hanya bila akun punya langkah belum tuntas; langkah dibuat hanya saat **Daftar baru** disetujui. "Onboarding Tim" muncul untuk SPV/Wakil SPV.
- Detail karyawan hanya menampilkan teks `status_onboarding` + batas tanggal, bukan daftar langkah seperti mockup `detkar`.
- `status_onboarding` diisi "Belum selesai" saat disetujui dan tidak pernah diperbarui, jadi detail dan daftar Data Karyawan tetap "Belum selesai" walau 7/7.
- Langkah Baca Peraturan SN / Baca SOP tidak pernah tuntas bila tidak ada dokumen "Ikut onboarding" yang berlaku.
- Kerja di `apps/` menunggu P21a dan P21b masuk `main`.

## Jawaban Owner 8 Des dan mockup
- Karyawan **tidak** punya Onboarding (1 B). TTD SPK tidak otomatis hilang; usulan pintu baru: pengingat di Beranda (menunggu konfirmasi).
- HRD melihat dan **mencentang dari detail karyawan** (2 A). Langkah baca tanpa dokumen tetap menunggu + peringatan HRD (3 A). Akun robot Google disiapkan setelah revisi tampilan (4 A).
- Mockup menunggu ACC: `docs/modul/hrd/referensi-mockup/mockup-onboarding-komunikasi.html`.

## Grill Onboarding putaran 1 (Owner 8 Des)
- Menu HRD › Onboarding dihapus; diganti kartu ringkasan bertab (pola kartu Faktur Pembelian) di atas daftar Data Karyawan (1 A). Tab: Onboarding berjalan + karyawan keluar (2 Ya). Acuan gambar: `docs/modul/hrd/referensi-onboarding-8des/`.
- Tab keluar: tanggal keluar 30 hari ke depan, dibedakan antara yang akan keluar dan sudah keluar; nama tab bukan "Akan keluar" (3 A, wording menunggu).
- "Berlaku untuk" tetap ada supaya bisa dibedakan outlet atau CK (4 B).
- TTD SPK tetap di aplikasi lewat pengingat Beranda (5). Centang langkah tatap muka: HRD, Owner, Manager dari detail karyawan; Onboarding Tim SPV dihapus (6 A + Manager). Centang bisa dibatalkan, tercatat di Riwayat (7).
- Template SPK pindah ke Dokumen (keputusan PM).

## Grill Onboarding putaran 2 (Owner 8 Des)
- Tab kedua bernama **Perlu pengganti**; label Segera keluar · tgl (kuning) dan Sudah keluar · tgl (abu) (1 A, 2).
- Nama hilang dari Perlu pengganti saat HRD menyetujui karyawan baru dan memilih "Menggantikan" (kolom `menggantikan_id`), atau HRD memilih "Tidak perlu pengganti" (3 A).
- Dokumen onboarding mengikuti "Berlaku untuk": Peraturan SN untuk semua, SOP sesuai kelompok (4 A). Pilihan "Berlaku untuk" jadi Semua · Team Outlet · Central Kitchen (5 A).
- Batal centang: HRD, Owner, Manager (6). Kartu ringkasan tampil untuk semua yang punya akses menu Data Karyawan (7).
- Mockup diperbarui, menunggu ACC: `docs/modul/hrd/referensi-mockup/mockup-onboarding-komunikasi.html`.

## Grill Onboarding putaran 3 (Owner 8 Des)
- Data Perlu pengganti berasal dari tombol Resign di detail karyawan (`tanggal_keluar` boleh tanggal mendatang).
- Tombol "Tidak perlu pengganti" tetap ada: keputusan HRD, tercatat di Riwayat; nama tidak hilang otomatis (1 A).
- Onboarding selesai 7/7: kartu turun ke paling bawah detail jadi satu baris "Onboarding selesai · tgl" + tombol Lihat langkah (2 A).
- Batalkan centang: tombol ikon putar balik (keterangan saat disorot) + popup konfirmasi; onboarding kembali Berjalan (3 Ya).
- "Menggantikan" di popup Setujui wajib dipilih bila outlet punya nama di Perlu pengganti (nama atau "Bukan pengganti"); bila tidak ada, disembunyikan (4 A).
- Popup Atur dokumen: bagian "Perubahan terbaru" hanya muncul untuk dokumen wajib yang berubah di Drive; mockup memuat dua versi.
- Gambar acuan revisi: `docs/modul/hrd/referensi-onboarding-8des/5..10-revisi-mockup-v2-*.png`.

### Revisi wording (Owner 8 Des, setelah putaran 3)
- Angka Perlu pengganti = nama yang masih ada di daftar. Nama hilang dan angka berkurang saat karyawan baru disetujui sebagai pengganti atau HRD menandai tidak perlu. Ada layar contoh angka 0.
- Tombol laptop jadi "Tandai tidak perlu" (HP tetap "Tidak perlu") supaya terbaca sebagai aksi, bukan status.
- Teks popup Tandai tidak perlu pengganti dan teks bantu Menggantikan ditulis ulang. Syarat "kolom tidak muncul bila outlet tak punya nama di Perlu pengganti" pindah ke catatan mockup, bukan teks untuk pengguna.
- Gambar acuan: `docs/modul/hrd/referensi-onboarding-8des/11-13-*.png`.

### ACC mockup dan brief P22 (Owner 8 Des)
- Mockup di-ACC, grill selesai (1 A, 2 A). Brief `docs/brief/P22-hrd-onboarding-komunikasi.md` antre di papan.
- Perlu pengganti hanya untuk tanggal keluar ≥ 1 Nov 2026 (1 A).
- Head Office jadi kelompok sendiri (2 B): Berlaku untuk = Semua · Team Outlet · Central Kitchen · Head Office; kategori dokumen baru SOP HO dari subfolder Drive "SOP HO" yang dibuat HRD (Owner 8 Des, 1 A).

## Revisi uji P22 (Owner 8 Des)
1 A–6 A, 8 B: dikerjakan sekarang lewat `docs/brief/P22b-hrd-revisi-kartu-ringkasan.md`. Butir 7 (Data diri) dipegang chat PM sebelah, tidak dikerjakan di sini.

## Posisi saat jeda (8 Des 07.48)
- P22b selesai di `codex/p22b` (`0963146`); CI `47956771204` perlu dicek atau dijalankan ulang (runner laptop ikut mati saat laptop ditutup).
- Pertanyaan terbuka ke Owner: 1 A gabung begitu CI hijau / 1 B coba pratinjau dulu.
- C#1 tetap bertanda chat Broadcast di `agents.json` sampai P22b digabung dan CI `main` hijau.
- Saat lanjut: pasang lagi pemantau CI (`tunggu-ci.sh`) dan pemeriksa CronCreate 30 menit, karena keduanya hanya hidup di sesi.

## Serah terima 9 Des dari PM#1 (revisi uji Owner 9 Des)
Owner memutuskan: **PM#2 memegang seluruh pengerjaan** `docs/brief/kebutuhan-uji-9des.md` bagian A dan B (mockup, brief, agent, tinjauan, gabung). PM#1 hanya memfinalkan kebutuhan. Gambar uji: `docs/modul/hrd/referensi-uji-9des/`. Bagian C (kunci absen pulang) dicatat untuk M4. BUG-12 tetap di PM#1.
Status: kebutuhan **menunggu konfirmasi akhir Owner**; serah terima berlaku setelah baris status di berkas kebutuhan berubah jadi "final".
