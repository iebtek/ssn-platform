# DEV P111 · Tes konflik simpan dan upgrade P55

`tests/p55-kunci-bersamaan.mjs` memakai dua sesi HRD dengan revisi awal yang sama. Review lanjutan menemukan jaminan fixture yang perlu dipertahankan, sehingga tiap skenario memastikan riwayat karyawan kedua tepat satu setelah pembacaan awal. Review yang sama mengembalikan perbandingan respons simpan A dengan nilai yang terbaca sesudah commit. Tes membuktikan tab B menunggu kunci bulan milik tab A. Setelah tab A menyimpan, tab B ditolak saat revisi nominal atau revisi pembagian sudah kedaluwarsa. Tes memeriksa nominal, catatan, total, bagian manual, nomor revisi, dan isi riwayat. Fixture memakai ID unik. Pembersihan juga menghapus riwayat akses yang dibuat oleh penambahan dan penghapusan undangan uji.

`tests/p55-upgrade.mjs` membentuk ulang objek uji P54 dalam satu transaksi, memasukkan data lama fiktif, lalu memutar empat migrasi P55. Sebelum memeriksa 13 hasil, skrip memasang kembali definisi aktif fungsi sumber dan simpan di dalam transaksi yang sama. Pemeriksaan berjalan lewat kontrak terkini, termasuk fungsi simpan P88. SQL diberi batas waktu dan seluruh transaksi dibatalkan, termasuk perubahan skemanya. Hasil SQL yang gagal atau daftar tes yang kurang, gagal, atau dilewati membuat skrip keluar dengan status gagal.

Kedua skrip menggunakan pemeriksaan soket dan label Docker yang sudah dipakai P92, lalu memakai ID kontainer yang diperiksa. Untuk uji lokal gunakan workdir Supabase baru dengan konfigurasi dan migrasi repo, ID `ssn-ck-jalur-3-p111`, dan port database jalur C#3 (`60302`). Jalankan `supabase db start` pada workdir tersebut. Cocokkan nama, status aktif, dan label proyek kontainer sebelum setiap uji.

```sh
SSN_JALUR=3 node tests/p55-kunci-bersamaan.mjs supabase_db_ssn-ck-jalur-3-p111
SSN_JALUR=3 node tests/p55-upgrade.mjs supabase_db_ssn-ck-jalur-3-p111
```

Job `check` memanggil masing-masing skrip sekali setelah P54 dengan kondisi database dan nama kontainer yang sama. Perintah P54 dan area typecheck P112 dipertahankan. Bukti uji ada di [QA P111](QA-P111.md).

## Sisa untuk PM

Identitas penulis dan pembuat commit yang disetel untuk publikasi telah diverifikasi setelah izin Owner. PM meninjau dua commit P111 dan menjalankan CI cabang. Pemeriksaan lokal diulang setelah cabang menyusul P110 di `origin/main` `5f0dbefc`.
