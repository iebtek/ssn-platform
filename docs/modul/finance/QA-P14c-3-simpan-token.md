# QA P14c-3 — Simpan token saat sesi TES

Tindak lanjut PM menemukan tidak ada rahasia yatim di Staging. Kegagalan Simpan berasal dari `safeupdate` dan dibahas di [DEV P14c-3](DEV-P14c-3.md#perbaikan-safeupdate-pada-koneksi-api). Bukti di bawah mencatat skenario benturan nama yang terpisah.

Skenario yang berhasil direproduksi adalah rahasia bernama `ssn-fin-wallet` sudah ada, sementara `fin.pengaturan_wallet.token_id` kosong. RPC lama selalu membuat rahasia baru pada kondisi ini. PostgreSQL menolaknya dengan SQLSTATE `23505` pada indeks unik nama. Migrasi `20261207002100` memakai kembali ID rahasia yang sudah ada, mengganti isinya lewat Vault, lalu menyimpan referensinya. Penguncian baris pengaturan dan pemeriksaan peran Owner tetap berlaku.

| Jalur galat | Hasil pemeriksaan |
| --- | --- |
| `SELECT INTO STRICT` | Baris pengaturan yang hilang menghasilkan `P0002`. Migrasi awal membuat satu baris, dan kunci primer serta CHECK mencegah baris kedua. Tampilan form menunjukkan pembacaan pengaturan sebelumnya sempat berhasil. |
| Hak akses | `fin.periksa_owner` menolak sesi selain Owner dengan `42501`. Pembacaan awal punya pemeriksaan yang sama. Perubahan sesi setelah pemuatan masih mungkin. RPC simpan memakai hak pemilik fungsi. Diagnosis memeriksa USAGE skema Vault dan EXECUTE `create_secret`. |
| Trigger | `wallet_token_berganti` hanya mengatur generasi dan jadwal sinkronisasi. `picukan_wallet` memanggil fungsi yang menangani galat pemicu jaringan. Trigger sesi TES berjalan pada tabel pembayaran. Tes lokal membuktikan sesi TES aktif tetap bisa menyimpan token dan jatah pembayaran tetap kosong. |
| Layar | `rpcPembayaran` membungkus argumen sebagai `{ data }`, sesuai kontrak RPC. Layar hanya meneruskan tiga pesan aturan dan memakai pesan generik untuk kegagalan lain. Pesan layar saja belum membuktikan penyebab di Staging. |

Setelah perubahan digabung, PM dapat memilih **Actions → Wallet ssn-staging → Run workflow → main → diagnosa**. Aksi memakai transaksi database baca-saja dan mencetak jumlah serta penanda boolean. Logs API hanya diminta mengembalikan SQLSTATE galat terbaru yang cocok dalam 24 jam. Pesan dibuat dari kode, tanpa mengambil teks galat, pernyataan SQL, atau isi Vault. Jika akses Logs API ditolak atau kejadian tidak terekam di rentang itu, ringkasan DB tetap tersedia. [Supabase Logs API](https://supabase.com/docs/reference/api/v1-get-project-logs) · [Filter galat RPC Supabase](https://supabase.com/kb/troubleshooting/discovering-and-interpreting-api-errors-in-the-logs-7xREI9)

Jika `token_id_terisi=false` dan `nama_secret_ada=true`, kondisi benturan cocok dengan reproduksi lokal. SQLSTATE `23505` membantu menguatkan diagnosis. Keadaan Staging dan hasil pemanggilan ulang belum diperiksa.

Baseline gagal dengan `23505` di jalur 3. Setelah migrasi, 1.706 tes SQL lulus. Kueri diagnosis dijalankan langsung pada PostgreSQL lokal dan menerima lima kolom ringkasan. Sebelas tes Python lulus, termasuk Logs API tiruan, penolakan proyek lain, dan pengecekan data sensitif tidak dicetak. Typecheck, lint, unit, dan build lulus. Muat data contoh CK setelah reset berhenti pada seed lama, sesudah migrasi selesai. Tes SQL memakai data ujinya sendiri.
