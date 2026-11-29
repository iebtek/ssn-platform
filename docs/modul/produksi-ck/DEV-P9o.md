# DEV P9o — Isian angka satu pintu

Mode `ketat` pada `InputAngka` masih mengizinkan spasi di awal/akhir karena pemformat memangkas spasi, dan menerima tanda minus untuk pemakai yang memang boleh memasukkan angka negatif. Opsi `nonNegatif` memeriksa teks mentah sebelum pemformatan untuk isian Acuan dan tanggal bulanan opname. Pemakai yang memerlukan tanda minus atau awalan Rp tetap memakai aturan yang sama.

Pembungkus `Angka` mengikuti `rencana-produksi/tampilan.tsx:44` untuk penggunaan `InputAngka` yang ketat dan `bahan-baku/angka.tsx:44–55` untuk validasi isian dengan `setCustomValidity`. Isian kosong menampilkan petunjuk “Isi angka”, dan keadaan tidak sah ditandai dengan garis galat serta pesan yang dapat dibaca pembaca layar. Batas tiga desimal mengikuti pemrosesan sebelumnya. Koma yang baru diketik tetap terlihat sambil perhitungan memakai bagian angkanya. Kelas lebar, posisi satuan, dan tata letak tetap mengikuti form semula.

| Isian | Lokasi pemanggil | Sebelum → sesudah |
| --- | --- | --- |
| Acuan Produksi — Takaran, Biaya tambahan, Hasil standar, Toleransi waste, Isi kemasan | `acuan-produksi/detail.tsx:156,169,177,183,198` | `Angka` dengan `Input` mentah → `Angka` dengan `InputAngka` |
| Acuan Packing — Jumlah bahan | `acuan-packing/page.tsx:196` | Pembungkus `Angka` yang sama ikut dialihkan |
| Bahan Baku — Tanggal bulanan di dialog Frekuensi opname | `bahan-baku/jadwal.tsx:147` | `Input type="number"` → `InputAngka` bilangan bulat; rentang 1–31 tetap diperiksa sebelum Terapkan |

Tes penjaga dijalankan oleh `pnpm test` melalui paket `@ssn/web`. Tes membaca struktur TSX untuk mencari atribut angka bawaan dan pemanggilan langsung `parseNonNegativeNumber` di `onChange`. Pengecualian hanya lokasi komponen `InputAngka` itu sendiri. Isian telepon ditemukan dalam audit dan tetap memakai `type="tel"` karena menyimpan teks kontak.

## Sisa untuk PM

Pencarian isian angka di seluruh Central Kitchen tidak menemukan pemakai lain yang harus dialihkan.
