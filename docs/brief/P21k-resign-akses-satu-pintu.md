# P21k: Resign/Dikeluarkan menjadi satu-satunya pintu akses karyawan

> Owner 8 Des 2026 (1 A–5 A, 6 A–8 A). Cabang `codex/p21k` dari `origin/main`. Mengubah `apps/` dan database. Modul HRD, Data Karyawan.
> **Tujuan:** akses login mengikuti status kerja karyawan, tanpa tombol ganda yang membingungkan dan tanpa jalan buntu setelah akses dicabut.

1. **Hapus tombol "Cabut akses"** (dan dialognya) dari kartu Akun & akses. Sisa: "Ganti peran" dan "Kirim ulang". Aksi `cabut` di RPC dihapus atau tidak lagi dipakai UI.
2. **Resign/Dikeluarkan menutup login:** tanggal keluar boleh hari ini atau ke depan. Akses tetap aktif **sampai akhir hari tanggal keluar**; tutup mulai hari berikutnya 00.00 WIB. Cek dilakukan **saat karyawan masuk/memakai akun** (tidak ada tugas terjadwal): bila tanggal keluar sudah lewat, akun ditolak. Samakan aturan ini di semua tempat yang membaca tanggal keluar (label Nonaktif, lonceng, login, RLS/`peran_saya`); sekarang label mulai besok tetapi lonceng berhenti di hari-H, satukan.
3. **Data tidak dihapus:** undangan/peran/Gmail tetap tersimpan, hanya aksesnya ditutup oleh tanggal keluar.
4. **Aktifkan kembali** (alasan tetap wajib): mengosongkan tanggal keluar sehingga akses menyala lagi dengan Gmail dan peran yang sama, tanpa undang ulang. Bila dilakukan sebelum tanggal keluar tiba, hanya membatalkan resign; akses tidak pernah terputus.
5. **Akun terkunci:** "Kirim ulang" dan "Ganti peran" tetap nonaktif selama karyawan berstatus resign yang sudah efektif.
6. **Owner terakhir** tetap tidak bisa di-resign.
7. **Keterangan di layar:** sebelum tanggal efektif, status akun tetap "Aktif" dengan keterangan "Resign efektif <tanggal>. Akses ditutup setelah tanggal itu." Setelah efektif, banner status yang ada ditambah satu kalimat "Akses login dicabut. Aktifkan kembali untuk mengembalikannya." Satu aksi = satu pesan; tidak ada pesan hijau tambahan.
8. **Tes:** SQL (hari-H masih bisa, hari berikutnya ditolak, aktifkan kembali memulihkan, Owner terakhir), Playwright 360 dan 1280 (tombol hilang, keterangan, banner). Jangan melemahkan tes lama; ubah tes yang menyebut "Cabut akses".
9. Tulis `docs/modul/hrd/DEV-P21k.md` dan `QA-P21k.md`. Commit dan push cabang.

## Tambahan keputusan Owner 8 Des
10. Akun yang dulu dicabut lewat "Cabut akses" lama dipulihkan lewat **Resign lalu Aktifkan kembali**: Aktifkan kembali menyalakan lagi undangan dan "Tampil di Web" karyawan itu, dengan Gmail dan peran yang sama. Tanpa tombol baru dan tanpa pemulihan massal. Tambahkan tes SQL untuk kasus ini.
11. Disetujui: peran Team Outlet baru bisa diganti setelah akunnya tersambung.

## Temuan peninjau kedua 8 Des (dec71cf), belum dikirim ke agent
12. (Penghalang) Akses undangan yang dicocokkan lewat Gmail hanya ditutup bila **tidak ada** baris karyawan aktif dengan Gmail itu. Baris arsip lama tidak boleh mengunci akun yang masih bekerja, termasuk Owner. Tambah tes: arsip tak tertaut + baris aktif untuk pengelola tak tertaut.
13. Aktifkan kembali tidak boleh buntu: baris arsip (sudah resign) dengan Gmail sama tidak menghalangi; cek peran dulu sebelum menolak karena undangan dipakai karyawan lain. Tambah tes.
14. Keputusan Owner 8 Des: HRD boleh memulihkan akun lama untuk **semua peran** (termasuk Manager, Finance, Owner) lewat Resign lalu Aktifkan kembali. Perilaku sekarang dipertahankan.

## Peninjau kedua 8 Des (27231b2): tanpa penghalang
- **Wajib sebelum rilis Prod:** cek baca-saja bahwa tidak ada pengelola atau Owner aktif tak tertaut yang Gmail-nya hanya cocok dengan baris karyawan bertanggal keluar lampau (migrasi akan menutup loginnya). Masukkan ke rilis note.
- Kasus sempit karena data ganda/salah (diterima dulu, belum diubah): (a) pengelola tak tertaut dengan baris ganda ber-Gmail sama tetap bisa login walau satu baris dikeluarkan, banner tetap menulis "Akses login dicabut"; (b) Gmail pengelola yang salah tercatat pada karyawan lain ikut tertutup saat karyawan itu resign.
