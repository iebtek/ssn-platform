# QA pengaturan Auth Staging

| Kriteria | Hasil dan bukti |
| --- | --- |
| Instalasi terkunci dan pemeriksaan repo | Lolos lokal dengan pnpm 12.23.0. Instalasi, typecheck, lint, test dan build selesai dengan kode 0. CI mengulang semuanya pada push. |
| Konfigurasi Staging | CLI repo menerima konfigurasi dengan `config validate --workdir scripts/auth-staging`, tanpa galat atau peringatan. Google aktif pada konfigurasi Staging. Tes dengan kredensial contoh memeriksa kedua kolom dikirim dan nilainya tidak muncul pada keluaran standar maupun galat. |
| Pengaman ref dan selisih | Delapan tes pada `python3 -m unittest discover -s scripts/auth-staging` lolos. Variable ref kosong atau belum diisi memberi peringatan dan selesai dengan kode 0. Ref terisi yang berbeda ditolak sebelum koneksi. Sembilan selisih bawaan dari run 45772670832 menghasilkan sembilan notice. Kelas tak dikenal pada Site URL dan ref yang salah pada hasil CLI masing-masing ditolak. |
| Baca ulang | Data contoh menguji tiap kolom salah, kolom hilang, urutan alamat berbeda, penulisan satu kolom, serta respons sesudah pemasangan yang masih berbeda. |
| Token belum ada | Jalur pemasangan yang sama diuji dengan token kosong. Peringatan muncul, skrip selesai dengan kode 0 dan tes memastikan tidak ada panggilan jaringan. CI menjalankan tes ini dengan data contoh pada push cabang. |
| Lingkup perubahan | Workflow, skrip pendukung beserta konfigurasi CLI terpisah, serta kedua dokumen platform. Konfigurasi lokal aplikasi tetap memakai berkas sebelumnya. |

Bukti berjalan untuk tiap commit tersedia di [CI cabang](https://github.com/iebtek/ssn-platform/actions/workflows/ci.yml?query=branch%3Acodex%2Fp1c). Workflow [pemasangan Staging](https://github.com/iebtek/ssn-platform/actions/workflows/staging.yml?query=branch%3Amain) hanya dipicu oleh push ke `main`.

## Menunggu pembuktian di Staging

Run 45772670832 berhasil membaca selisih dengan token asli. Pemasangan dan baca ulang setelah revisi ini masih menunggu run di `main`. Undangan pertama, login Google, serta pengalihan lewat Worker dan HP asli belum diuji. Brief ini tidak mengubah layar.
