# P99 · Checkpoint dua kolom, warna status Beranda HRD, dan keadaan kosong di tengah (cabang `codex/p99`)

**Tujuan:** tiga perapian tampilan yang sudah diputuskan Owner: Checkpoint sesuai mockup yang disetujui, ikon status Beranda HRD mengikuti keadaan (angka 0 berarti hijau), dan keadaan kosong rata tengah di tabel di semua menu lewat komponen bersama beserta design hub.

**Keputusan Owner (16 Des 2026):** LOCK P99 (balasan Owner "LOCK P97 P98 P99"), Q5 A (Checkpoint: Catat tiba kiri, Rute hari ini kanan, "Catat di luar jadwal" dipindah, form dirapikan), Q1 A (warna status Beranda HRD), keadaan kosong di tengah lewat komponen bersama + design hub diperbarui di tugas yang sama (diputuskan Orchestrator, disampaikan ke Owner), mockup Checkpoint disetujui ("mockup sudah sesuai"). Agent Codex effort **medium**, satu agent, cabang `codex/p99`, satu commit per butir, satu CI.

## Butir (urut, satu commit per butir)

### 1. Checkpoint sesuai mockup (`apps/web/app/head-office/checkpoint/layar.tsx`)

Ikuti mockup yang disetujui (bagian **Mockup**; sumber HTML disertakan). Ringkasnya:

- Di laptop, bagian **Catat tiba di kiri** dan **Rute hari ini di kanan** (dua kolom). Di HP: Catat tiba dulu, lalu Rute hari ini bertumpuk.
- Tombol **"Catat di luar jadwal"** pindah ke **kanan atas judul bagian "Antar ke outlet"**, terpisah dari form Catat tiba (sekarang tampak seperti bagian form). Alur Catat di luar jadwal (alasan lokasi, keterangan wajib, kirim, Pantau) tetap berfungsi.
- Form Catat tiba dirapikan memakai komponen dan jarak design hub: judul kartu, Outlet tujuan, batas tiba beserta pil status, kotak Foto tiba, Keterangan (tidak wajib), petunjuk, dan tombol Catat tiba.
- Progres rute (Rute hari ini) di Catat dan Pantau memakai **daftar tujuan bernomor** seperti mockup, di laptop dan HP, **bukan tabel** (keputusan Owner 15 Des). **Ambil barang tetap memakai tabel.**
- **Perilaku tidak berubah:** isian, validasi, antrean (offline), GPS, unggah foto, hak peran, dan pesan sama seperti sekarang. Jangan menambah atau menghapus fitur. Perubahan P91/P94/P96 pada `layar.tsx` (kunci kirim antrean, `segarkan`) harus tetap utuh; tes P91 harus tetap lulus.

### 2. Warna ikon status Beranda HRD (`apps/web/app/head-office/dashboard-hrd/page.tsx`, `apps/web/app/central-kitchen/beranda/kartu.tsx`)

Aturan warna dan ikon (Q1 A):

| Keadaan | Warna | Ikon |
|---|---|---|
| Angka 0 (tidak ada tindakan) | hijau | centang |
| Menunggu (angka > 0) | kuning | jam |
| Bermasalah | merah | ikon peringatan yang sudah dipakai |
| Direncanakan / berubah | biru, seperti sekarang | seperti sekarang |

- Tidak semua kartu boleh kuning: kartu yang angkanya 0 harus hijau. Warna harus mengikuti angka, bukan tetap.
- Tentukan di `DEV-P99.md` **tabel pemetaan**: tiap kartu/status di Beranda HRD termasuk keadaan yang mana, berdasarkan kode. Bila ada kartu yang pemetaannya meragukan, tulis dan jangan menebak; tanya Orchestrator di jawaban akhir.
- Catatan: butir BUG-50/P89 pernah menulis "Label Periksa foto tetap kuning". Keputusan Owner 16 Des (Q1 A) menjadikan angka 0 hijau; untuk Periksa foto, **angka > 0 tetap kuning** dan **angka 0 hijau**. Laporkan di `DEV-P99.md` bila pemetaan ini bentrok dengan tes atau aturan lain.
- Warna dicocokkan dengan `packages/ui/src/theme.css` dan kelas komponen aktif (terang dan gelap), bukan perkiraan dari gambar. Verifikasi warna terhitung latar, kartu, ikon, dan teks status.
- Tes yang gagal sebelum perbaikan dan lulus sesudahnya (kartu angka 0 hijau/centang; angka > 0 kuning/jam).

### 3. Keadaan kosong di tengah tabel + design hub

Komponen bersama: `IsiTabelKosong` di `apps/web/app/central-kitchen/_bersama/tabel.tsx` (dipakai `TabelCK` lewat prop `kosong` dan `DaftarInduk` di `induk.tsx`), plus layar tersendiri `apps/web/app/outlet/payslip-saya/page.tsx` yang punya keadaan kosong sendiri. Owner melihat ilustrasi keadaan kosong di sebuah tabel tidak berada di tengah area tabel.

- **Inventarisasi semua pemakai** keadaan kosong (TabelCK, DaftarInduk, tab, rincian, dialog, kartu terbuka, layar tersendiri) beserta layar penggunanya dan peran relevan; tulis daftarnya di `DEV-P99.md`.
- Reproduksi dengan data sintetis kasus yang tidak di tengah (laptop 1280×720 dan HP 360, dengan dan tanpa pagination/filter/kolom lebar/tabel melebar). Cari penyebabnya di komponen bersama, **perbaiki di komponen bersama** (bukan per layar), dan buat layar tersendiri memakai komponen yang sama bila memungkinkan.
- Hasil yang diminta: ilustrasi dan teks keadaan kosong rata tengah (horizontal dan wajar secara vertikal) di area tabel pada semua layar pemakai, tanpa terpotong atau bergeser saat tabel melebar ke samping di HP.
- **Perbarui design hub** `docs/panduan/design-system/` di tugas yang sama: tambah bagian **Keadaan kosong** (ilustrasi, judul, catatan, varian dengan tombol, varian "Tidak ada hasil yang cocok" dengan tombol hapus pencarian dan filter, aturan rata tengah, contoh laptop dan HP).
- **Bukti per layar** (aturan bukti pagination lintas menu): untuk setiap pemakai di inventaris, tangkapan laptop 1280×720 dan HP 360 pada keadaan kosong; pada tabel berpagination juga di ambang, di atas ambang dan panjang (25/26/117) agar terbukti keadaan kosong tidak mengubah tata letak isi. Catat **lulus/gagal/belum diuji + alasan** per layar di `QA-P99.md`; jangan menyatakan semua aman bila belum lengkap. Wajib tes otomatis yang gagal pada contoh sebelum perbaikan dan lulus sesudahnya.
- Lapor kerusakan (tugas P97) memakai komponen ini; **jangan mengubah halaman Lapor kerusakan** di cabang ini.

## Wilayah berkas

`apps/web/app/head-office/checkpoint/layar.tsx` (dan berkas Checkpoint terkait), `apps/web/app/head-office/dashboard-hrd/page.tsx`, `apps/web/app/central-kitchen/beranda/kartu.tsx`, `apps/web/app/central-kitchen/_bersama/tabel.tsx`, `induk.tsx`, `apps/web/app/outlet/payslip-saya/page.tsx`, `docs/panduan/design-system/`, tes unit/Playwright terkait, `docs/modul/hrd/DEV-P99.md`, `docs/modul/hrd/QA-P99.md`.

## Di luar lingkup

Mengubah aturan angka atau data Beranda HRD; mengubah fungsi, migrasi atau database; menambah fitur Checkpoint; mengubah halaman Lapor kerusakan (P97); mengubah menu Crew; menyentuh Production, Staging atau data.

## Dependensi

Tidak ada. P91, P94 dan P96 (perubahan `layar.tsx`) sudah di `main`. Butir 3 mengubah komponen bersama, jadi bukti per layar wajib.

## Cara uji Owner

1. Head Office → Checkpoint (Catat): di laptop Catat tiba di kiri, Rute hari ini di kanan; tombol "Catat di luar jadwal" di kanan atas judul bagian; catat satu kedatangan dan satu di luar jadwal. Di HP: Catat tiba dulu, Rute hari ini di bawahnya.
2. Beranda HRD: angka 0 berwarna hijau dengan centang; angka > 0 kuning dengan jam; bermasalah merah.
3. Buka beberapa tabel kosong (mis. Lapor kerusakan tanpa laporan, filter tanpa hasil) di laptop dan HP: ilustrasi di tengah area tabel.

## Mockup

Disetujui Owner 16 Des 2026 (untuk butir 1). Data contoh fiktif.

[![Checkpoint Catat laptop terang](../modul/hrd/referensi-mockup/p99/checkpoint-catat-laptop-terang.png)](../modul/hrd/referensi-mockup/p99/checkpoint-catat-laptop-terang.png)
[![Checkpoint Catat HP terang](../modul/hrd/referensi-mockup/p99/checkpoint-catat-hp-terang.png)](../modul/hrd/referensi-mockup/p99/checkpoint-catat-hp-terang.png)
[![Checkpoint di luar jadwal laptop terang](../modul/hrd/referensi-mockup/p99/checkpoint-luar-laptop-terang.png)](../modul/hrd/referensi-mockup/p99/checkpoint-luar-laptop-terang.png)
[![Checkpoint Pantau laptop terang](../modul/hrd/referensi-mockup/p99/checkpoint-pantau-laptop-terang.png)](../modul/hrd/referensi-mockup/p99/checkpoint-pantau-laptop-terang.png)
[![Checkpoint rute HP terang](../modul/hrd/referensi-mockup/p99/checkpoint-rute-hp-terang.png)](../modul/hrd/referensi-mockup/p99/checkpoint-rute-hp-terang.png)

Versi gelap dan HP lain ada di folder yang sama (`checkpoint-*.png`). Bagian di luar contoh Hub mengikuti kode aktif (kalender Periode di Pantau, pemilih foto, BuktiLogistik); kode aktif yang menang bila beda.

**File sumber HTML:** [checkpoint.html](../modul/hrd/referensi-mockup/p99/checkpoint.html) (GitHub hanya menampilkan kode sumbernya; unduh untuk melihat).

Butir 2 dan 3 tidak memakai mockup baru: butir 2 mengikuti tabel aturan di atas, butir 3 mengikuti hub yang diperbarui.

## Selesai bila

Tiga butir dikerjakan, tes yang gagal-lalu-lulus ada, pembanding per bagian terhadap mockup Checkpoint ditulis di QA-P99 (daftar beda), bukti per layar keadaan kosong lengkap atau ditandai belum diuji dengan alasan, design hub diperbarui, DEV-P99 dan QA-P99 terisi (pisahkan terbukti dari belum), CI cabang hijau, di-push ke `codex/p99`. Karena menyentuh `apps/`, Orchestrator meminta peninjau kedua sebelum gabung.
