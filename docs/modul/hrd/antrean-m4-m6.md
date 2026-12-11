# Antrean paket HRD M4–M6

> Disusun orchestrator-hrd, 11 Des 2026. Owner memilih **1 A**: 15 paket, urut seperti di bawah.
> Ini **antrean kerja, bukan brief dan bukan izin mulai**. Setiap paket baru dibuat brief dan dijalankan setelah Owner memberi aba-aba (lihat memori "HRD M4+ tunggu Owner").

**Tujuan:** Owner tahu seberapa banyak pekerjaan di balik mockup M4–M6 yang sudah final, dan urutan yang aman, supaya antrean agent bisa direncanakan.

## Acuan
- Mockup final v15: [mockup-hrd-v4-m4.html](referensi-mockup/mockup-hrd-v4-m4.html) (86 layar; id layar disebut per paket).
- Keputusan review: [keputusan-review-m4.md](referensi-review-m4/keputusan-review-m4.md) (1–118).
- Peta migrasi: [peta-migrasi.md](peta-migrasi.md), terutama K20 (M0, M1, M2, M4, M5 live bersamaan; uji mundur 1–2 periode lama, selisih harus 0).
- Rumus dari Sheet: [rumus-master-hr.txt](rumus-master-hr.txt).

## Di luar antrean ini
- **P44 Wallet** (sedang dikerjakan): layar `wallet-*`, `bayar`, `laporan`, `laporan-menu`, `komp`, `komp-transfer`. Paket 12 memakai pengaturan Wallet dari P44.
- **Gaji Head Office dan monitoring KPI (M7)**: ditunda (lihat `docs/backlog.md`).

## Paket

| # | Modul | Paket | Layar mockup | Butuh dulu |
|---|---|---|---|---|
| 1 | M4 | Absen masuk/pulang dan absenkan teman: kamera, foto, lokasi di latar, offline, izin kamera, isian pulang cepat/luar radius | `absen`, `absen-pulang`, `absen-offline`, `absen-kamera`, `absen-foto`, `absen1`, `absen2`, `absen-izin`, `pulang1`, `pulang2`, `teman1`, `teman2` | M0–M2 di Staging |
| 2 | M4 | Riwayat absen karyawan dan Banding (tersambung Pengajuan M2); aturan jam (telat, toleransi, pulang cepat) ditulis sebagai fungsi domain + tes | `riwayat` | 1, jam kerja dari 5 |
| 3 | M4 | Dashboard HRD, Periksa foto (atribut), Rekap absen per orang, Perlu dicek, Sah/Tolak | `dashhrd`, `foto`, `foto-besar`, `foto-tolak`, `rekapabsen`, `rekapabsen-cek`, `rekapabsen-tolak`, `rekapabsen-rinci` | 1, 2 |
| 4 | M4 | Jadwal outlet dan CK: tabel Masuk/Libur, tambah orang, pola contoh, riwayat versi, Analisa kebutuhan tim, jadwal Team Outlet | `jadwal`, `jadwal-ck`, `jadwal-to`, `jadwal-tambah`, `jadwal-tambah-cek`, `jadwal-pola`, `jadwal-versi` | 5 (data pengaturan) |
| 5 | M4 | Pengaturan jadwal: jam kerja dan lembur, denda telat, kebutuhan orang, impor omzet Majoo, butuh per hari, tanggal merah | `jadwal-atur`, `jadwal-atur-jam`, `jadwal-atur-jam-ck`, `jadwal-atur-denda`, `jadwal-atur-orang`, `jadwal-atur-omzet`, `jadwal-atur-butuh`, `jadwal-atur-merah`, `jadwal-atur-ubah`, `jadwal-atur-ubah-orang` | — (bisa paralel dengan 1) |
| 6 | M4 | Freelance: daftar baru, absen masuk/pulang, periksa HRD, siap dibayar | `freelance`, `fl1`, `fl1b`, `fl2` | 1 |
| 7 | M5 | Pengaturan gaji: tarif umum Outlet/CK dan per karyawan (label tunjangan khusus) | `gaji-atur`, `gaji-atur-orang` | — |
| 8 | M5 | **Rumus gaji + uji mundur**: rumus Outlet dan CK dari Sheet jadi fungsi domain + tes; 1–2 periode lama dihitung ulang di Staging, selisih harus 0 | (tanpa layar) | 2, 5, 7 |
| 9 | M5 | Periode gaji (stepper), Rekap gaji, Rincian gaji per karyawan (format payslip, pita Draf), Tutup periode | `periode`, `rekap`, `rekap-saring`, `rinci`, `tutup` | 3, 8 |
| 10 | M5 | Tunjangan dan penyesuaian, alat Bagi per outlet (Reward Checkpoint, Selisih stok) | `input`, `input-bagi` | 9 |
| 11 | M5 | Seblak Berkah: status voucher, pengaturan per outlet per bulan, riwayat, Batalkan alpa | `berkah`, `berkah-atur`, `berkah-atur-depan`, `berkah-riwayat`, `berkah-riwayat-outlet`, `berkah-batal-alpa` | 1, M2 |
| 12 | M5 | Transfer karyawan: tab TF 1, TF 2, Freelance, Seblak Berkah, Kompensasi; unggah/ganti bukti + biaya admin; Wallet; Batalkan | `transfer`, `transfer-saring`, `transfer-menu`, `transfer-tf1`, `transfer-fl`, `transfer-berkah`, `transfer-komp`, `transfer-kolom`, `transfer-unggah`, `transfer-ganti`, `transfer-batal` | P44, 6, 9, 11 |
| 13 | M5 | Payslip terbit saat TF 2 dibayar, Payslip saya (karyawan), Unduh PDF, Kirim ke WA tanpa PDF | `payslip`, `payslip-ck`, `payslip-saya`, `payslip-saya-kosong`, `transfer-wa` | 9, 12 |
| 14 | M6 | Kelola akses: satu daftar pengguna, undang pengelola, ubah peran/workspace, riwayat perubahan | `pengguna`, `ubahperan` | — (kapan saja) |
| 15 | Akhir | **Pindah data dan go-live** (K20): data karyawan, saldo dan periode awal, M0, M1, M2, M4, M5 mulai bersamaan sekali pindah; rilis note + izin Owner | (tanpa layar) | 1–13 |

## Urutan yang disarankan
1. Gelombang 1 (bisa paralel): **1**, **5**, **7**, **14**.
2. Gelombang 2: **2**, **4**, **6**.
3. Gelombang 3: **3**, **8**, **11**.
4. Gelombang 4: **9**, lalu **10** dan **12**.
5. Gelombang 5: **13**, lalu **15**.

Paket yang sama-sama menyentuh berkas bersama (mis. 2 dan 3 di tabel absen) tidak dijalankan bersamaan di dua agent.

## Catatan
- Komponen bersama yang lahir di paket awal (stepper Periode gaji, format payslip di Rincian gaji) dipakai ulang di paket berikutnya; brief paket awal wajib memasukkannya ke design system hub.
- Setiap brief paket memuat aturan UI tetap (tabel bersama, pagination bersyarat, satu pesan, tabel HP melebar ke samping) dan rujukan kartu ringkasan.
