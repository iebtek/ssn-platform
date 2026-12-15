# QA P93 · Opsi model agent

| Butir | Hasil | Bukti |
|---|---|---|
| 1. Opsi model | Lulus | Tugas baru mengirim ID pilihan saat membuka sesi dan saat mulai bekerja. Lanjutan meneruskan model pilihan dan menjaga pesan yang diawali tanda hubung. Tes P66 memeriksa argumen Sol bawaan secara utuh. |
| 2. Daftar putih | Lulus | Lima contoh ID di luar daftar ditolak pada kedua jalur sebelum membuat kunci penugasan, mengubah catatan agent atau papan, menggeser cabang, maupun menjalankan Codex. |
| 3. Model tercatat | Lulus | Lanjutan memakai model tercatat atau menyimpan penggantinya. Antrean lama tetap jalan dan pilihan di tengah antrean berlaku untuk pesan berikutnya. Penerusan CI merah memakai model tercatat. Lepas menghapus kolom. |
| 4. Label | Lulus | Ringkasan PM tetap memakai gaya singkat dan panel gaya panjang. Chrome memeriksa label Sonnet dan Sol pada kartu yang sama dengan susunan sebelumnya di 360, 900, 1099, 1100, dan 1280 px. Tangkapan 360 dan 1280 px ada di `/tmp/ssn-pantau/p93-screenshot/`. |
| 5. Regresi | Lulus | Sembilan tes khusus P93 gagal pada kode awal `b45c7982` dan lulus pada perubahan ini. Seluruh rangkaian Python alat PM lulus, 170 tes. Seluruh rangkaian Chrome panel lulus, 14 tes. |

`pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `pnpm build` lulus. Lint mencatat tiga peringatan di luar P93. Tes repo mencatat 836 lulus dan empat dilewati oleh konfigurasi tes yang ada.

Tes memakai proses Codex tiruan, CI fiktif, serta panel lokal dengan data contoh. Aplikasi web dan basis data berada di luar cakupan P93 sehingga Playwright aplikasi dan Supabase lokal tidak dijalankan. Pemasangan pada alat PM aktif, model yang benar-benar melayani sesi Sonnet, dan hasil CI cabang belum dibuktikan.
