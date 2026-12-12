# QA P73 · Panel Monitoring

| Butir | Hasil dan bukti |
| --- | --- |
| 1. Status model | Lolos dengan data fiktif. Python menguji kuota habis tanpa bukti, cadangan terkonfirmasi, kuota pulih tetapi menunggu, kembali setelah balasan Sonnet, balasan gagal, sesi lain, data basi, reset tanpa pembacaan baru, serta Magpie tidak tersedia. |
| 2. Notifikasi | Lolos. Python memeriksa perpindahan status menghasilkan `BERUBAH` dan pemeriksaan ulang menghasilkan `TETAP`. Browser memeriksa ketiga keadaan simulasi, pesan belum diketahui, dan pemilih simulasi tersembunyi dalam bentuk data live tiruan. |
| 3. Kartu dan perkiraan | Lolos. Python menguji syarat data untuk kedua jenis perkiraan. Chrome dan WebKit mengukur kedua tepi tahap dan Tes CI terakhir pada 900, 1280, dan 1440 px dengan judul panjang, ETA kosong, dan status berbeda. Pada 360 px, kartu satu per baris tanpa gulir seluruh halaman. |
| 4. Rincian tes | Lolos. Penunjuk, fokus, dan ketukan diuji dalam slot yang sama. Enam label menghasilkan lima warna dan tetap dapat dibaca. |
| 5. Dokumen dan tabel | Lolos. Python memeriksa berkas Git biasa, kode persis, brief bersama, symlink, dan dokumen ambigu. Browser memeriksa tautan Antrean dan Tugas, pembukaan tab baru dengan respons GitHub tiruan, dokumen opsional yang hilang, Kode beku di layar sempit, Status kedua, dan pagination bersyarat. |

## Bukti uji

- **125 tes Python** lulus dengan data fiktif. Chrome dan WebKit **8 kombinasi** lulus di 360, 900, 1280, dan 1440 px.
- `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `pnpm build` lulus. Lint mencatat dua peringatan lama pada mockup HRD.
- Perbandingan dengan mockup di kiri dan hasil di kanan. [Kartu 360](qa-screenshot/p73/banding-kartu-360.png) · [Kartu 1440](qa-screenshot/p73/banding-kartu-1440.png) · [Tugas 360](qa-screenshot/p73/banding-tugas-360.png) · [Tugas 1440](qa-screenshot/p73/banding-tugas-1440.png).
- Skenario judul panjang dan ETA kosong. [Kartu 900](qa-screenshot/p73/kartu-900.png) · [Kartu 1280](qa-screenshot/p73/kartu-1280.png).

## Regresi flag CSV Magpie

Baris sukses dengan `error=false` dan `rejected=false` kini diterima. Tes CSV fiktif mereproduksi hasil `unknown` sebelum perbaikan dan lulus sesudahnya. Flag `true`, pesan galat, status HTTP gagal, dan balasan sesi lain tersaring. Setelah kuota pulih, status tetap menunggu sampai balasan Sonnet sukses dari sesi yang sama. Jam konfirmasi memakai balasan Sonnet sukses pertama setelah fallback walau ada balasan Sonnet yang lebih baru.

## Regresi atribusi sebelum keputusan Fallback 1

- Audit baca-saja menemukan `kind` kosong pada balasan biasa dan `auto_mode_check_inferred` serta `compact` pada panggilan internal. Kedua jenis internal juga muncul dengan UUID sesi yang sama dengan baris ber-`kind` kosong. Audit dilakukan dalam agregat Claude Code, tanpa menyimpan atau menampilkan data akun, UUID, atau baris asli.
- Pada baris Sol di agregat, `served_model` tercatat sebagai Sol, `provider` sebagai Codex, `sent_model` kosong, `handed_on=false`, dan `route_id` terisi. Bacaan provider Claude tidak menunjukkan target cadangan Sol. Sampel API riwayat baca-saja juga memuat pengenal rute, tanpa alasan pemilihannya. Bukti tersebut belum menunjukkan bahwa kebijakan cadangan memilih Sol untuk permintaan tersebut. Magpie membedakan kebijakan cadangan dari model yang dicatat menjawab. [Dokumentasi cadangan](https://usemagpie.ai/docs/subscriptions) · [Dokumentasi penggunaan](https://usemagpie.ai/docs/usage)
- Tes fiktif lulus untuk pemeriksa Sonnet yang tidak memberi konfirmasi pulih, pemeriksa model lain yang tidak menimpa bukti, pemadatan percakapan, jenis tidak dikenal atau hilang, dan sesi lain. Balasan Sol terbaru menampilkan model dan jamnya dengan rute belum terkonfirmasi. Balasan Sonnet sesudah rute tak terkonfirmasi memakai jamnya sendiri. Sonnet sukses sesudah Astra tetap memakai jam pemulihan pertama. Pemeriksa rutin mendeteksi perubahan ke status rute belum terkonfirmasi.

## Keputusan Fallback 1 · 12 Des

Owner menetapkan GPT-6.2-Sol sebagai Fallback 1 pada antarmuka Magpie. PM memverifikasi bahwa balasan sukses dengan Sonnet sebagai model yang diminta dilayani Sol pada sesi Orchestrator yang sama. Simulasi web dan uji regresi menggunakan data fiktif.

- Sol yang memenuhi filter menjadi cadangan terkonfirmasi. Kuota pulih menghasilkan status menunggu dan tetap menyebut Sol sebagai penjawab balasan terakhir. Balasan Sonnet sukses pertama sesudahnya menetapkan jam pemulihan, walaupun ada balasan Sonnet berikutnya.
- Riwayat Astra mempertahankan nama Astra pada status cadangan dan menunggu. Saat bukti valid berubah dari Astra ke Sol, pemeriksaan rutin menghasilkan `BERUBAH` meski keduanya berstatus cadangan. Balasan internal, baris dari sesi lain, dan bukti Sol yang basi atau bertentangan tersaring.
- Chrome dan WebKit menguji simulasi Sol, kuota pulih, dan kembali ke Sonnet pada 360 dan 1440 px. Sisi panel pada perbandingan kartu memakai Sol. Mockup acuan menyimpan contoh Astra.

## Regresi judul tabel pada 360 px

Chrome dan WebKit diuji dengan data contoh. Posisi awal ditetapkan ke `scrollLeft=0` dan diperiksa sebelum tangkapan. Pengukuran diulang setelah tabel digeser ke `scrollLeft=214`.

| Pengukuran baris P47 | Sebelum, awal dan digeser | Sesudah, awal dan digeser |
| --- | --- | --- |
| Lebar tautan Judul | 44 px | 221 px |
| Tinggi dan jumlah baris judul | 90 px, 5 baris | 18 px, 1 baris |
| Tinggi baris tabel | 155 px | 48 px |
| Posisi horizontal Kode | 26 px | 26 px |

Judul panjang fiktif tetap satu baris. Ketukan pertama menampilkan teks lengkap lewat tooltip P72. Ketukan kedua membuka brief di tab baru. Judul yang muat, Kode, Catatan pengerjaan, dan Hasil uji membuka dokumen dengan satu ketukan, menggunakan respons GitHub tiruan. Status tetap kedua dan hanya tabel yang bergeser.

- Chrome [awal](qa-screenshot/p73/tugas-awal-chromium-360.png) · [digeser](qa-screenshot/p73/tugas-geser-chromium-360.png)
- WebKit [awal](qa-screenshot/p73/tugas-awal-webkit-360.png) · [digeser](qa-screenshot/p73/tugas-geser-webkit-360.png)
- [Perbandingan mockup dan panel pada posisi awal](qa-screenshot/p73/banding-tugas-360.png)

Uji panel juga lulus di Chrome dan WebKit pada 360 dan 1280 px. Ulangi tes regresi judul dengan `node --test docs/brief/referensi-papan-tugas/tes_p73_judul.mjs`.

## Uji sesi nyata dan batas verifikasi

Untuk revisi sebelum keputusan Fallback 1, PM mengonfirmasi uji lokal sesi nyata untuk Astra dan Sol sebagai rute belum terkonfirmasi, serta CI [48948666448](https://github.com/iebtek/ssn-platform/actions/runs/48948666448) lulus pada revisi atribusi. Untuk keputusan terbaru, PM memverifikasi balasan Sol pada sesi nyata. Rangkaian kuota pulih sampai kembali ke Sonnet diuji dengan fixture. Tampilan GitHub asli dan iPhone fisik belum diuji. Playwright aplikasi dan Supabase lokal di luar kebutuhan uji panel ini.
