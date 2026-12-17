# P123 · Segmen terpilih (ToggleGroup) hitam di semua pemakai

**Tujuan:** Pilihan aktif mudah dikenali di setiap layar yang memakai ToggleGroup bersama, termasuk saat berpindah tema.

**Status:** Locked oleh Owner 18 Des 2026 (`LOCK P123`).

**Dependensi:** Tunggu P119, P120, P121, dan P122 digabung ke `main` karena menyentuh berkas yang sama. Mulai dari `origin/main` setelah keempatnya masuk. Ulangi pencarian pemakai, kelas penimpa, kondisi rute, dan tes sebelum mengubah kode.

## Keputusan Owner yang dipakai

> 14 A · Keadaan terpilih ToggleGroup/kontrol segmen berwarna hitam di semua pemakai komponen bersama itu.

## Yang dibuat

- Pusatkan warna `data-state="on"` di `ToggleGroupItem`. Gunakan token tema yang sudah ada, `foreground` untuk latar aktif dan `background` untuk teks aktif. Tema terang menghasilkan hitam `#0A0A0A` dengan teks putih `#FFFFFF`, sama dengan tangkapan acuan. Di tema gelap gunakan pasangan token yang sama sehingga menghasilkan latar `#FAFAFA` dengan teks `#0A0A0A`, sesuai perlakuan di HTML acuan.
- Gunakan pasangan warna yang sama untuk varian bawaan dan `outline`, termasuk kartu Jenis di Perizinan/Banding. Hapus penimpa warna latar dan teks aktif yang berulang pada Dokumen, Supplier, dan Maintenance. Pada kartu Jenis, selaraskan garis aktif merah dan latar merah muda dengan status aktif netral. Pastikan warna keterangan ikut pasangan teks aktif. Pertahankan keterbacaan keterangan pada opsi biasa dan ukuran, posisi, serta pembungkusan yang ada.
- Pastikan sorotan penunjuk tidak mengaburkan pilihan aktif. Fokus keyboard tetap terlihat, pilihan yang dinonaktifkan tetap tampak nonaktif, dan label serta ikon yang ada tetap terbaca. Ukur kontras teks aktif normal minimal 4,5:1 dan pembedaan visual pilihan aktif terhadap opsi biasa minimal 3:1. Cek warna hasil render pada isi teks dan latar aktual, termasuk di dalam dialog dan kartu.
- Perbarui [Design System Hub](../panduan/design-system/index.html) pada tugas yang sama. Pada bagian **Memilih model pilihan → Kotak geser**, dokumentasikan ToggleGroup, warna aktif hitam di terang, pasangan tema gelap sesuai mockup, dan tampilkan contoh kedua tema. Selaraskan contoh lama `.seg span.on` di `docs/panduan/design-system/ds.css` bila dipakai untuk memperagakan aturan tersebut. Tambahkan rujukan dari pola **Faktur Pembelian · Pengambilan barang** ke aturan ToggleGroup. Ikuti [peta tombol Hub](../panduan/design-system/tombol-aksi.html) untuk aksi yang sudah ada, termasuk `BilahAksi`/`TombolAksi` pada bilah bawah, aksi sekunder di kiri, satu aksi utama merah di kanan, dan aksi sekunder berlebih di **Lainnya** di HP. P123 hanya mengubah warna pilihan aktif.

## Tidak termasuk

Perubahan perilaku, pilihan awal, teks, ukuran, bentuk, tata letak, atau hak akses. Pergantian komponen tab, `Toggle` tunggal, saklar, Select, dan kontrol yang berada di luar ToggleGroup. Perubahan jadwal, aturan bisnis, penyimpanan, data, atau migrasi. Tabel dan daftar tetap mengikuti Hub, termasuk `TabelCK`/`DaftarInduk`, pagination hanya di atas ukuran halaman minimum, satu pesan per aksi, dan gulir horizontal di HP sesuai pola dan pengecualian yang berlaku di layar asal.

## Skenario gagal sebelum dan lulus sesudah

| Skenario | Sebelum P123 | Lulus sesudah P123 |
| --- | --- | --- |
| Buka formulir Pengambilan barang dan pilih **Otomatis**, lalu **Manual** | Item bawaan mengambil warna `accent` yang abu-abu. Warna aktif berbeda dari acuan. | Hitam dengan teks putih di tema terang. Di tema gelap, gunakan pasangan tema sesuai mockup. Warna ikut pindah ketika pilihan berubah dan pemilih tanggal tetap bekerja seperti sebelumnya. |
| Ubah **Jenis** di Perizinan dan Banding | Kartu aktif memakai latar merah muda dan garis merah. Keterangan punya warna sendiri. | Kartu aktif ikut warna ToggleGroup bersama dan judul serta keterangan sama-sama terbaca. Kartu biasa tetap mudah dibedakan. Pilihan rujukan Banding tetap tidak bisa diubah saat dikunci oleh alur yang ada. |
| Buka **Berlaku untuk**, **Termin pembayaran**, dan **Pelaksana** | Ketiganya memakai penimpa warna lokal yang kebetulan sudah memakai pasangan hitam/putih sesuai tema. | Hasil warna tetap sama dan berasal dari komponen bersama. Susunan empat pilihan Dokumen tetap benar di HP. |
| Ulangi di semua layar pada tabel dampak | Warna aktif bergantung pada kelas bawaan atau kelas layar. | Warna aktif seragam dalam setiap tema. Kondisi tanpa pilihan, nonaktif, hover, fokus, klik, sentuh, dan alur keyboard bekerja sesuai kondisi awal. |

## Cara uji Owner

1. Di Staging, masuk sebagai **Owner** dengan data uji. Di laptop pilih tema terang, buka tiap layar pada langkah 2–6, pilih satu opsi, lalu pindah ke opsi lain jika tersedia. Periksa bahwa hitam berpindah mengikuti pilihan, kedua label terbaca, dan pilihan lama kembali ke warna biasa. Ulangi dalam tema gelap dan di HP asli. Gunakan Tab dan tombol panah di laptop, lalu aktifkan pilihan dengan tombol yang biasa dipakai kontrol. Keluar lewat **Batal** atau kembali tanpa menyimpan perubahan data.
2. **Central Kitchen** → **Purchase Order** → buat atau buka PO contoh yang bisa diedit → bagian **Pengambilan barang** → aktifkan **Diambil tim Logistik** → ketuk **Otomatis** lalu **Manual**. Periksa juga **Faktur Pembelian** dari PO yang pengambilannya memenuhi syarat jadwal ulang. Dari kartu **Pengambilan barang**, buka **Jadwalkan ulang** dan uji kedua mode. Kembali ke **Data Utama → Supplier**, buka ubah supplier contoh, lalu pindah pilihan **Termin pembayaran**.
3. **Head Office** → **Dokumen** → buka ubah dokumen contoh dan pilih **Berlaku untuk**. Buka **Kelola kategori**, lalu **Tambah kategori** atau ubah kategori contoh, dan ulangi. Di **Jadwal**, pilih outlet contoh dan buka **Pakai pola contoh**, lalu pilih jumlah orang. Di **Maintenance**, buka laporan contoh yang bisa divalidasi, pilih **Valid**, lalu pilih **Pelaksana**.
4. **Logistik / Head Office** → **Checkpoint Logistik → Catat** → buka **Tidak bisa diambil** pada tugas contoh dan pilih **Alasan**. Di **Laporan Checkpoint**, klik **Lihat** pada baris contoh, pilih **Koreksi**, lalu uji **Barang lengkap** pada contoh berjenis **Tiba** yang boleh disampling. Periksa juga tautan langsung yang biasa dipakai untuk membuka tugas.
5. **Head Office** → **Seblak Berkah → Pengaturan** untuk periode aktif → uji pilihan **Voucher per bulan** pada contoh yang mengizinkan 1 dan 2. Periksa juga contoh dengan opsi 2 nonaktif. Buka **Tunjangan Penyesuaian → Bagi per Outlet** dan pindah antara **Reward Checkpoint (+)** dan **Selisih stok (−)**.
6. Gunakan akun uji **Crew** pada **Outlet**. Buka **Absen** atau pintasan absen di **Beranda**, lanjutkan skenario uji sampai ringkasan **Pulang cepat**, lalu pindah antara **Sakit** dan **Izin**. Dari **Pengajuan Saya**, buka **Perizinan** dan ganti kartu **Jenis**. Untuk jenis tidak masuk, pindah **Alasan** antara **Sakit** dan **Izin pribadi**. Buka **Banding**, pilih tanggal contoh dengan opsi tersedia, lalu lihat warna kartu **Jenis**. Periksa juga Banding dari rujukan riwayat absen yang menetapkan jenisnya.
7. Gunakan peran uji yang sudah berhak pada masing-masing menu, misalnya **Manager/Purchasing** untuk skenario CK sesuai hak masing-masing, **Logistik** untuk catat pengambilan, **HRD** untuk pengaturan yang memang diberikan, dan **Crew** untuk alurnya. Coba menu dan tautan langsung dengan peran terbatas. Untuk hak yang sudah ada, periksa tombol tunggal/massal jika tersedia, fungsi server serta akses data dengan data sintetis melalui QA. Owner adalah superadmin aplikasi, termasuk di menu yang memakai segmen ini. Catat bila Owner terhalang, dan pertahankan batas peran lain.

## Mockup

Acuan warna yang sudah ada. Fokus P123 hanya bidang hitam dan teks putih pada **Otomatis**. Gambar menggunakan data sintetis.

[![Segmen Otomatis terpilih pada tema terang, laptop 1280 px](../modul/ui/referensi-mockup/batch-17des/draf/bukti/ambil-form-otomatis-1280-terang.png)](../modul/ui/referensi-mockup/batch-17des/draf/bukti/ambil-form-otomatis-1280-terang.png)

[![Segmen Otomatis terpilih pada tema terang, HP 360 px](../modul/ui/referensi-mockup/batch-17des/draf/bukti/ambil-form-otomatis-360-terang.png)](../modul/ui/referensi-mockup/batch-17des/draf/bukti/ambil-form-otomatis-360-terang.png)

[File sumber HTML · Pengambilan barang](../modul/ui/referensi-mockup/batch-17des/draf/mockup-pengambilan-barang.html#formulir) · [Catatan mockup](../modul/ui/referensi-mockup/batch-17des/draf/mockup-pengambilan-barang-catatan.md)

## Acuan kode

Acuan statis diperiksa di `origin/main` `a4501505`. Nomor baris dapat bergeser setelah dependensi digabung.

- `packages/ui/src/components/toggle-group.tsx:51–79` merender item Radix dan memanggil `toggleVariants` pada baris 68–71, sebelum kelas kustom item di baris 74. Kelas `data-[state=on]:bg-accent data-[state=on]:text-accent-foreground` berasal dari `packages/ui/src/components/toggle.tsx:8–9`. Pasang pasangan warna pada **item grup**, agar `Toggle` tunggal yang juga memakai varian itu (`toggle.tsx:36–40`) tetap terpisah.
- `packages/ui/src/theme.css:56–70,111–121` mendefinisikan nilai tema dan alias `accent`. Mockup memakai pasangan `foreground`/`background` pada baris 107–115 dan 177–183.
- `docs/panduan/design-system/index.html:6,19` memuat pola mode pengambilan dan aturan pilihan formulir. `docs/panduan/design-system/ds.css:73–75` masih memakai `var(--card)` pada contoh segmen aktif.

## /impact · daftar pemakai dan bukti regresi

Pencarian nama komponen, jalur import, slot, varian, dan pembungkus pada `apps/web` dan `packages/ui` menemukan **11 berkas aplikasi dengan 13 deklarasi grup**. `PilihanModeJadwal` dipakai dari dua keadaan layar. Pembungkus dari Dokumen, Absen, dan formulir pengajuan menambah permukaan uji meski deklarasinya sama. Jalur kode tabel berikut berawal dari `apps/web/app/`. Kolom tes menyebut contoh regresi yang relevan, dengan cakupan yang tetap harus dicek ulang. Pemeriksaan statis tidak menemukan tes yang mengunci **warna segmen aktif**. Tes CSS di `p29-dokumen.spec.ts:93`, `p30-dokumen.spec.ts:61`, `p38-pengambilan-faktur.spec.ts:107`, dan `p91-v3-tema.spec.ts:25–39` menguji kepala dialog, tombol Sinkron, bayangan panel, atau lencana Maintenance.

| Layar dan kondisi | Pemakaian dan bukti kode | Penimpa warna aktif / dampak | Regresi terkait di `tests/` |
| --- | --- | --- | --- |
| Outlet · Absen dan Beranda → ringkasan Pulang cepat | Sakit / Izin di `_hrd/absensi/ringkasan.tsx:85–93`; pembungkus `_hrd/absensi/depan.tsx:158`; jalur `outlet/absen/page.tsx:23` dan `outlet/page.tsx:145` | Tanpa penimpa. Varian bawaan ikut warna baru. Alasan tambahan ketika memilih Izin tetap muncul. | `p46-absen.spec.ts:247` |
| Head Office · Dokumen → ubah dokumen dan Kelola kategori → tambah/ubah | Berlaku untuk di `_hrd/pengaturan-dokumen.tsx:11–25`; dipakai `head-office/dokumen/page.tsx:53` dan `head-office/dokumen/kategori.tsx:151` | `bg-foreground`/`text-background` pada state aktif. Satukan sumber warna. Pertahankan grid dan garis di HP. | `p30-dokumen.spec.ts`, `p29-dokumen.spec.ts` |
| Central Kitchen · Supplier → editor | Termin pembayaran di `central-kitchen/supplier/page.tsx:187–190` | `bg-foreground`/`text-background` pada state aktif. Satukan sumber warna. | `p14c-2-finance.spec.ts:61–71` |
| Logistik · Checkpoint Logistik → Catat → Tidak bisa diambil | Alasan di `head-office/ambil-barang/layar.tsx:145–150`; dipasang di `head-office/checkpoint/layar.tsx:519`; alamat lama `head-office/ambil-barang/page.tsx:8–11` mengalihkan ke Checkpoint | Tanpa penimpa. Periksa bukti pada dialog dengan opsi alasan yang benar-benar dipilih. | `p38-pengambilan-faktur.spec.ts:218–219,328–329`, `p98-jadwal-po.spec.ts` |
| Head Office · Jadwal → Pakai pola contoh | Jumlah orang di `head-office/jadwal/dialog-pola.tsx:25–37`; `head-office/jadwal/page.tsx:266` | Tanpa penimpa. Cek jumlah orang dan isi pratinjau tetap sejalan. | `p49-jadwal.spec.ts:159–166` |
| Head Office · Laporan Checkpoint → Lihat | Koreksi dan Barang lengkap di `head-office/laporan-checkpoint/dialog.tsx:56–71`; `head-office/laporan-checkpoint/layar.tsx:135–141` | Tanpa penimpa. Buktikan kedua grup, termasuk sampling pada kejadian Tiba. | `p38-checkpoint.spec.ts:249`, `p42-checkpoint.spec.ts` |
| Head Office · Maintenance → Validasi laporan | Pelaksana setelah pilihan Valid di `head-office/maintenance/detail.tsx:97–112`. Tugas Maintenance memakai bagian baca `IsiDetail` tanpa segmen (`head-office/tugas-maintenance/rincian.tsx:49`). | `bg-foreground`/`text-background` pada state aktif. Satukan sumber warna di panel validasi. | `p36-maintenance.spec.ts` |
| Head Office · Seblak Berkah → Pengaturan | Voucher per bulan di `head-office/seblak-berkah/pengaturan.tsx:134–143`; `head-office/seblak-berkah/seblak-berkah.tsx:154–162` | Tanpa penimpa. Cek opsi 2 dalam kondisi aktif dan nonaktif. | `p56-seblak-berkah.spec.ts:190–192` |
| Head Office · Tunjangan Penyesuaian → Bagi per Outlet | Jenis pembagian di `head-office/tunjangan-penyesuaian/bagi.tsx:36–46,91–97` | Tanpa penimpa. Cek kedua label dan pindah jenis tanpa menyimpan. | `p55-penyesuaian-gaji.spec.ts` |
| Outlet · Perizinan dan Banding | Kartu Jenis di `outlet/pengajuan-saya/formulir.tsx:121–132`; Alasan tidak masuk di `:134–139`. Rute `outlet/perizinan/page.tsx:4` dan `outlet/banding/page.tsx:14`; Kompensasi memakai formulir yang sama, dengan kondisi yang tidak merender kedua grup ini. | Jenis memakai `data-[state=on]:bg-primary/10`, `data-[state=on]:border-primary` dan keterangan `text-muted-foreground`. Selaraskan ketiganya untuk pilihan aktif. Alasan tidak punya penimpa. Cek juga kartu Banding rujukan yang terkunci. | `p37-pengajuan.spec.ts`, `p47-riwayat-banding.spec.ts` |
| Central Kitchen · Purchase Order → formulir, dan kartu Pengambilan barang → Jadwalkan ulang | Otomatis/Manual di `central-kitchen/faktur-pembelian/pengambilan.tsx:189,245–254,281–295`. Pemanggil `central-kitchen/purchase-order/isian-pembelian.tsx:307`; gerbang `central-kitchen/purchase-order/pembelian.tsx:152–155`; cabang jadwal ulang `pengambilan.tsx:130–140`. | Tanpa penimpa. Buktikan formulir dan mode ganda pada jadwal ulang berbasis PO. Pada keadaan khusus `manualSaja`, pemilih memang tidak muncul. | `p38-pengambilan-faktur.spec.ts`, `p91-panel-pengambilan.spec.ts:64–76`, `p98-jadwal-po.spec.ts:125–128`, `p98-tanggal-ambil.spec.ts` |

Perbedaan warna pada kartu Jenis berpotensi paling terlihat karena keterangan bisa kehilangan kontras. Uji latar, garis, dan isi teks kartu aktif secara langsung. Risiko yang juga perlu dicek adalah perubahan tanpa sengaja pada `Toggle` tunggal dan kelas warna komponen lain yang memakai `accent`. Perubahan dipusatkan di grup untuk membatasi keduanya.

Pencarian di `supabase/`, `tests/`, dan `docs/modul/*/PRD*.md` tidak menemukan rujukan langsung dengan nama komponen. PRD HRD M0–M1 mencatat pilihan **Berlaku untuk** (`docs/modul/hrd/PRD-M0-M1.md:87`). PRD CK dan Finance merujuk alur PO/Faktur yang memakai panel Pengambilan barang. PRD HRD M2/M3 memberi konteks alur peran dan data. Gunakan PRD sebagai pagar alur, tanpa perubahan dokumen bisnis atau skema. Referensi historis Beranda CK di `docs/modul/produksi-ck/DEV-P9d.md:11` serta `referensi-beranda-ck/mockup-beranda-ck.html:125,220` menyebut ToggleGroup, tetapi pencarian kode tidak menemukan pemakai runtime itu pada acuan ini.

## Wilayah berkas dan bukti wajib

- Kode dalam lingkup warna `packages/ui/src/components/toggle-group.tsx` dan empat berkas penimpa pada tabel dampak. Gunakan token yang ada tanpa mengubah nilai global `foreground`, `background`, atau `accent`. `toggle.tsx`, API, izin, server, migrasi dan pola layar lain berada di luar perubahan. Pembaruan dokumentasi Hub berada di `docs/panduan/design-system/`.
- Tambahkan Playwright `tests/p123-segmen-terpilih.spec.ts`. Buat tes yang gagal karena warna lama dan lulus setelah perubahan. Uji warna latar dan teks terhitung untuk segmen bawaan, `outline`, penimpa lama yang sudah dilepas, dan teks keterangan kartu Jenis di terang dan gelap. Setelah pilihan berpindah, verifikasi status aksesibel serta warna aktif dan biasa. Cek fokus keyboard, hover, dan nonaktif tanpa mengganti alur. Jalankan tes perilaku terkait pada tabel. Ikuti pola `getComputedStyle`/`toHaveCSS` dan fixture sintetis repo.
- Simpan bukti **tiap layar/keadaan yang terdampak** di `docs/modul/ui/qa-screenshot/P123/`: laptop **1280×720 terang dan gelap**, HP emulasi **360×800 terang dan gelap**, dengan pilihan aktif dan opsi biasa terlihat. Bedakan entri berbeda yang memakai grup bersama, terutama Absen/Beranda, editor Dokumen/Kategori, Perizinan/Banding, formulir PO/Jadwalkan ulang, serta dua grup di Laporan Checkpoint. Cek dialog pendek 360×520 bila pilihan perlu digulir untuk terlihat. Catat peran, kondisi, perangkat, tema, status lulus/gagal/belum diuji, tautan bukti, dan alasan untuk pengecualian yang memang tidak merender segmen.
- Tulis `docs/modul/ui/DEV-P123.md` untuk perubahan, lokasi, dan tindak lanjut. Tulis `docs/modul/ui/QA-P123.md` untuk hasil per kriteria, matriks layar/peran/tema, tes dan tangkapan, mengikuti pola DEV/QA repo. Lampirkan hasil `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`, Playwright terarah di jalur lokal agent, dan CI hijau pada SHA cabang yang ditinjau. Bukti HP asli dicatat terpisah dari emulasi.

## Aturan setelah di-Lock

Ikuti `AGENTS.md`, aturan peran, dan batas berkas tugas. Owner adalah superadmin aplikasi. Periksa menu, tautan langsung, tombol tunggal/massal, fungsi server, serta akses data Owner dan batas peran lain. Gunakan hanya data uji sintetis. Jangan memuat data pribadi, alamat email, rahasia, kunci atau isi `.env` dalam berkas dan log. Periksa identitas Git publik (`noreply`) secara privat sebelum commit/push, serta metadata commit sebelum push. Agent hanya commit dan push cabang tugasnya `codex/p123`. Production berada di luar lingkup. Orchestrator meninjau diff, bukti desain, dan CI bersama peninjau kedua sebelum gabung Staging. Owner menguji Staging di HP asli sebelum izin rilis tersendiri.

## Temuan penulis brief

- **Tema gelap.** Ikuti pembalikan kontras pada mockup Otomatis/Manual dan pola aktif Dokumen, Supplier dan Maintenance. Catatan mockup melaporkan rasio teks 19,80:1 dan 18,97:1 untuk terang/gelap. Ukur ulang pada aplikasi untuk memastikan hasil aktual, terutama pada keterangan kartu Jenis.
- **Lokasi kelas dan label layar pada acuan.** Kelas `accent` diwarisi dari `toggle.tsx`, bukan ditulis langsung di `toggle-group.tsx`. Mockup menampilkan judul **Faktur Pembelian**, sementara alur formulir yang dapat diedit pada kode acuan berada di Purchase Order. Faktur memanggil panel dalam mode baca, dengan segmen pada **Jadwalkan ulang** jika syaratnya terpenuhi. Periksa ulang setelah P119–P122, lalu pakai rute yang benar-benar menampilkan segmen pada build tugas.
- Pemeriksaan penulis bersifat statis pada `a4501505` dan dua tangkapan mockup sintetis. Warna hasil render aplikasi, semua jalur peran, tes otomatis, hasil gabungan P119–P122 dan uji HP asli masih perlu dibuktikan saat pelaksanaan.

## Batas kerja bersama

Ikuti `AGENTS.md`. Jangan sunting brief, PRD, aturan proyek atau STATUS. Laporkan koreksi dokumen tersebut di DEV kepada Orchestrator. Jangan menimpa perubahan tugas lain saat menyelaraskan cabang. Gunakan data sintetis lokal tanpa aksi eksternal nyata. Laporkan nomor CI final dengan SHA lewat laporan akhir, tanpa membuat commit baru hanya untuk mencatat CI.
