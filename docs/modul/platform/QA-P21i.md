# QA P21i — Status tugas otomatis

| Kriteria | Bukti |
| --- | --- |
| Siaga otomatis | Lulus. Git sungguhan di direktori uji, dengan hasil CI dan proses fiktif. CI kosong/merah, proses aktif atau tak bisa dibaca, dan commit baru yang belum digabung menahan Siaga. Kunci yang masih tercatat memunculkan tanda kecil. |
| Done alat | Lulus. CI main hijau menempatkan tugas tanpa perubahan `apps/` di Done otomatis. CI antre atau merah menahan status. Tugas aplikasi tetap mengikuti OK uji Owner serta rilis Prod manual. |
| To Do pindah berdasarkan commit | Lulus. Cabang tepat di patokan tetap di To Do. Commit lokal dan commit remote yang lebih maju dari cabang lokal pindah ke WIP. Tes membandingkan isi berkas catatan sebelum dan sesudah. |
| Data lama dan catatan berbeda | Lulus. Regresi papan lama, To Do yang tertinggal, dan Done alat manual yang ternyata mengandung perubahan aplikasi diperiksa. |
| Render 188 × 49 | Lulus untuk panel dan papan. Seluruh baris muat, termasuk label Siaga, peringatan kunci, dan Done otomatis. |
| Langkah typecheck | Lulus. Tes menggunakan respons percobaan kedua dari dua halaman. Typecheck selesai walau label lama masih aktif, browser dipilih sesuai nomor API, dan jeda antarlangkah ditampilkan dengan jelas. Kotak CI dan rincian tahap tugas memakai pembacaan itu. |

Sebanyak 37 tes Python lulus. Typecheck, lint, tes unit dan build repo juga lulus. Playwright tidak dijalankan karena tidak ada perubahan layar aplikasi. CI cabang dijalankan PM. Tampilan pada tab terminal Owner dan snapshot yang memicu laporan awal belum diverifikasi langsung.
