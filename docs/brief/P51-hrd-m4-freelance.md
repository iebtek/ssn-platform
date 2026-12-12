# P51 · M4 Absensi dan verifikasi Freelance (cabang `codex/p51`)

**Tujuan:** Crew bisa mencatat shift freelance dengan selfie orang yang bekerja, lalu HRD memeriksa bukti dan menyiapkan nominal sah untuk Finance.

Baca: `docs/brief/P46-P60-aturan-bersama.md`, antrean paket 6, mockup M4 final, keputusan review M4, `peta-migrasi.md` M4/K12/K20, `docs/modul/hrd/rumus-sheet/rumus-master-hr.txt` (Freelance J/K/R), `SN-Sistem/src/attendance/Freelance.js`, dan `SN-Sistem/src/tools/Parameter Gabung.js`.

## Butir (satu commit per butir)
1. **Domain + tes:** normalisasi identitas ganda WhatsApp dan nomor rekening/e-wallet, alur shift, nominal sesuai Sheet: tarif Rp5.500/jam, maksimal dibayar 12 jam, dibulatkan ke Rp500 terdekat. Lewat 12 jam dan kurang dari 1 jam diberi peringatan; jam di bawah 1 tetap dihitung. Uji menit parsial, ambang pembulatan, jam pulang kosong dan batas maksimum. Minta PM mengonfirmasi contoh 07.55–16.00: durasi 8 jam 5 menit menghasilkan Rp44.500 menurut rumus, sedangkan mockup menampilkan Rp44.000.
2. **Database + RLS + RPC:** registri freelance terpisah dan shift menurut Outlet tempat bekerja, dengan pelaku Crew, jam, lokasi/penanda dan bukti selfie P46. Cegah duplikat pendaftaran/shift/race dan simpan identitas pembayaran di akses terbatas; daftar lintas Outlet untuk Crew hanya data pencarian dan aksi yang boleh dilakukan, tanpa nomor kontak/rekening. HRD memutuskan setelah cek syarat dan menyimpan audit. Sediakan kontrak baca nominal dan shift Menunggu pembayaran untuk P57 tanpa transaksi Wallet.
3. **`fl1`** (ronde 1 no. 4, 65): dari pintasan Absen → Freelance, cari orang dari semua Outlet; tabel status dan ikon clock in/out sesuai shift; aksi langsung ke selfie dengan identitas subjek. Catat Outlet kerja dari konteks pelaku yang sah, lalu selesai pulang menjadi Menunggu HRD.
4. **`fl1b`, `fl2`** (ronde 1 no. 5, ronde 3 no. 2, 68): formulir Daftar freelance baru terpisah, stepper P46. Tolak nomor WhatsApp atau rekening/e-wallet yang sudah terdaftar dengan pesan di isian “Nomor sudah terdaftar”; kembali ke tabel untuk mencari orang itu. Setelah daftar lanjut selfie. Tercatat berisi satu hasil, tanpa baris Pulang, lencana tidak meluap dan tombol selebar layar HP.
5. **`freelance`** (65, 74, 113): HRD › Karyawan › Freelance, cari/filter Outlet dan Status; tampilkan tanggal, jam, jam dibayar, nominal, peringatan dan Aksi. Berjalan (biru) → Menunggu HRD (ungu) → Menunggu pembayaran (kuning) → Sudah dibayar (hijau); Ditolak HRD (merah). Setujui hanya jika jam pulang, foto OK dan rekening lengkap; Tolak menyimpan hasil/catatan. Status Sudah dibayar berasal dari P57.
6. **Serah ke Finance:** setelah HRD menyetujui, masukkan shift dalam sumber daftar siap bayar P57. Aplikasi lama memberi kabar ke Finance (`flKabarFinance_`); konfirmasi ke PM apakah lonceng diperlukan dan siapa penerimanya sebelum menambah pengiriman karena keputusan hanya menetapkan alur persetujuan → pembayaran.

## Bergantung
- P46 memberi kamera, stepper dan penyimpanan bukti. P48 mengerjakan Periksa foto karyawan dan menyusul P51; sepakati siapa memeriksa selfie freelance dalam gelombang 2 agar syarat foto OK punya sumber sah. Hindari persetujuan palsu atau layar di luar paket untuk menutup ketergantungan ini.
- P57 memiliki bukti transfer, status Sudah dibayar, dan integrasi Wallet. Jangan membuat tombol/rekaman pembayaran pengganti. Kontrak shift harus membawa Outlet kerja untuk pencatatan P57.

## Wilayah berkas
`apps/web/app/{outlet,head-office}/freelance/**`, sambungan pintasan P46 bila perlu, entri Freelance di `apps/web/app/gaya/workspaces.ts`, domain freelance, migrasi rentang P51, tipe DB, tes, DEV/QA P51.

## Selesai bila
- Data duplikat ditolak walau kiriman bersamaan, Crew tidak melihat data bayar, dan sebelum syarat lengkap HRD tidak bisa menyiapkan pembayaran. Shift disetujui muncul sekali di sumber P57 dengan nominal uji yang sama dengan Sheet.
- Tabel bersama, pagination bersyarat, satu pesan per aksi, tabel HP geser ke samping dengan identitas beku, Status kedua dan Aksi kanan. Ikuti panduan kartu ringkasan bila ada kartu.

## Cara uji Owner
Di HP sebagai Crew, buka Absen → Freelance, coba nomor fiktif duplikat, cari orang yang sudah ada lalu rekam masuk/pulang dengan selfie. Di laptop sebagai HRD, filter Menunggu HRD, coba Setujui sebelum syarat terpenuhi, lalu periksa data uji yang lengkap dan cek hasil Menunggu pembayaran beserta nominalnya.

## Mockup

Tangkapan dari mockup desain asli dengan data contoh atau disamarkan. Klik gambar untuk memperbesar.

### Daftar freelance — Team Outlet

[![Mockup Daftar freelance — Team Outlet](../modul/hrd/referensi-mockup/p51/fl1.png)](../modul/hrd/referensi-mockup/p51/fl1.png)

### Pemeriksaan freelance — HRD

[![Mockup Pemeriksaan freelance — HRD](../modul/hrd/referensi-mockup/p51/freelance.png)](../modul/hrd/referensi-mockup/p51/freelance.png)

[File sumber HTML](../modul/hrd/referensi-mockup/mockup-hrd-v4-m4.html) — GitHub menampilkan kode sumbernya.
