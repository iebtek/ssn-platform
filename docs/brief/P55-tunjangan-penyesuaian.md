# P55 · Tunjangan dan penyesuaian (cabang `codex/p55`)

**Tujuan:** HRD bisa memasukkan perubahan gaji bulanan dan membagi nominal per Outlet tanpa menghitung ulang manual untuk setiap karyawan.

Baca: `docs/brief/P46-P60-aturan-bersama.md`, antrean paket 10, mockup final `docs/modul/hrd/referensi-mockup/mockup-hrd-v4-m4.html`, `docs/modul/hrd/referensi-review-m4/keputusan-review-m4.md` nomor 8 (jawaban akhir 14 A), 15, 71, 102, 121, r12-230/231/232/241 dan r13-245. Baca juga `docs/modul/hrd/peta-migrasi.md` M5/K7/K20, tab `Input_Bulanan` dan `Rekap_Gaji` di `docs/modul/hrd/rumus-sheet/rumus-master-hr.txt`.

## Keputusan 13 Des 2026 (menang atas butir di bawah bila berbeda)

- **Reward Checkpoint (Owner):** HRD mengisi nominal total per Outlet dan bulan, sistem membaginya menurut hari masuk. Tidak ada tarif otomatis. Status checkpoint P56 mati = nilai 0. Edit manual dipertahankan.
- **Tunjangan KPI, maintenance, logistik (Owner):** ditunda. P55 tidak membuat kolom, petunjuk, atau sumber khusus untuk ketiganya.
- **Teknis (Orchestrator):** pembagian dibulatkan ke bawah per orang, sisa Rp1 ke pecahan terbesar, seri menurut urutan ID; Crew lintas Outlet dihitung di Outlet asal dari hari masuk sah rekap P54; yang skemanya tidak berhak tunjangan keluar dari pembagian Reward; tidak ada edit sesudah periode ditutup.

## Butir (satu commit per butir)

1. **Domain + tes.** Reward Checkpoint dan Bonus menambah, Selisih stok dan Potongan lain mengurangi. Catatan wajib jika Bonus/Potongan lain terisi. Bagi total menurut `total Outlet × hari masuk orang ÷ total hari masuk tim Outlet`. Pakai hari masuk sah dari rekap dan tes kasus tim kosong, hari masuk nol, pembagian tidak habis dan hasil ubah manual. Minta PM menyepakati pembulatan rupiah serta pembagian sisa sebelum menetapkan kebijakan. Untuk nominal otomatis Reward Checkpoint, pakai status bulan/Outlet P56 (71). Konfirmasi sumber dan nominalnya ke PM sebelum mengisi otomatis.
2. **Database + RLS + RPC.** Satu set penyesuaian per karyawan per periode, penyimpanan utuh, otorisasi tulis HRD, riwayat perubahan dan validasi server. Sambungkan ke input rumus P53 lewat periode P54. Tolak perubahan periode tertutup pada jalur ini. Jaga TF 1 yang sudah dibekukan dan koordinasikan koreksi lewat TF 2 dengan P54/P57. Jika penyesuaian yang sah mengubah slip terbit, akomodasi kontrak versi Revisi P58 (121). Cocokkan dengan PM jika perlu jalur koreksi setelah tutup. Tunjangan KPI/maintenance/logistik manual menurut K7/K20: konfirmasi pemetaan ke kolom yang ada (layar hanya menyediakan Bonus/Potongan lain dan Catatan). Jangan mengambil nominal dari modul lain tanpa aturan yang disepakati.
3. **`input` — Tunjangan/Penyesuaian (8, 71, r12-230/231/241, r13-245).** Judul memuat bulan, petunjuk isi sebelum TF 2 dan tautan Pengaturan gaji untuk nilai tetap. Cari nama, filter Outlet, saklar Hanya yang terisi. Hari masuk hanya baca. Sunting Reward Checkpoint, Selisih stok, Bonus, Potongan lain dan Catatan. Catatan kosong yang wajib: bingkai merah + ikon, penjelasan saat disentuh/diarahkan, hitungan di bilah bawah. Tinggi baris tetap. Satu Simpan. Tanpa Isi satu Outlet sekaligus.
4. **`input-bagi` — Bagi per Outlet (15, 71, 102, r12-232).** Pilih jenis Reward Checkpoint (+) atau Selisih stok (−), Outlet dan total. Tabel pratinjau menunjukkan Hari masuk dan Bagian yang bisa diubah. Tampilkan total aktual. Masukkan ke tabel hanya mengubah draf, Batal tidak mengubahnya. Simpan tetap di halaman induk. Isi otomatis untuk Bonus checkpoint aktif pada Outlet dengan aturan nominal yang disepakati. Jika status mati nilai otomatis 0. Pertahankan edit manual saat membuka ulang.

## Bergantung

- P54 untuk periode, hari masuk, kunci dan integrasi rekap. P52 untuk tautan pengaturan. Otomatisasi Reward Checkpoint membaca konfigurasi bulan dari P56 (keputusan 71/81). Sepakati kontrak bacanya antarbrief. Pembayaran dan versi payslip tetap disambung oleh P57/P58.

## Wilayah berkas

- Halaman baru Tunjangan/Penyesuaian di `apps/web/app/head-office/`, menu `apps/web/app/gaya/workspaces.ts`, `packages/domain/src/hrd/`, migrasi P55 `20261219005500`–`20261219005599` (diperbarui 13 Des: harus lebih besar dari migrasi P54 `20261218005402` yang sudah di main), tipe DB, tes dan DEV/QA P55.

## Selesai bila

- Pembagian dan kasus batas lulus tes. RPC menolak simpan tanpa catatan yang wajib atau saat periode terkunci. Simpan yang sah tampil di rekap/rincian dengan tanda yang benar. Hitung ulang tidak menimpa edit manual atau mengubah TF 1 yang sudah dibayar.
- Tabel bersama, pagination bersyarat, satu pesan per aksi, tabel HP geser dengan Nama beku. Bila memakai kartu ringkasan, ikuti `docs/panduan/desain-kartu-ringkasan.md`.

## Cara uji Owner

- Di HP pilih bulan contoh, bagi Selisih stok menurut Hari masuk, ubah satu bagian lalu Masukkan ke tabel. Coba Bonus tanpa Catatan, lengkapi dan Simpan. Buka Rekap untuk cek perubahan TF 2 dan pastikan tabel bisa digeser.

## Mockup

Tangkapan dari mockup desain asli dengan data contoh atau disamarkan. Klik gambar untuk memperbesar. Keputusan 13 Des 2026 di atas juga berlaku jika berbeda dengan gambar.

### Tabel penyesuaian bulanan — Tunjangan/Penyesuaian

[![Mockup Tabel penyesuaian bulanan — Tunjangan/Penyesuaian](../modul/hrd/referensi-mockup/p55/input.png)](../modul/hrd/referensi-mockup/p55/input.png)

Petunjuk lama di mockup menyebut Reward Checkpoint terisi otomatis. Sesuai keputusan 13 Des, HRD mengisi total per Outlet dan bulan, lalu sistem membaginya menurut hari masuk. Tunjangan KPI, maintenance, dan logistik ditunda.

### Dialog Bagi per outlet — Tunjangan/Penyesuaian

[![Mockup Dialog Bagi per outlet — Tunjangan/Penyesuaian](../modul/hrd/referensi-mockup/p55/input-bagi.png)](../modul/hrd/referensi-mockup/p55/input-bagi.png)

Petunjuk di bawah tabel masih menyebut nominal otomatis. Sesuai keputusan 13 Des, nominal total diisi HRD, status checkpoint mati menghasilkan nilai 0, dan edit manual dipertahankan.

[File sumber HTML](../modul/hrd/referensi-mockup/mockup-hrd-v4-m4.html) — GitHub menampilkan kode sumbernya.
