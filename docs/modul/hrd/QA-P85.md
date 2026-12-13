# QA P85 · Diagnosis akses Staging P83

## Bukti lokal

| Kriteria brief | Hasil | Bukti |
| --- | --- | --- |
| Audit kontrak P83 dan perbaikan terbatas | Lulus | Jalur GET dan pemilihan kunci lama dipertahankan. Tes membedakan akses kosong, HTTP, koneksi, JSON atau bentuk respons rusak, dan kunci yang tidak tersedia. |
| Aksi manual terpisah dari tiga aksi lama | Lulus | YAML terurai. Job terpisah, syarat `main`, pilihan bawaan `cek`, dan daftar env diagnosis diperiksa. Regresi sintetis memeriksa `cek` melewati Management API, `isi` membersihkan foto barunya saat transaksi batal, dan `hapus` baru menghapus foto setelah transaksi DB. |
| Tujuan, metode, dan batas akses | Lulus | Transport tiruan menerima persis dua GET ke host resmi dengan validasi TLS. Ref berbeda, ref rusak, cabang selain `main`, pemicu selain manual, dan akses kosong dihentikan sebelum koneksi. Tes memeriksa bahwa setiap respons ditutup tanpa membaca isinya, tidak ada percobaan ulang atau pengalihan, dan tidak ada permintaan tulis, membuka nilai kunci, DB, atau Storage. |
| Log publik dan kegagalan sebagian | Lulus | Pembandingan persis atas stdout dan stderr mencakup 401, 403, 429, 5xx, redirect, galat jaringan/TLS/protokol, dan kode palsu. Penanda sintetis disisipkan dalam isi respons, header pengalihan, dan pesan galat. Kanal keluaran antar langkah tetap kosong. Satu tahap gagal menghasilkan kode keluar 1 walau tahap lain mendapat 200. |
| Tes diagnosis dapat berjalan di CI cabang | Lulus lokal, CI menunggu PM | Job CI yang sudah ada memanggil `test_lokal.py`, yang memuat suite P83 dan P85. Tes pemilihan langkah CI juga lulus. |

- `python3 -B scripts/data-contoh/test_lokal.py` dengan jalur DB dimatikan menghasilkan 20 lulus dan 1 tes integrasi DB dilewati.
- Uji ulang peninjau untuk `ambil_kunci_storage` menyuntikkan `IncompleteRead` saat membaca isi respons dan `BadStatusLine` saat membuka respons. Sebelum perbaikan, kedua kasus hanya memberi pesan galat umum. Setelah perbaikan, keduanya keluar dengan pesan tetap `Storage P83 / Management API: respons tidak valid.` Penanda sintetis, isi, header, URL, dan pesan server tidak tercetak. Operasi data contoh berhenti sebelum dijalankan.
- `python3 -B -m unittest discover -s scripts/ci` menghasilkan 17 lulus.
- `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `pnpm build` lulus. Suite pnpm mencakup tiga paket. Build memakai alamat lokal dan lingkungan tanpa kredensial.
- Parser YAML Psych memeriksa pemicu manual, pemilihan runner yang sama, dan env diagnosis. Perintah diagnosis di luar GitHub Actions keluar dengan kode 1 dan pesan tetap.

## Arti hasil diagnosis

| Hasil | Kesimpulan yang didukung |
| --- | --- |
| 200 | Endpoint menerima permintaan metadata saat itu. Isi respons dan izin membuka nilai kunci belum dinilai. |
| 401 | Endpoint menolak autentikasi. Penyebab spesifik belum diketahui. |
| 403 | Endpoint menolak permintaan. Penyebab spesifik penolakan pada tahap tersebut atau pada pengisian P83 sebelumnya belum diketahui. |
| 429 | Layanan membatasi permintaan. Pemeriksaan tidak mencoba ulang. |
| 5xx | Layanan melaporkan galat. Akses metadata masih belum terbukti. |
| 3xx | Klien berhenti pada pengalihan. Akses tujuan masih belum terbukti. |
| Galat jaringan, respons tidak valid, atau status lain | Tahap gagal. Izin belum dapat dinilai. |

Diagnosis nyata dan penyebab 403 P83 masih menunggu satu eksekusi oleh Orchestrator setelah CI dan review lolos serta perubahan digabung. Integrasi DB P83 tetap ada di CI dengan Supabase lokal. Brief ini tidak memiliki uji layar.
