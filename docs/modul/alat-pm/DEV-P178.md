# DEV P178 · Tes identitas alat Orchestrator

## 1. Sebab gagal

`tes_p107_identitas.py` menerima jalur `gabung.sh` hanya dari argumen CLI. Saat seluruh tes alat dijalankan lewat `unittest discover`, modul diimpor tanpa argumen itu, sehingga `setUp` memakai `SUMBER` yang belum tersedia dan 13 kasus gagal sebelum menguji pengaman. Tes ini juga memang membutuhkan sumber alat terpasang untuk uji P107 terisolasi.

Sumber `gabung.sh` terpasang saat pemeriksaan sudah berbeda dari SHA sumber asli P107 karena patch pengaman P107 sudah terpasang. Saya tidak mengubah sumber terpasang. Untuk uji, saya membuat salinan sementara, membalik patch hanya pada salinan itu untuk pembanding asli, lalu menghapus seluruh salinan sementara.

## 2. Perbaikan

`GabungIdentitas.setUp` sekarang melewati kasus P107 dengan alasan jelas bila tes dipanggil lewat discovery tanpa sumber CLI. Saat dijalankan dengan argumen sumber, alur lama tetap berjalan penuh, termasuk pemeriksaan SHA, verifikasi patch, dan 13 skenario identitas. Tidak ada pemeriksaan identitas yang dihapus atau dilonggarkan.

## 3. Cara pasang oleh Orchestrator

Pasang setelah cabang ini ditinjau dan CI hijau.

1. Dari akar repo, jalankan uji P178 dan P107 pada sumber terpasang. Uji P107 harus memakai `--asli` dan tanpa `--asli` sesuai [QA-P178](QA-P178.md).
2. Salin `gabung.sh` ke cadangan baru di folder alat PM. Jangan menimpa cadangan yang sudah ada.
3. Pasang perubahan alat yang sudah disetujui dengan prosedur P107 yang tercatat di [DEV-P107](DEV-P107.md). Sumber terpasang tidak diubah oleh agent ini.
4. Jika pemasangan atau pemeriksaan gagal, pulihkan `gabung.sh` dari cadangan yang baru dibuat dan ulangi pemeriksaan SHA sumber pemulihan.

## Sisa untuk PM

Jalankan CI cabang, ulangi uji terhadap sumber alat terpasang, lalu pasang hasilnya di folder alat PM. Gabung nyata dan dampak ke remote tidak dijalankan di worktree ini.
