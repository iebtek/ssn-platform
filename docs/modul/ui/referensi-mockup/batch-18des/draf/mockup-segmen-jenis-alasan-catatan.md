# Draf spesifikasi · Segmen Jenis dan Alasan

**Usulan untuk Hub, bukan aturan aktif.** Acuan `origin/main` pada `2550aa2d`: `docs/panduan/design-system/index.html#toggle-group`, `packages/ui/src/components/toggle-group.tsx`, `packages/ui/src/theme.css`, dan `apps/web/app/outlet/pengajuan-saya/formulir.tsx`.

## Perbedaan dari Hub P123

Saat ini `ToggleGroupItem` membalik pasangan `foreground/background` pada semua opsi terpilih, termasuk kartu Jenis. Usulan memisahkan **kartu pilihan** berjudul/deskripsi dan **segmen kecil** dengan label singkat. Ketiga opsi kartu mengikuti tinggi opsi paling panjang, tanpa memotong deskripsi. Bukan tab untuk berpindah tampilan. Contoh Jenis dan Alasan ditampilkan bersama untuk perbandingan; di Perizinan, Alasan tetap khusus pilihan Tidak masuk.

- **A (rekomendasi):** kartu: rona `primary` 6%, garis dan tanda centang `action-primary`, judul `foreground`; segmen: `foreground`/`background` terbalik dari kontrol lain, jadi hitam di tema terang dan terang di tema gelap. Tambahan bentuk: rel `muted`, jarak antar opsi, dan tanda centang.
- **B:** kartu: latar asli dengan garis dan judul `action-primary`; segmen: latar rona `primary` 10% + garis aksen. Tidak ada bidang hitam solid.
- **C:** kartu: latar `muted` dengan penanda sisi merah bata; segmen: latar asli dengan garis bawah `foreground`. Tidak ada bidang hitam solid.
- Pilihan terbaca dari warna **dan** tanda centang; terkunci tetap terbaca, tidak dipudarkan dengan opacity, dan berlabel Terkunci. Gunakan `ToggleGroup`/`ToggleGroupItem` sebagai dasar perilaku, bukan mengganti tab garis bawah. Baseline, hover, fokus papan ketik, keterangan dua baris, dan terkunci tersedia di draf.

## Usulan ukuran baku / hasil ukur

| Unsur | Kartu Jenis | Segmen kecil |
|---|---|---|
| Tinggi | Minimal 72 px; terukur **76 px ketiga opsi** pada 1280 dan 360 | **36 px** opsi; **44 px** termasuk rel |
| Lebar dalam draf A | 238 px per kartu laptop; 294 px di HP | Rel 179 px; opsi Sakit 74 px, Izin pribadi 94 px |
| Radius | 8 px | Opsi 6 px, rel 8 px |
| Padding | 10 px tegak, 12 px mendatar | Opsi 0 × 12 px, rel 3 px |
| Font/ikon | Judul 14/20 px, keterangan 12/16 px; penanda 16 px | Teks 13/18 px; ikon 12 px |
| Jarak | Antar kartu 8 px, penanda–isi 8 px, judul–keterangan 2 px | Antar opsi 4 px, ikon–teks 4 px |
| Garis | 1 px dasar; A/B 2 px visual saat terpilih; C garis 1 px + penanda sisi 4 px | Garis rel 1 px; B garis opsi aktif 1 px; C garis 1 px dan bawah 2 px |
| Fokus | Outline 2 px, offset 2 px | Outline 2 px, offset 2 px |

## Kontras teks hasil render

Nilai adalah rasio luminans WCAG (x:1) dari warna teks dan latar terdekat yang dihitung Chromium; deskripsi/keterangan ikut dihitung. Setiap sel **terang / gelap**; untuk terkunci diambil nilai terendah di kumpulan kartu dan segmen. Patokan teks ukuran biasa 4,50:1.

| Konsep | Kartu terpilih judul / keterangan (terang; gelap) | Kartu biasa judul / keterangan (terang; gelap) | Segmen terpilih | Segmen biasa | Terkunci, min. |
|---|---|---|---|---|---|
| A | 17,92 / 5,20; 18,56 / 7,68 | 19,80 / 5,74; 18,97 / 7,85 | 19,80 / 18,97 | 18,16 / 15,79 | 5,27 / 6,53 |
| B | 5,88 / 5,74; 7,36 / 7,85 | 19,80 / 5,74; 18,97 / 7,85 | 16,64 / 18,11 | 18,16 / 15,79 | 5,27 / 6,53 |
| C | 18,16 / 5,27; 15,79 / 6,53 | 19,80 / 5,74; 18,97 / 7,85 | 19,80 / 18,97 | 18,16 / 15,79 | 5,27 / 6,53 |

Contoh hover terang tergelap: keterangan kartu 5,20:1; gelap 6,53:1. Hasil ini bukan audit aksesibilitas seluruh aplikasi dan bukan rasio semua garis/batas komponen.

## Pemakai yang perlu ditinjau bila varian kecil diganti

Diperagakan dengan A: **Faktur Pembelian › Pengambilan barang** (Otomatis/Manual) dan **Absen pulang cepat** (Sakit/Izin). Yang lain teridentifikasi dari pemakaian `ToggleGroupItem`: Jadwal › Pakai pola contoh, Ambil barang › Alasan, Laporan Checkpoint, Tunjangan, Dokumen › Berlaku untuk, Supplier › Termin pembayaran, Maintenance › Pelaksana, Seblak Berkah › Pengaturan, serta Jenis/Alasan dan pilihan Banding di formulir Perizinan. Pisahkan varian besar dan kecil, lalu periksa pemakai tersebut; hindari mengganti kelas aktif global tanpa menandai varian yang dituju.

**Bukti:** `bukti/segmen-{pilihan,hover-fokus,terkunci}-*`, Chromium 1280×720 dan HP 360×800, terang/gelap. PNG hover/fokus menahan keadaan visual untuk membandingkan tiga konsep; fungsi panah, fokus, atribut terpilih dan tinggi yang sama juga dicek pada opsi interaktif. Belum diuji di HP asli, Staging, pembaca layar, atau semua halaman pemakai.
