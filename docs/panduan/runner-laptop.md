# Menjalankan CI dan migrasi Staging dari laptop

Runner adalah layanan yang menerima pekerjaan dari GitHub dan menjalankannya di laptop. Pekerjaan CI menguji kode. Migrasi Staging memperbarui database uji.

Jalur `SSN_JALUR=ci` khusus runner GitHub Actions, dan agen memakai jalur masing-masing (1, 2, atau 3).

## Daftarkan runner sekali

1. Buka **Docker Desktop** dan tunggu sampai mesin Docker siap. Di Terminal, pastikan `docker info` berhasil dan `python3 --version` menunjukkan Python 3.9 atau lebih baru.
2. Buka repo GitHub SSN Platform. Klik **Settings → Actions → Runners → New self-hosted runner**. Pilih **macOS** dan **ARM64**.
3. Ikuti petunjuk GitHub di Terminal untuk mengunduh dan mengekstrak runner di `~/actions-runner`. Gunakan folder itu sebagai folder kerja Terminal saat menjalankan perintah GitHub. Folder ini terpisah dari repo lokal dan worktree para agen.
4. Saat menjalankan perintah konfigurasi yang muncul di GitHub, pilih label tambahan **ssn** saat ditanya dan tekan Enter untuk menerima folder kerja bawaan **_work**. Langkah konfigurasi memakai token sementara di layar GitHub. Simpan akses itu untuk Owner dan jangan tempel perintah yang memuatnya di chat atau laporan.
5. Dari `~/actions-runner`, jalankan `./svc.sh install`, lalu `./svc.sh start`. Layanan memakai akun pengguna Mac yang sedang masuk. Jika sebelumnya sudah menjalankan runner dari Terminal, hentikan proses itu dulu dengan **Control+C**.
6. Muat ulang **Settings → Actions → Runners**. Pastikan statusnya hijau **Idle** dan ada label **ssn**. **Active** berarti sedang bekerja. Kabari PM saat status sudah **Idle**.

## Cek dan nyalakan ulang

1. Pastikan laptop menyala, akun Mac masih masuk, internet tersambung, dan Docker Desktop aktif. Sambungkan pengisi daya dan atur laptop agar tetap terjaga selama pekerjaan berlangsung.
2. Di Terminal, masuk ke folder runner dengan `cd ~/actions-runner`. Cek dengan `./svc.sh status`.
3. Jika layanan perlu dimulai ulang, tunggu pekerjaan yang sedang berjalan selesai. Jalankan `./svc.sh stop`, lalu `./svc.sh start`. Muat ulang halaman **Runners** dan cek status **Idle** lagi.
4. Jika layanan terlihat hidup tetapi workflow gagal menemukan Docker atau Python, cek keduanya dari akun Mac yang memasang layanan. Runner menyimpan jalur pencarian program saat layanan dipasang. Setelah memperbaiki jalur pencarian program, pasang ulang layanan dari Terminal akun yang sama dengan `./svc.sh stop`, `./svc.sh uninstall`, `./svc.sh install`, lalu `./svc.sh start`.

## Pindahkan kembali ke runner GitHub

1. Buka **Settings → Secrets and variables → Actions → Variables** di repo.
2. Buat atau edit **repository variable** bernama `CI_RUNNER`. Isi `github` dan simpan. CI dan migrasi Staging berikutnya memakai Ubuntu di GitHub dan memakai jatah menit GitHub.
3. Untuk kembali ke laptop, isi `laptop` atau hapus variabelnya, lalu pastikan runner berstatus **Idle**.

Cadangan, rilis Prod, dan uji pulih memakai runner terpisah di GitHub. Batasi akses menjalankan workflow repo ini pada kolaborator yang dipercaya karena runner laptop menjalankan perintah dengan akses akun Mac yang memasangnya.
