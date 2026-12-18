# P127 · Paket revisi UI dan HRD batch 18 Des (BUG-70 s.d. BUG-76)

**Tujuan:** temuan uji P120–P124 yang desainnya sudah disetujui Owner diperbaiki dalam satu paket: popup, tombol, dan pilihan terlihat konsisten, dan Crew tidak membuat data freelance ganda atau melihat data absen freelance.

**Status:** Locked oleh Owner 18 Des 2026 (`LOCK P127`). Tanpa Production.

**Dependensi:** semua tugas P119–P125 sudah di `main` dan Staging. Mulai dari `origin/main` terbaru. BUG-74 menambah migrasi: nomor harus di atas migrasi terakhir di `main` (cek sendiri; terakhir saat brief ini ditulis `20261222000001`), urut, tanpa mengedit migrasi lama.

## Cara kerja paket
Satu cabang, **satu commit per butir** (urutan di bawah), satu kali CI, satu kali naik Staging. Tiap butir punya berkas rincian di `docs/brief/bug/` yang **wajib dibaca utuh**: tujuan, tangkapan, keputusan Owner, acuan kode berikut baris, hasil diminta, batas, cara uji, mockup. Agent tidak membawa ingatan tugas lain; brief ini dan berkas rincian adalah sumbernya. Baca fakta kode dari `origin/main`, bukan dari ringkasan.

| Urutan | Butir | Rincian | Sifat |
|---|---|---|---|
| 1 | BUG-71 Banner Wallet: ikon bantuan | `docs/brief/bug/BUG-71-banner-wallet-ikon-bantuan.md` | UI kecil |
| 2 | BUG-72 Kartu Jam kerja: tombol rata tengah vertikal | `.../BUG-72-kartu-jam-kerja-posisi-tombol.md` | komponen bersama |
| 3 | BUG-76 Kompensasi: tanggal depan nonaktif | `.../BUG-76-kompensasi-tanggal-pemilih.md` | komponen bersama (39 pemakai) |
| 4 | BUG-73 Freelance Crew: kartu, dua pilihan, daftar data freelance | `.../BUG-73-freelance-crew-dua-pilihan.md` | UI + alur |
| 5 | BUG-74 Data absen freelance hanya HO | `.../BUG-74-freelance-data-absen-hanya-ho.md` | **database** |
| 6 | BUG-75 Kartu Jenis rona bata, segmen kecil hitam | `.../BUG-75-segmen-jenis-alasan.md` | komponen bersama |
| 7 | BUG-70 Popup: X di kanan atas | `.../BUG-70-popup-tombol-tutup-x.md` | komponen bersama + audit |

BUG-73 dikerjakan **sebelum** BUG-74: tabel Crew tidak boleh lagi bergantung pada `status`, `masuk`, `pulang` sebelum server berhenti mengirimnya.

## Keputusan Owner yang dipakai
Mockup disetujui di `docs/modul/ui/referensi-mockup/batch-18des/` (`KEPUTUSAN-OWNER.md`, `draf/*.html`, `draf/*-catatan.md`): Freelance konsep **A** (kartu lebar di bawah tabel + dua pilihan), Kartu Jam kerja **A** (rata tengah vertikal), Popup **A** (X kanan atas + aksi bawah), Segmen **A** (kartu rona bata, segmen hitam). Kompensasi: hari ini tetap boleh, hanya tanggal depan dinonaktifkan di pemilih. Nama freelance **satu kata tetap boleh** (P105). Freelance mengikuti alur Apps Script (langsung dua pilihan). Hasil harus sama dengan mockup yang disetujui; ukuran terukur ada di catatan mockup. Pakai ulang komponen yang sudah ada (`TabelCK`, `KembaliInduk`, `Stepper`, `AksiBaris`, `BantuanSambunganWallet`, `PilihTanggal`, `ToggleGroup`, `Dialog`); jangan membuat acuan tampilan baru di luar Hub.

## Tidak termasuk
Rilis Production; aturan bisnis lain; syarat nama dua kata; aturan nomor ganda (nama, WhatsApp, rekening) dan validasi P105; halaman Head Office Freelance (tidak boleh berkurang hak/datanya); tarif dan jam dibayar; isi, validasi, dan hak per peran popup yang disentuh; tombol Tutup kamera; PRD yang belum dibangun; perbaikan CI di luar tes yang disentuh.

## Skenario gagal sebelum dan lulus sesudah
| Butir | Gagal sebelum | Lulus sesudah |
|---|---|---|
| BUG-71 | Pembayaran karyawan menampilkan tautan teks "Cara menyambungkan →" | Ikon bantuan dengan popover dua langkah, sama dengan Pembayaran Supplier; peran non-Owner tidak melihat ikon |
| BUG-72 | Tombol menempel atas kartu (laptop), terutama saat Libur | Pusat tombol = pusat isi kartu (toleransi 1 px) di 5 keadaan; HP: penuh lebar di bawah isi; pemakai kartu ringkasan lain tidak berubah |
| BUG-76 | Besok bisa dipilih dan baru ditolak setelah kirim | Besok dan seterusnya nonaktif dan tidak bisa diketik; hari ini bisa dikirim; server tetap menolak tanggal depan |
| BUG-73 | Tombol Freelance kecil, tabel memuat Status/Masuk/Pulang, tidak ada pilihan awal | Kartu lebar, dua pilihan, tabel 3 kolom + Aksi; nama ganda → galat + "Pilih dari daftar" |
| BUG-74 | RPC untuk Crew memuat `status`, `masuk`, `pulang` | Tidak ada kunci itu untuk Crew; HO tetap penuh; pgTAP membuktikannya |
| BUG-75 | Kartu Jenis hitam dan tinggi tidak sama | Kartu rona bata sama tinggi; segmen kecil hitam dengan tanda centang; terkunci tidak dipudarkan |
| BUG-70 | Tombol teks Tutup dan Batal ganda, banyak popup tanpa X | X di semua popup yang boleh ditutup; pengecualian tercatat di Hub; Escape dan fokus kembali benar |

## Aturan kerja (wajib)
- **Hub:** `docs/panduan/design-system/` diperbarui **di commit butir yang sama** (aturan Owner 18 Des: desain yang disetujui masuk Hub dan harus sama dengan aplikasi). Isi: pola bantuan Wallet; perataan tombol kartu Jam kerja; tanggal nonaktif pada pemilih tanggal; kartu navigasi lebar dan pasangan kartu pilihan besar (Freelance); varian kartu pilihan vs segmen kecil beserta ukuran baku dan kontras; aturan tutup popup (X wajib, fokus awal per tujuan, pengecualian) beserta popup Pengajuan saya. Hanya konsep yang dipilih masuk Hub.
- **Audit pemakai** untuk komponen bersama (BUG-72, 76, 75, 70): daftar semua pemakai (impor, pembungkus, tab, kartu terbuka, popup, aksi per baris, peran, tautan langsung) di DEV, dengan bukti per layar yang berubah dan yang sengaja tidak berubah. Jangan menghapus sakelar `showCloseButton={false}` massal; tinjau satu per satu.
- **Owner = superadmin:** cek menu, tautan langsung, tombol, fungsi server, dan akses data untuk Owner di Freelance (Crew-side dan HO), Kompensasi, dan popup. Hak peran lain tidak berubah.
- **Tabel:** `TabelCK`/`DaftarInduk`, pagination hanya bila baris melebihi ukuran halaman terkecil, HP melebar ke samping (kolom pertama beku, Aksi kanan), satu aksi satu pesan.
- **Database (BUG-74):** migrasi baru urut; `create or replace` tetap mempertahankan kontrak yang dipakai pemanggil lain; periksa semua pemakai `hrd_cari_freelance` (`git grep`); pgTAP untuk Crew, HRD/Owner di HO, dan peran tanpa hak. Tidak menyentuh RLS tabel lain atau data historis.
- **Privasi:** data sintetis di tes dan bukti; tanpa nama, nomor HP, rekening, email, alamat nyata; tangkapan disamarkan. Verifikasi identitas Git publik secara privat sebelum commit dan sebelum push; jangan menampilkan nilainya.
- **CI:** satu kali CI penuh pada SHA terakhir. CI goyah yang sudah diketahui (batas unduhan image Docker, kunci database fixture `p90-data-contoh`) bukan alasan melemahkan asersi; laporkan bila terjadi.

## Bukti wajib
Per layar dan peran relevan: Chrome 1280×720 dan HP 360×800, terang dan gelap, layar pendek 360×520 untuk popup; keadaan kosong, terisi, teks panjang, nonaktif, galat; fokus papan ketik, Escape, fokus kembali. Ukur kotak kontrol terhadap wadah pemotong; `scrollHeight` saja bukan bukti. Bandingkan bagian per bagian dengan mockup disetujui dan tulis daftar beda (beda yang bukan keputusan Owner = belum siap uji). Tes Playwright baru atau yang diperbarui: gagal sebelum perbaikan, lulus sesudahnya (perbarui `tests/p123-segmen-terpilih.spec.ts` untuk BUG-75). Tes pgTAP untuk BUG-74. Tulis `docs/modul/ui/DEV-P127.md` dan `QA-P127.md` (apa yang diuji dan **tidak** diuji: HP asli, kamera, penyimpanan, Staging).

## Cara uji Owner (Staging, HP 360 dan laptop)
1. **Popup:** Pengambilan barang → Sudah diambil, dan Pengajuan saya: ada X di kanan atas, tidak ada Tutup ganda; X, Batal, dan Escape menutup; fokus kembali ke pemicu.
2. **Wallet:** Pembayaran karyawan dengan Wallet terputus menampilkan ikon bantuan; klik membuka dua langkah.
3. **Kartu Jam kerja:** Beranda Absen Crew pada jadwal normal, sudah masuk, Libur sebelum dan sesudah masuk: tombol di tengah kartu (laptop), penuh lebar di bawah isi (HP).
4. **Freelance:** Absenkan teman → kartu Freelance di bawah tabel → dua pilihan. Sudah pernah terdaftar: cari nama, tabel Nama/Outlet terdaftar/Tanggal daftar, tombol Masuk atau Pulang. Belum pernah terdaftar: isi nama yang sudah ada → galat + "Pilih dari daftar". Crew tidak melihat status atau jam; Owner/HRD tetap melihat lengkap di Head Office.
5. **Perizinan baru dan Banding:** tiga kartu Jenis sama tinggi dan rona bata saat terpilih; Alasan hitam dengan tanda centang. Cek juga Pengambilan barang Otomatis/Manual, Jadwal pola, Tunjangan, Absen pulang cepat.
6. **Kompensasi:** pemilih tanggal: hari ini bisa, besok dan seterusnya nonaktif; kirim hari ini berhasil.

## Aturan setelah di-Lock
Lingkup di atas final. Perubahan lingkup, aturan bisnis, atau tampilan di luar mockup disetujui → berhenti dan tanya Orchestrator, jangan menebak. Pertanyaan teknis dijawab Orchestrator. Commit dan push hanya cabang tugas; jangan menggabung ke `main`. Orchestrator meninjau diff, CI, dan peninjau kedua independen (aplikasi dan DB) sebelum gabung ke Staging.

## Batas kerja bersama
Jangan menyunting `docs/STATUS.md`, `../alat-pm/*`, panel, atau berkas aturan Orchestrator. Jangan menghapus mockup atau tangkapan di `docs/modul/ui/referensi-*`. Jangan menjalankan perintah ke Production atau memakai data asli.
