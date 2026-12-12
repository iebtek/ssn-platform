# QA P68 · Panel web Runner CI

| Kriteria | Hasil dan bukti |
| --- | --- |
| Lajur GitHub dan ringkasan | Lulus. Delapan tes Python dengan fixture mencakup lajur pertama yang kosong, penggunaan maksimal 20 lajur, jendela 24 jam, total menit, urutan tugas, status agent, Basi, banner, penyamaran, loopback, serta galat login dan batas API. Di browser contoh ada 20 slot dengan 19 baris “Tidak ada job”. |
| Urutan, filter, dan lipatan tugas | Lulus. Chrome 360 dan 1280 px membuka empat tab. To Do bisa diperluas, lima Done bisa ditampilkan, dan filter Done menyembunyikan pagination. Kolom Kode beku dan Status berada di kolom kedua pada 360 px. Tab Per jenis job mempertahankan Rata-rata durasi di kolom kedua. |
| Tampilan sesuai mockup | Lulus. Kedua PNG QA identik byte demi byte dengan tangkapan mockup menurut `cmp`. [360 px](qa-screenshot/p68/runner-ci-360.png) · [1280 px](qa-screenshot/p68/runner-ci-1280.png) |
| Jam, pembaruan, dan galat | Lulus. Jam WIB tampil saat teks relatif diketuk di 360 px. Empat tab memakai satu permintaan JSON. Playwright memastikan permintaan berhenti ketika tab tersembunyi dan kembali saat terlihat. Tes fixture memastikan cache mempertahankan jam keberhasilan saat API gagal dan pulih saat GitHub kembali. |
| Peluncur dan papan terminal | Lulus. Mulai dua kali mempertahankan PID yang sama, status mencetak alamat lokal, dan berhenti menghapus catatan server. Papan terminal membaca alamat ketika server hidup. |
| Mode normal | Lulus. Chrome 360 dan 1280 px menerima snapshot GitHub nyata berisi 132 job dan 50 baris tugas, dengan tiga kartu agent serta tanpa label Data contoh. Halaman tidak melebar keluar viewport. |
| Regresi alat PM dan repo | Lulus. 46 tes dari `tes_p66`, `tes_p61`, dan `tes_pantau_agent`. `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `pnpm build` selesai dengan kode 0. Lint mencatat dua peringatan lama di `hrd-review.js`. Turbo memakai cache untuk hasil test/build yang tersedia. |

Tes panel dapat diulang dengan perintah berikut.

```sh
python3 -B -m unittest discover -s docs/brief/referensi-papan-tugas -p 'tes_web_runner_ci.py'
```

Belum diuji di iPhone fisik. Kondisi login dan batas API diuji lewat respons fiktif. QA browser memakai Playwright langsung terhadap server loopback P68. `test:e2e:cepat` untuk aplikasi SSN tidak dijalankan karena panel ini tidak menggunakan layar aplikasi atau Supabase. Server uji sudah dihentikan.
