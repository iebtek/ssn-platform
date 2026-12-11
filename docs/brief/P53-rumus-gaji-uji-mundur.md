# P53 · Rumus gaji dan uji mundur (cabang `codex/p53`)

**Tujuan:** angka gaji Outlet dan CK dapat diverifikasi sampai per komponen sebelum perusahaan pindah sekali jalan dari Sheet ke aplikasi.

Baca: `docs/brief/P46-P60-aturan-bersama.md`, antrean paket 8, `docs/modul/hrd/peta-migrasi.md` M5/K7/K10/K20/T2, `docs/modul/hrd/rumus-sheet/rumus-master-hr.txt` (`Parameter`, `Absensi_Bersih`, `Rekap_Gaji`, `Payslip`, `Input_Bulanan`, `Transparansi`), `SN-Sistem/src/payroll/Central Kitchen.js` (`ckRumus*`), `SN-Sistem/src/hr/Resign.js` dan `docs/modul/{rekap-gaji,uji-rumus-gaji}/PRD.md` di repo lama. `HO.js` / `hoFormula_` milik gaji HO yang di luar cakupan.

## Butir (satu commit per butir)

1. **Domain Outlet + tes.** Fungsi murni di `packages/domain`. Masukan eksplisit: bulan, parameter yang berlaku, skema karyawan, hasil absensi sah, banding/izin yang berlaku dan penyesuaian. Pakai fungsi jam P47 dan parameter P50/P52. Cocokkan per langkah ke Sheet: hari hadir/jam dibayar, dasar dan pembulatan gaji, denda telat dan atribut termasuk ambang penggandaan, lembur per hari, transport/makan, jabatan/loyalitas/setor tunai, Reward Checkpoint, bonus/potongan, probation/resign/dikeluarkan, TF 1, TF 2, total. Cegah penghitungan banding hadir ganda. Uji kosong vs 0, ambang denda, hari tanpa absen, kondisi resign dan TF 2 minus.
2. **Domain CK + tes.** Ikuti `ckRumusRekap_`, `ckRumusReguler_`, `ckRumusMenitLembur_`, `ckRumusTunjLembur_`, serta rumus loyalitas dan setor tetap. Uji perubahan jam CK efektif menurut tanggal termasuk di tengah periode historis, batas jam maksimal, menit telat yang menggeser awal lembur, banding, pembulatan rupiah, tarif khusus dan label tunjangan. Jam lembur CK dipisah dari jam reguler. Tanpa uang makan dan denda atribut (76, 78, 89). Uji dengan contoh fiktif dan angka harapan dari Sheet secara terpisah dari fungsi yang diuji.
3. **Kontrak hitung server dan penyimpanan uji.** Ekspor rincian input/output komponen untuk P54/P55. Jalankan perhitungan otoritatif dengan fungsi domain yang sama di server. Batasi impor/baca hasil uji untuk pelaksana berwenang. Jika memakai penyimpanan atau RPC Staging, pasang RLS/otorisasi dan pisahkan batch uji dari rekap, pembayaran dan pemberitahuan. Masukan arsip untuk atribut dan penyesuaian diterima lewat alat uji sebelum P48/P55 tersedia.
4. **Alat uji mundur K20.** Sediakan skrip dan panduan yang memasukkan 1–2 periode arsip ke lingkungan uji, hitung ulang lalu bandingkan per karyawan, komponen, TF 1, TF 2, total dan agregat periode terhadap angka Sheet. Laporkan selisih termasuk baris hilang/lebih dan gagalkan uji bila ada selisih. Uji ulang batch tanpa duplikasi. Uji alur Staging dengan data fiktif, termasuk satu contoh yang sengaja berbeda. PM/Owner menjalankan data asli dari `data-sumber/` yang gitignored hanya pada lingkungan lokal setara Staging. Berkas asli, log berisi data asli dan hasil per orang tetap lokal. Jangan buka `data-sumber/` saat mengerjakan brief atau kirim isinya ke layanan luar.
5. **Serah terima.** Dokumentasikan pemetaan kolom, parameter dan aturan yang berbeda antara arsip dan UI baru. K20 menggantikan masa banding live K10. Sesuai r12-229, pembandingan dicatat sebagai bahan QA di luar layar aplikasi. Tanpa layar baru.

## Bergantung

- P47 untuk fungsi jam/banding, P50 untuk parameter jam/denda telat, P52 untuk tarif dan pengecualian. P48/P55 menyediakan data aplikasi bagi P54 nantinya. P53 menguji kontrak ini dengan masukan arsip fiktif terlebih dahulu.
- P60 memakai hasil uji mundur sebagai syarat siap pindah. Uji data asli dijalankan oleh PM/Owner dan hasil nol selisih diverifikasi sebelum pindah.

## Wilayah berkas

- `packages/domain/src/hrd/`, tes, skrip uji mundur di `scripts/`, dan DEV/QA P53. Bila diperlukan untuk alat uji, migrasi P53 `20261211005300`–`20261211005399` serta tipe DB.

## Selesai bila

- Tes Outlet/CK dan semua batas di atas lulus. Impor fiktif 1–2 periode di Staging menghasilkan Rp0 selisih tiap komponen dan total. Kasus beda gagal dengan petunjuk komponen yang berbeda. Uji arsip asli dicatat sebagai verifikasi PM/Owner yang masih menunggu sampai benar-benar dilakukan.

## Cara uji Owner

- Minta PM menjalankan contoh fiktif dan lihat ringkasan Rp0. Untuk persetujuan pindah, jalankan bersama PM perintah lokal di QA P53 dengan arsip yang dipilih dan periksa selisih per komponen serta total periode.
