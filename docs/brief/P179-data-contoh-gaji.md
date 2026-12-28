# P179 · Data contoh gaji di Staging (cabang `codex/p179`)

## Keputusan Owner (28 Des 2026)

Pakai skrip data contoh lewat workflow Staging dengan aksi `cek`, `isi`, `hapus`. Satu karyawan fiktif, Desember 2026 tetap terbuka. `isi` hanya dijalankan sesudah Owner menyetujui hasil `cek`. Agent TIDAK memanggil Staging dan tidak menjalankan workflow; Orchestrator yang menjalankan.

### Keputusan lanjutan Owner (28 Des 2026, opsi 1 B)

Hasil `cek` Staging menunjukkan `roster_tidak_tersedia` karena Outlet 01 belum memiliki jadwal pada 1 Desember 2026. Keputusan ini menggantikan syarat roster awal dan pola salin roster di bawah:

- Skrip P179 membuat jadwal sendiri yang hanya berisi karyawan contoh (`P179-01`), hanya pada hari berabsen (1–5 dan 7 Desember 2026), ditandai `[P179] Jadwal contoh`, lalu ditutup dengan versi kosong pada 8 Desember 2026 agar pola tidak berulang.
- Skrip tidak mengubah atau menyalin jadwal/versi yang sudah ada.
- `cek` tetap rollback total dan `isi` batal bila ada karyawan lain terdampak pada rekap, denda, Berkah, alpa, atau jadwal efektif.
- `hapus` melaporkan bagian jadwal yang tidak bisa dihapus lewat `jadwal_bisa_dihapus` dan `jadwal_tertahan`.

## Tujuan dan batas

- Mengisi contoh sesedikit mungkin agar Owner dapat melihat Rekap gaji bernilai, Rincian Draf, Tunjangan/Penyesuaian, pembayaran TF1/TF2, dan payslip.
- Hanya data fiktif. Tidak memakai akun, nama, rekening, nomor HP, email, atau foto orang asli.
- Gunakan Desember 2026 karena bulan berjalan boleh dibaca dan periode harus tetap terbuka. Jangan menjalankan Tutup periode.
- Tidak memakai ulang P83, P87, atau P90. Tidak memanggil Staging pada tugas penyusunan ini.

## Yang wajib ada agar angka muncul

| Kebutuhan | Rencana minimum | Bukti di `origin/main` |
|---|---|---|
| Orang dan periode | `P179-01`, label `CONTOH P179 01`, Outlet 01, `tampil_di_web=true`, `wajib_absen=true`, skema normal, tanggal tercatat 1 Desember 2026. Periode `2026-12-01` harus terbuka. | `supabase/migrations/20261218005400_hrd_periode_gaji.sql:69-86,160-216` |
| Absen dan jam kerja | Enam hari masuk sah pada 1–5 dan 7 Desember, masing-masing pasangan masuk/pulang. Masuk dibuat 10 menit setelah jam efektif, pulang pada jam kerja. Foto polos bertanda CONTOH hanya bila jalur skrip membutuhkannya. | `supabase/migrations/20261218005400_hrd_periode_gaji.sql:166-208`, `supabase/migrations/20261211010000_hrd_absensi.sql:1-12,44-69` |
| Tarif | Pastikan tarif umum yang berlaku pada Desember sudah lengkap. Jika kosong, `cek` menghitung dampaknya ke karyawan lain dan berhenti. Pengisian tarif umum baru boleh setelah Owner menyetujui dampak, karena tarif umum berlaku untuk semua orang yang masuk cakupan. | `packages/domain/src/hrd/rumus-gaji.ts:92-155`, `supabase/migrations/20261211005200_hrd_tarif_gaji.sql:66-80,144-172` |
| Denda | Baca aturan denda yang sudah ada, jangan mengganti aturan operasional. Enam keterlambatan melewati ambang membuat komponen denda terlihat. | `supabase/migrations/20261213005000_hrd_pengaturan_jadwal.sql:20-23,66-70`, `packages/domain/src/hrd/rumus-gaji.ts:120-130` |
| Penyesuaian | Satu Bonus kecil sintetis untuk `P179-01`, dengan catatan `CONTOH P179`. Bonus wajib punya catatan. | `supabase/migrations/20261219005500_hrd_penyesuaian_gaji.sql:37-112`, `docs/brief/P55-tunjangan-penyesuaian.md:7-18` |
| Pembayaran | Bayar TF1 lalu TF2 hanya lewat Wallet tiruan Staging. Gunakan tujuan transfer sintetis milik karyawan contoh, tanpa nilai rekening pribadi. Bukti bayar berupa berkas polos bertanda CONTOH. | `supabase/migrations/20261220005701_hrd_bukti_transfer_karyawan.sql:91-128`, `docs/brief/P57-transfer-karyawan.md:12-23` |
| Payslip | TF2 yang berstatus `dibayar` menerbitkan slip. Tidak perlu menutup periode. Uji payslip setelah pembayaran TF2. | `supabase/migrations/20261220005800_hrd_terbit_payslip.sql:17-45`, `docs/brief/P58-payslip-dan-kirim-wa.md:7-16` |

Tarif, jam kerja, denda, dan penyesuaian masuk ke sumber P54. Rumus menghitung gaji bruto dari jam hadir dan tarif, mengurangi denda, lalu menambah komponen tunjangan serta Bonus pada TF2 `packages/domain/src/hrd/rumus-gaji.ts:102-164`.

## Urutan uji Owner

1. `cek` memastikan periode Desember terbuka, `P179-01` belum ada, Outlet 01 aktif, tarif dan denda tersedia, serta tidak ada karyawan lain yang terdampak.
2. `isi` menambah karyawan, jadwal anggota bila memang belum ada, absen contoh, dan data penanda dalam satu transaksi. Gagal di tengah harus membatalkan semuanya.
3. Buka P54 dan pastikan TF1, TF2, Total, Kehadiran, dan denda bernilai. Buka Rincian gaji saat masih Draf.
4. HRD menyimpan Bonus di P55, lalu muat ulang P54 dan pastikan perubahan masuk ke TF2.
5. Finance atau Owner membayar TF1, lalu cek statusnya. Bayar TF2 terakhir agar P58 menerbitkan payslip.
6. Buka Rincian gaji dan Payslip. WhatsApp tidak diuji karena nomor HP bukan bagian dari data contoh ini.

## Cara pengisian (dipilih Owner)

- **Izin:** Owner memberi izin satu kali untuk `isi`. Orchestrator menjalankan workflow dari `main`. Runner hanya memakai koneksi DB Staging yang sudah tersimpan di GitHub Actions. Akses Storage hanya diperlukan untuk foto absen atau bukti polos, dan hanya dari workflow `main` dengan kunci sementara di memori.
- **Pola wajib:** tiru pagar P83, yaitu `workflow_dispatch`, `main`, ref Staging, TLS, keluaran agregat, transaksi serializable, penanda P179, dan `cek` sebelum tulis. P83 membatasi Storage ke GitHub Actions dari `main` `scripts/data-contoh/data_contoh.py:75-81`. P87 dan P90 memakai DB saja tanpa Management API atau Storage `docs/brief/P87-pengajuan-contoh-staging.md:18-22`, `docs/brief/P90-data-contoh-alur4-staging.md:22-26`.
- **Bisa dibersihkan:** `hapus` hanya menghapus baris yang ber-ID atau berpenanda P179 dan belum terkunci. Sebelum TF2, data contoh dapat dibersihkan dalam satu transaksi. Setelah ada pembayaran atau slip, baris yang terkait dipertahankan dan dilaporkan.
- **Risiko:** skrip punya kuasa lebih besar dari layar. Karena itu skrip harus berhenti bila tarif umum memengaruhi karyawan lain, periode sudah tertutup, Storage tidak tersedia, atau hasil sesudah tulis berbeda.

## Pagar pembersihan dan dampak

- `cek` wajib membandingkan jumlah karyawan yang masuk rekap sebelum dan sesudah rencana. Jika ada karyawan lama terdampak, berhenti dan minta keputusan Owner.
- Jangan mengubah tarif, jam kerja, atau denda yang sudah ada. Jika tarif kosong, perubahan global harus disebut sebagai dampak dan memerlukan persetujuan terpisah.
- Jangan menutup Desember 2026. P54 menolak tulis sumber setelah periode ditutup `supabase/migrations/20261218005400_hrd_periode_gaji.sql:79-86`.
- Setelah TF2 dibayar, P58 menyimpan slip beku dalam `hrd.p54_slip_resmi`. Data itu dan jejak pembayaran tidak menjadi sasaran `hapus` `supabase/migrations/20261220005800_hrd_terbit_payslip.sql:10-35`.

## Wilayah berkas

`scripts/data-contoh/p179*`, satu workflow manual `.github/workflows/p179-*.yml` (hanya `workflow_dispatch` dari `main`), tes lokal Python/pgTAP di jalur agent, `docs/modul/hrd/{DEV,QA}-P179.md`. Di luar: `apps/`, `supabase/migrations/`, data P83/P87/P90.

## Bacaan

`scripts/data-contoh/` (P83, P87, P90 dan tesnya), workflow data contoh yang ada, berkas yang dirujuk tabel di atas.

## Skenario lulus/gagal

Uji lokal: `cek` tidak menulis; `isi` dua kali tidak menggandakan; gagal di tengah membatalkan semuanya; berhenti bila tarif kosong akan memengaruhi karyawan lain, periode tertutup, atau ref bukan Staging; `hapus` hanya baris bertanda P179 yang belum terkunci. Keluaran hanya agregat tanpa data pribadi.

## Cara uji Owner

Orchestrator menjalankan `cek` dan menunjukkan hasilnya. Sesudah disetujui dan `isi`, Owner mengikuti urutan uji di atas.
