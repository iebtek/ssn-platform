# QA P87 · Hasil lokal

| Butir | Hasil dan bukti |
| --- | --- |
| 1 · Dua izin fiktif | Lulus. RPC daftar sungguhan sebagai Owner mengembalikan dua pemohon dengan data yang cocok untuk pencarian, bulan, jenis dan status. Detail tidak punya bukti. Crew, Finance dan Inventory tidak bisa memutuskan. Crew dan Finance tidak melihat contoh di daftar masing-masing. |
| 2 · Pagar workflow, DB dan log | Lulus lokal. Tes menolak aksi asing, ref cabang, sumber workflow lain, pemicu selain manual dan ulang job tulis sebelum koneksi. Host dan ref asing, CA kosong dan opsi TLS yang melemahkan ditolak. Subprocess tiruan membuktikan penggunaan CA dan `verify-full` serta galat dan keluaran berisi penanda sensitif sintetis hanya menerbitkan status tetap. Workflow diperiksa dari kode. |
| 3 · Transaksi isi | Lulus. `cek` dua kali tetap kosong. Commit lokal mengisi tepat dua pemohon dan dua permohonan, `cek` membaca dua menunggu dan empat penanda cocok, pengulangan isi melaporkan sudah lengkap. Outlet nonaktif, periode tertutup, identitas bentrok, akun tertaut, rujukan asing, pemicu nonaktif dan tanggal di luar jendela ditolak. Kegagalan setelah penambahan pemohon dan perubahan terlarang memicu rollback. Transaksi lain yang sedang mengubah lokasi membuat isi berhenti pada kunci. Uji dua sesi menahan persiapan tepat sebelum kunci, lalu sesi lain menonaktifkan outlet dan commit. Versi lama masih menghasilkan `terisi`. Versi perbaikan membaca keadaan terbaru dan menghasilkan `lokasi_tidak_tersedia` dengan nol pengajuan. |
| 4 · Dampak dan dua putusan | Lulus lokal. Beranda serta Temuan gaji naik dua lalu kembali, alasan kosong ditolak, satu izin disetujui dan satu ditolak dengan alasan, dan dua jejak putusan dibaca kembali. Sidik data HRD dan Wallet pembanding sama di luar dua jejak tersebut, termasuk lonceng. Rekap dari fungsi domain sama sebelum dan sesudah isi serta putusan, termasuk pembanding dengan hari hadir sah, calon Tidak tampil dan pembayaran beku. Bulan tetangga tetap sama. Contoh sendiri tidak masuk rekap, pembayaran atau daftar Tidak tampil. Uji P54 memeriksa tenggat Desember dan berhasil menutup periode pembanding Oktober dengan data terkini, sebelum isi dan sesudah dua putusan, dalam rollback. Tanda basi ditolak. |
| 5 · Pembersihan | Lulus. Fixture tanpa keputusan dihapus lokal dan penghapusan ulang melaporkan sudah kosong. Set dengan dua putusan, akun tertaut atau rujukan asing tertahan. Setelah pengisian, `cek` menampilkan `aman=false` dan empat baris tertahan ketika set memperoleh rujukan di `hrd.karyawan_rahasia`, `hrd.gaji_tarif_karyawan`, atau salah satu dari dua FK terpisah pada tabel sintetis yang sama. Satu FK sintetis memakai cascade. Operasi tulis menolak rujukan itu juga. Setelah dua putusan sah, `cek` masih menampilkan empat penanda cocok dan nol baris tertahan. `hapus` tetap menolak set yang sudah diputus. |

## Perintah dan hasil

- `SSN_JALUR=1 python3 -B scripts/data-contoh/test_p87.py` lulus 9 tes. Skenario batas menggunakan jam fixture pada query lokal, sementara RPC aplikasi dan pemeriksaan periode berasal dari migrasi repo.
- `python3 -B scripts/data-contoh/test_lokal.py P83.test_penjaga P83.test_storage_menolak_ref_dan_cabang_sebelum_koneksi` lulus 2 tes pagar P83 tanpa menjalankan operasinya.
- pgTAP P37 Pengajuan, P54 Periode Gaji dan P54 Retensi Foto lulus 79 pemeriksaan (48, 28, 3).
- `pnpm typecheck`, `pnpm lint`, `pnpm test` dan `SSN_JALUR=1 pnpm jalur build` lulus. Lint melaporkan tiga peringatan pada berkas referensi yang sudah ada.
- `pnpm test:e2e:cepat tests/p37-pengajuan.spec.ts --grep 'HRD wajib isi catatan penolakan'` lulus 1 tes pada 360 px. Alur yang sama lulus 1 tes pada Chromium 1280 px melalui `pnpm jalur test --project=chromium-1280`. Regresi browser menggunakan respons tiruan. Bukti RPC P87 sungguhan ada pada integrasi SQL lokal. Brief hanya menyentuh alat uji, sehingga perubahan layar dan tangkapan baru tidak diperlukan.
- `SSN_JALUR=1 pnpm jalur test-db` menjalankan 3.312 pemeriksaan di 87 berkas dan gagal di dua suite di luar P87. P15f berhenti karena database jalur yang sudah dipakai berisi karyawan dan P49 berhenti pada akses Crew ke jadwal. Suite P37/P54 terpilih lulus ketika dijalankan sendiri.

CI #49143237872 untuk commit sebelum perbaikan ini hijau dengan 3.345 tes database, termasuk P15f dan P49, berdasarkan hasil yang dilaporkan PM.

## Belum terverifikasi

CI GitHub untuk commit ini, gabungan aktual dengan P86, CA dan koneksi Staging, serta uji Owner di Staging masih perlu bukti. Pemeriksaan ini memakai data sintetis lokal. Workflow manual belum dijalankan dan pengisian Staging masih menunggu pemeriksaan Orchestrator serta izin satu kali sesuai brief.
