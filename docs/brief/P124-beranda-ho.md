# P124 · Beranda Head Office

**Tujuan:** Membantu pengguna Head Office melihat pekerjaan yang perlu ditangani dan langsung membuka menu yang bisa mereka gunakan.

**Status:** Locked oleh Owner 18 Des 2026 (`LOCK P124`).
**Dependensi:** Tidak ada.

## Yang dibuat

- Ubah isi `/head-office/` menjadi satu Beranda Head Office dengan judul, tanggal WIB, waktu pemutakhiran saat data berhasil dibaca, subjudul **Perlu tindakan hari ini**, dan empat kartu dalam urutan HRD, Maintenance, Logistik, Finance. Gunakan pola Beranda Central Kitchen dan ukuran responsif mockup final, empat kolom di laptop dan dua di HP. Setiap kartu punya judul divisi, lencana, angka dengan satuan, satu keterangan, dan satu tombol navigasi bergaya outline.
- Semua akun yang saat ini boleh membuka Beranda HO melihat keempat kartu. Untuk tujuan yang tidak boleh dibuka, tampilkan kartu abu-abu, angka `—`, keterangan **Tidak ada akses**, dan tombol nonaktif bergembok. Beri `aria-disabled="true"` serta nama dan alasan yang dapat dibaca pembaca layar, misalnya dengan `aria-describedby` ke teks **Tidak ada akses**. Kartu dan tombol terkunci tidak mempunyai `href`, aksi klik, atau fokus keyboard. Pastikan Tab dan Shift+Tab melewatinya. Teks tetap terbaca di kedua tema.
- Terapkan baris **Akses lainnya** dari catatan final, di bawah kartu. Pakai enam tujuan tetap: Beranda HRD, Data Karyawan, Periode gaji, Pembayaran Supplier, Pembayaran karyawan (`/head-office/transfer-karyawan/`), dan Pengaturan Wallet. Periksa izin masing-masing tujuan dengan sumber yang sama seperti kartu. Pintasan yang terkunci tetap terlihat dengan gembok dan alasan akses yang terbaca, tanpa tautan, klik, atau fokus keyboard. Menu samping dan pencarian tetap menyediakan menu yang sudah tersedia bagi tiap peran.
- Pakai pola dan token Hub untuk kartu ringkasan, angka tabular, lencana, gradasi `from-primary/7`, bayangan `shadow-md`, dan tombol outline 36 px. Rujuk [Hub](../panduan/design-system/index.html), [Kartu ringkasan](../panduan/desain-kartu-ringkasan.md), dan [Tombol & aksi](../panduan/design-system/tombol-aksi.html). Dokumentasikan pola kartu berisi satu pintasan dan kondisi terkunci di Hub dalam tugas ini. Ikuti `TombolAksi` untuk kontrol aksi dan `BilahAksi` bila ada bilah aksi menurut Hub (menempel di dasar, sekunder di kiri, satu aksi utama merah di kanan, sekunder masuk **Lainnya** di HP). Beranda ini hanya memerlukan navigasi ke tujuan dan tidak menambah bilah aksi.

## Tidak termasuk

- Perubahan hak akses menu, tautan langsung, fungsi server, RLS, atau data. Tidak ada migrasi DB dalam lingkup P124.
- Perubahan isi, urutan, atau penamaan menu divisi dan layar tujuannya. Label **Pembayaran karyawan** pada pintasan mengikuti mockup, dengan rute **Transfer karyawan** yang sudah ada.
- Warna segmen hitam (P123), simulasi pemilih peran, grafik, dan daftar panjang di Beranda.

## Keputusan Owner yang dipakai

Grill 17 B. Beranda HO memakai satu konsep bergaya Beranda Central Kitchen yang disederhanakan menjadi empat kartu divisi, dengan satu tombol langsung per kartu. Kartu divisi yang tidak dapat diakses tetap terlihat, berwarna abu-abu, berangka `—`, bertuliskan **Tidak ada akses**, dan bertombol nonaktif dengan gembok. Angka divisi yang tidak boleh dilihat tidak diminta ke server. Owner sebagai superadmin aplikasi dapat membuka semua kartu.

## Akses, tujuan, dan sumber angka

Gunakan sesi aktif `useAkses`, cari workspace `headOffice` di hasil `areaPeran(...)` dengan konteks sesi yang sama seperti `PintuSesi`, lalu ambil tujuan yang diizinkan melalui `menuItems(areaHO)`. Cocokkan **path tujuan** tanpa query, lalu gunakan query yang sesuai untuk tautan. Ikuti juga pemeriksaan peran pada layar tujuan dan fungsi baca yang sudah ada. Keberadaan nama grup saja tidak cukup untuk menyalakan kartu atau mengambil angka. Matriks di bawah adalah hasil yang harus diuji, bukan daftar izin baru di kode. `—` pada kartu terkunci selalu disertai **Tidak ada akses**.

| Kartu dan tombol | Tujuan | Angka dari sumber yang sudah ada |
| --- | --- | --- |
| HRD · Verifikasi | `/head-office/verifikasi-pengajuan/?status=menunggu` | **Menunggu HRD**. Hitung pengajuan berstatus `Menunggu HRD` dari sumber verifikasi `daftarPengajuan` / `hrd_m2_daftar`. |
| Maintenance · Buka laporan | `/head-office/maintenance/` | **Perlu validasi**. Hitung laporan berstatus `Perlu validasi` seperti kartu Maintenance, dari `daftarMaintenance` / `hrd_daftar_maintenance`. |
| Logistik · Pantau rute | `/head-office/checkpoint/?tab=pantau` | **Catatan rute hari ini**. Dari `hrd_checkpoint_hari`, bagi jumlah outlet terjadwal yang punya catatan `Tiba` dengan jumlah outlet terjadwal, mengikuti kartu **Rute hari ini**. Pakai tanggal WIB dari sumber yang sama. Baca saja, tanpa memicu pengiriman antrean atau pencatatan Checkpoint. |
| Finance · Buka pembayaran | `/head-office/transfer-karyawan/?tab=kompensasi` | **Belum dibayar**. Hitung tagihan Kompensasi belum dibayar dari bacaan `hrd_p57_kompensasi` dengan periode WIB bawaan tab, termasuk tunggakan sesuai layar. Gunakan definisi status bayar layar tujuan dan hindari memanggil loader transfer yang juga mengambil data gaji. |

| Peran di aplikasi | Kartu aktif dan sumber angka yang boleh dipanggil di beranda | Pintasan **Akses lainnya** yang aktif |
| --- | --- | --- |
| Owner | Keempat kartu | Keenam pintasan |
| Manager | Keempat kartu | Semua kecuali Pengaturan Wallet |
| HRD | HRD | Beranda HRD, Data Karyawan, Periode gaji |
| Finance | Finance | Periode gaji, Pembayaran Supplier, Pembayaran karyawan |
| Logistik | Logistik | Semua terkunci. Tugas maintenance tetap tersedia lewat menu samping. |
| Inventory | Semua terkunci | Semua terkunci |
| Purchasing | Semua terkunci | Semua terkunci. Laporan Pembayaran tetap tersedia lewat menu samping. Jika P120 sudah masuk, pintasan Pembayaran Supplier hanya menuju Laporan, bukan Siap dibayar. |
| Crew / tanpa sesi | Beranda HO tetap mengikuti penolakan / pengalihan yang berlaku | Tidak berlaku |

- Periksa izin sebelum menjadwalkan permintaan atau memanaskan cache. Gunakan fungsi baca dengan sesi pengguna aktif dan cakupan yang sudah diizinkan. Jangan meminta sumber kartu terkunci, termasuk lewat prefetch atau permintaan gabungan, walau angkanya lalu disembunyikan. Hasil ringkasan yang dirender hanya agregat, tanpa rincian sumber. Bila sesi berubah atau berakhir, hapus hasil sebelumnya dan abaikan respons yang masih berjalan dari sesi lama.
- Angka `6`, `0`, `3 / 5`, dan `2` di mockup merupakan data sintetis. Saat memuat atau gagal, tampilkan status yang sesuai pada kartu yang diizinkan. Pertahankan tautan yang boleh dipakai dan bedakan kegagalan memuat, akses terkunci, dan angka `0` yang benar-benar dikembalikan oleh hasil hitung. Satu sumber yang gagal tidak menghalangi kartu lain.

## Skenario gagal sebelum dan lulus sesudah

- **Sebelum:** `/head-office/` menampilkan grid grup dan daftar tautan dari `areaPeran`, tanpa angka, kartu redup, atau alasan akses. HRD hanya melihat grup HRD di isi beranda. Inventory tidak mendapat kartu. **Sesudah:** Owner punya empat ringkasan dengan satu tombol langsung per kartu. HRD dan Inventory tetap melihat empat kartu dengan keadaan akses yang sesuai.
- **Sebelum:** Grup HRD untuk Finance dapat terlihat karena Periode gaji, dan grup Maintenance untuk Logistik karena Tugas maintenance. **Sesudah:** kartu HRD Finance dan kartu Maintenance Logistik terkunci karena tujuan kartu masing-masing tidak tersedia. Periode gaji Finance dan menu Tugas maintenance Logistik tetap dapat dibuka lewat jalur yang sah. Purchasing tidak memanggil ringkasan kompensasi walaupun memiliki Laporan Pembayaran.
- **Sesudah:** klik, sentuh, Tab, Shift+Tab, Enter, dan Spasi tidak membuka kontrol terkunci. Tautan langsung yang dilarang tetap ditolak. Rekaman permintaan jaringan dari awal render menunjukkan hanya sumber angka yang sesuai matriks. Pengujian pergantian sesi juga memastikan angka peran sebelumnya tidak muncul.

## Cara uji Owner

Gunakan akun uji dan data sintetis di Staging. Di laptop dan HP, buka pemilih ruang kerja → **Head Office** → **Dashboard Head Office**. Judul isi layar menjadi **Beranda Head Office**. Untuk mengganti peran, keluar lalu masuk dengan akun uji peran berikut.

1. **Owner.** Periksa empat kartu aktif. Klik **Verifikasi**, pastikan daftar terbuka dengan filter Menunggu HRD, lalu kembali. Ulangi untuk **Buka laporan** (Maintenance), **Pantau rute** (tab Pantau), dan **Buka pembayaran** (tab Kompensasi). Bandingkan masing-masing angka dengan layar tujuan pada data uji yang sama. Buka **Pengaturan Wallet** dari Akses lainnya dan cek keenam pintasan aktif.
2. **Manager.** Periksa empat kartu aktif. Klik salah satu kartu yang bisa dibuka. Di Akses lainnya, cek Pengaturan Wallet bergembok. Buka alamat `/head-office/pengaturan-wallet/` secara langsung dan pastikan akses ditolak.
3. **HRD.** Klik **Verifikasi** dan kembali. Tiga kartu lainnya menampilkan `—` dan **Tidak ada akses**. Ketuk salah satu tombol bergembok dan pastikan halaman tidak berpindah. Di laptop, tekan Tab dan Shift+Tab untuk memastikan fokus melewati semua tombol dan pintasan terkunci. Dengan pembaca layar, telusuri salah satu kartu terkunci untuk mendengar divisi dan alasan akses.
4. **Finance.** Klik **Buka pembayaran** dan cek tab Kompensasi. Kartu HRD bergembok, tetapi **Periode gaji** di Akses lainnya bisa dibuka. **Pengaturan Wallet** bergembok. Tempel `/head-office/verifikasi-pengajuan/?status=menunggu` dan cek penolakan.
5. **Logistik.** Klik **Pantau rute** dan cocokkan jumlah outlet tercatat dan total terjadwal dengan kartu Rute hari ini. Kembali, cek kartu Maintenance bergembok, lalu buka **Tugas maintenance** dari menu samping.
6. **Inventory dan Purchasing.** Buka Beranda HO dengan masing-masing akun dan periksa empat kartu terkunci. Dengan Purchasing, cek **Laporan Pembayaran** tetap tersedia via menu samping (setelah P120: Pembayaran Supplier → Laporan saja). Dengan akun **Crew**, tempel `/head-office/` dan pastikan akses ditolak. Ulangi pemeriksaan tampilan terang dan gelap untuk Owner dan satu peran terbatas, termasuk posisi gembok dan teks pada HP.

## Mockup

[File sumber HTML](../modul/ui/referensi-mockup/batch-17des/draf/mockup-beranda-ho.html) · [Catatan konsep final](../modul/ui/referensi-mockup/batch-17des/draf/mockup-beranda-ho-catatan.md)

[![Owner di laptop terang, empat kartu aktif](../modul/ui/referensi-mockup/batch-17des/draf/bukti/e-beranda-ho-owner-laptop-terang.png)](../modul/ui/referensi-mockup/batch-17des/draf/bukti/e-beranda-ho-owner-laptop-terang.png)

[![Owner di HP terang, empat kartu aktif dalam dua kolom](../modul/ui/referensi-mockup/batch-17des/draf/bukti/e-beranda-ho-owner-hp-terang.png)](../modul/ui/referensi-mockup/batch-17des/draf/bukti/e-beranda-ho-owner-hp-terang.png)

[![HRD di HP terang, satu kartu aktif dan tiga kartu bergembok](../modul/ui/referensi-mockup/batch-17des/draf/bukti/e-beranda-ho-hrd-hp-terang.png)](../modul/ui/referensi-mockup/batch-17des/draf/bukti/e-beranda-ho-hrd-hp-terang.png)

## Acuan kode dan pemakai

Baseline worktree sesuai `origin/main` `a4501505` saat penulisan.

| Acuan terverifikasi | Pemakaian dan dampak |
| --- | --- |
| `apps/web/app/head-office/page.tsx:7–43` | Halaman berubah. Grid saat ini memakai grup yang lolos filter, membuang Komunikasi, dan menautkan setiap item grup. `aria-disabled` lama hanya untuk tautan warisan tanpa alamat. |
| `apps/web/app/gaya/workspaces.ts:40–92,145–186` dan `apps/web/app/masuk/akses.tsx:17–29,45–56,322–366` | Sumber izin menu dan rute, masuk dari `/` atau setelah login, tautan langsung dan **Kembali ke Head Office**. Jaga `/head-office/` dan label navigasi **Dashboard Head Office** seperti mockup. |
| `apps/web/app/_kerangka/workspace-shell.tsx:165–173,208–211`, `apps/web/app/gaya/navigation.tsx:93,327`, `apps/web/app/gaya/menu-search.tsx:53`, `apps/web/app/gaya/workspace-shell.tsx:139` | Kerangka aktif, pindah ruang kerja, beranda di navigasi/pencarian dan breadcrumb. Isi beranda memakai judul baru. Periksa bahwa menu yang dulu muncul di grid tetap terjangkau lewat menu samping atau pencarian yang sesuai izinnya. |
| `apps/web/app/central-kitchen/page.tsx:44–66,172–186`, `apps/web/app/central-kitchen/beranda/kartu.tsx:11,28–49`, `apps/web/app/central-kitchen/_bersama/kartu-ringkas-hari-ini.tsx:11,84–108,152` | Acuan judul/tanggal, kisi, lencana, kartu angka dan angka tabular. Pakai ulang gaya yang sesuai dengan mockup HO. Jika mengubah komponen bersama, telusuri semua pemakai dan sertakan bukti tiap layar yang berubah. |
| `apps/web/app/head-office/verifikasi-pengajuan/page.tsx:78–102`, `apps/web/app/outlet/pengajuan-saya/data.ts:52`, `supabase/migrations/20261221009700_hrd_akses_pribadi_crew.sql:483–516` | Sumber HRD dan filter tujuan. Fungsi membatasi lingkup Finance pada kompensasi tertentu, sehingga izin fungsi itu sendiri tidak membenarkan angka Verifikasi untuk Finance. |
| `apps/web/app/head-office/maintenance/page.tsx:60–70`, `apps/web/app/head-office/maintenance/data.ts:21–25`, `supabase/migrations/20261221009100_hrd_akses_owner_alur4.sql:49–88` | Sumber Maintenance dan penjaga RPC Maintenance/Checkpoint. Logistik memiliki fungsi baca Maintenance untuk alurnya sendiri, sementara rute laporan Maintenance tetap tidak tersedia baginya. |
| `apps/web/app/head-office/checkpoint/layar.tsx:55–58,120–127,143–151` | Sumber Logistik, rumus dan pilihan awal tab Pantau. |
| `apps/web/app/head-office/transfer-karyawan/page.tsx:38,55–57,218–247,288–291`, `apps/web/app/head-office/transfer-karyawan/data.ts:99–104,119–125`, `supabase/migrations/20261220005711_hrd_kompensasi_aktif.sql:2–13,36–40` | Sumber Finance, status resmi dibayar, periode, tab dan peran yang diizinkan. |
| `docs/modul/hrd/PRD-M2.md:15,52`, `docs/modul/hrd/PRD-M3.md:22`, `docs/modul/finance/PRD.md` | Acuan alur tujuan. Pencarian PRD modul tidak menemukan spesifikasi isi `/head-office/` yang perlu diubah. Bukti HO terdahulu ada di `docs/modul/hrd/DEV-P88.md:107`, `docs/modul/hrd/QA-P21f.md:16`, serta `docs/modul/produksi-ck/DEV.md:74` dan `QA.md:149`. |

## Bukti dan aturan setelah di-Lock

- Perbarui `tests/area.spec.ts` untuk empat kartu dan pindahkan pengecekan daftar menu grup ke navigasi bila masih dibutuhkan. Perbarui `tests/p102-wallet-menu.spec.ts:59–68` untuk tombol Finance → Kompensasi dengan tetap menguji pengalihan alamat lama. Perbarui ekspektasi judul isi pada `tests/akses.spec.ts`, `tests/gaya.spec.ts`, `tests/p101-komponen-gaji.spec.ts`, `tests/p14u-maskot-logo.spec.ts`, `tests/p1d.spec.ts`, `tests/p21a-team-outlet.spec.ts`, `tests/p35-menu.spec.ts`, dan `tests/pratinjau-area.mjs` sambil mempertahankan pengecekan label navigasi.
- Tambah Playwright `tests/p124-beranda-ho.spec.ts` untuk matriks peran, angka dan nol yang sah, galat satu sumber, tujuan/query keempat tombol, enam pintasan, fokus dan nama/alasan yang terbaca. Pasang pengamatan permintaan sebelum navigasi, buktikan sumber kartu terkunci tidak pernah diminta, termasuk saat sesi berubah. Cek penolakan rute dan fungsi baca yang berlaku, termasuk Owner bisa memakai seluruh tujuan dan sumber. Gunakan pola sesi sintetis dan pemeriksaan Axe di `tests/area.spec.ts`. Jalankan regresi `tests/p21f-lonceng.spec.ts`, `tests/p35-lonceng.spec.ts`, `tests/p37-pengajuan.spec.ts`, `tests/p4-pembelian.spec.ts` dan `tests/p42-checkpoint.spec.ts` yang memakai Beranda HO untuk lonceng, penolakan, tautan kembali atau persiapan uji lain.
- Simpan tangkapan layar hasil implementasi di laptop 1280×720 dan HP 360×800 dalam tema terang dan gelap, per layar yang berubah, dengan Owner dan peran terbatas yang mewakili keadaan aktif/terkunci. Bandingkan judul, tanggal, kisi, lencana, angka, teks, tombol, keterbacaan, dan pintasan dengan mockup final dan Hub. Catat lulus, gagal, pengecualian izin nyata dan yang belum diuji. Bukti emulasi dicatat terpisah dari uji Owner di HP fisik.
- Dokumentasikan perubahan dan acuan di `docs/modul/ui/DEV-P124.md`. Tulis skenario, data sintetis, hasil, tangkapan, regresi dan tautan CI hijau pada SHA cabang yang diuji di `docs/modul/ui/QA-P124.md`. Owner adalah superadmin aplikasi. Periksa menu, tautan langsung, tombol, fungsi server, dan akses data untuk Owner serta pembatasan peran lain.
- Pakai data sintetis. Jangan muat data pribadi, alamat email, rahasia, kunci atau isi `.env` di bukti, berkas, atau log. Verifikasi identitas Git publik proyek (alamat noreply) sebelum commit dan push, serta periksa metadata commit baru sebelum push tanpa menampilkannya. Agent hanya commit dan push cabang tugasnya. Pengujian lokal atau Staging saja, tanpa menyentuh Production.

## Temuan penulis brief

- Simulasi mockup memakai izin per divisi dan memuat pilihan **Maintenance**. `packages/domain/src/peran.ts:1–10` tidak mendefinisikan peran itu. Finance memiliki Periode gaji tetapi tidak memiliki Verifikasi pengajuan atau Pengaturan Wallet. Logistik memiliki Tugas maintenance, bukan tujuan Buka laporan. Purchasing hanya memiliki Laporan Pembayaran di grup Finance. Matriks mengikuti menu dan data yang tersedia untuk tujuan spesifik. Peran dan izin aplikasi tidak mengikuti simulasi.
- Catatan mockup menyebut urutan/nama menu Finance dan laporan yang digabung. Baseline `apps/web/app/gaya/workspaces.ts:55–57,180–185` masih mendefinisikan Laporan Pembayaran dan Transfer karyawan. P124 menerapkan komposisi Beranda dan pintasannya. Perubahan menu divisi berada di luar lingkup, termasuk penghapusan jalur Laporan Pembayaran untuk Purchasing.
- Gambar lama `e-beranda-ho-konsep-2-*` berstatus usang. Tangkapan yang disematkan adalah acuan sintetis untuk konsep final. Perilaku implementasi dan uji interaksi di perangkat asli menunggu pelaksanaan.

## Batas kerja bersama

Ikuti `AGENTS.md`. Jangan sunting brief, PRD, aturan proyek atau STATUS. Laporkan koreksi dokumen tersebut di DEV kepada Orchestrator. Jangan menimpa perubahan tugas lain saat menyelaraskan cabang. Gunakan data sintetis lokal tanpa aksi eksternal nyata. Laporkan nomor CI final dengan SHA lewat laporan akhir, tanpa membuat commit baru hanya untuk mencatat CI.
