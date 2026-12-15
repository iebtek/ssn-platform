# QA P98 · Tanggal ambil PO

## Tahap 1

| Kriteria | Hasil dan bukti |
| --- | --- |
| Selasa, 22 Des 2026 dengan rute reguler | Lulus. Form menerima tanggal dengan `hari: [2]`. SQL menemukan satu outlet dan validasi menerima tanggal. |
| Jadwal Khusus **Tidak jalan**, **Diganti**, **Tambah rute** | Lulus. Dua jenis pertama memunculkan pesan “Pilih tanggal hari rute Logistik.” di form dan SQL. Rute tambahan dengan outlet diterima. |
| Respons opsi hari kosong | Lulus. Form menolak bila `hari: []` tanpa pengecualian dan menerima bila **Tambah rute**. PostgreSQL membuktikan bentuk respons saat tak ada baris reguler, serta keputusan SQL dengan dan tanpa rute tambahan. |
| Pemetaan Asia/Jakarta | Lulus. Browser memakai Asia/Jakarta dan memilih tanggal persis 22 Des 2026. SQL memetakan tanggal tersebut ke Selasa serta menguji pergantian hari di WIB dari sesi dengan zona lain. |
| Diagnosis dan usulan | [DEV-P98](DEV-P98.md) mencatat skenario, sumber, dan hal yang masih perlu diperiksa Owner. |

### Tes lokal

- [pgTAP P98](../../../supabase/tests/p98_tanggal_ambil.test.sql) **14/14 lulus**. Dijalankan melalui `docker exec -i supabase_db_ssn-ck-jalur-2 psql -Xq -v ON_ERROR_STOP=1 -U postgres < supabase/tests/p98_tanggal_ambil.test.sql`. Setelah tanggal kejadian lewat, tes mempertahankan pemeriksaan rute 22 Des dan memakai Selasa terdekat yang belum lewat untuk pemeriksaan simpan.
- [Regresi PO P38](../../../supabase/tests/p38_pengambilan_faktur.test.sql) **41/41 lulus** di jalur database yang sama, termasuk validasi melalui RPC simpan PO.
- [Playwright P98](../../../tests/p98-tanggal-ambil.spec.ts) **18/18 lulus**, masing-masing enam di Chrome 360, Chrome 1280 dan WebKit 360. Chrome HP dijalankan dengan `SSN_JALUR=2 pnpm test:e2e:cepat tests/p98-tanggal-ambil.spec.ts --timeout=20000`. Percobaan awal WebKit melewati batas 20 detik saat menyiapkan sesi lokal. Pengulangan Chrome laptop dan WebKit dengan batas waktu bawaan lulus 12/12. Playwright memakai form PO dan contoh respons jadwal. Penyimpanan PO diuji melalui regresi SQL.
- `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `SSN_JALUR=2 pnpm jalur build` lulus. Tes unit mencatat 12 lulus di web dan basis data, serta 435 lulus dan 2 dilewati di Vitest domain. Proses cakupan domain terpisah mencatat 388 lulus dan 2 dilewati. Lint melaporkan tiga peringatan di berkas referensi yang sudah ada.

### Belum terbukti atau di luar Tahap 1

- Jadwal Khusus, respons form saat kejadian Owner dan penyebab persis di Staging. Seluruh pengujian dilakukan lokal. iPhone fisik dan login Google sungguhan belum diuji.
- Opsi Otomatis/Manual, Tertunda, Terlewat, Jadwalkan ulang, dan bukti pagination daftar ambil menunggu Tahap 2. Tahap 1 menguji layar yang ada, jadi bukti berupa hasil tes tanpa tangkapan layar perubahan.
- Hasil CI cabang diperiksa PM setelah push.
