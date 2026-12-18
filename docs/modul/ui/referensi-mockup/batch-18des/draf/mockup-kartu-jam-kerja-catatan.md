# Draf spesifikasi · Kartu jam kerja hari ini

**Acuan:** `origin/main` pada `2550aa2d`; `docs/panduan/desain-kartu-ringkasan.md`, contoh `docs/panduan/referensi-kartu/desain-kartu-ringkasan.html`, `KartuRingkasHariIni` dan `KartuJamKerja` di `_hrd/absensi/depan.tsx`.

- **Sebelum:** di laptop, slot aksi berada pada baris kepala kartu, sedangkan lencana dan skala di bawahnya. Di HP, aksi sudah berada di bawah isi. Ini rekonstruksi HTML dari penempatan dalam kode, bukan tangkapan aplikasi.
- **A (rekomendasi):** pusat tombol rata dengan pusat vertikal semua isi kartu, konsisten di kelima keadaan. Pada HP, tombol memenuhi lebar isi setelah jadwal, lencana, skala, atau catatan yang relevan.
- **B:** pusat tombol sejajar lencana, termasuk lencana netral; bila tidak ada lencana, sejajar kepala jadwal. Posisi berubah ketika lencana menghilang. Pada HP, susunan mengikuti A.
- Draf menunjukkan jadwal normal sebelum/sesudah masuk, libur tanpa lencana, libur + Masuk 13.05, dan Belum diatur dengan Absen masuk nonaktif. Acuan saat ini punya lencana **Belum absen** saat libur sebelum masuk; A/B menampilkan keadaan tanpa lencana sesuai brief. Catatan konsekuensi absen saat libur tetap ada.

## Komponen acuan dan bagian yang berbeda dari Hub

`KartuRingkasHariIni` tanpa tab memakai gradasi bawah `primary/7`, radius kartu, `shadow-md`, kepala ikon 14 px dan nilai 26 px. `Status` menentukan pil/ikon; aksi absensi tetap primer 44 px. Skala jam menggantikan bilah ringkasan generik seperti di layar Crew saat ini. Tidak ada rincian yang perlu dilipat.

**Perbedaan usulan:** posisi tengah seluruh isi (A) atau sejajar lencana (B) merupakan opsi khusus kartu jam kerja, bukan perubahan bawaan seluruh ringkasan. Pada pembanding laptop, A/B menyisakan lajur kanan untuk aksi: skala berada di lajur isi, dan pesan saat libur pindah dari bawah tombol ke isi. HP mempertahankan tombol di bawah. Slot aksi khusus dapat ditambahkan lewat `KartuRingkasHariIni` atau pemanggil di `depan.tsx`; uji semua pemakai sebelum mengganti default bersama.

## Ukuran draf terukur di Chromium

| Elemen | Laptop 1280 | HP 360 | Radius / padding / jarak |
|---|---:|---:|---|
| Kartu A · Jadwal normal | 357 × 172 px | 328 × 224 px | 12 px / 14 px tegak, 16 px mendatar; jarak baris 8 px |
| Kartu A · Libur + Masuk 13.05 | 357 × 114 px | 328 × 158 px | Sama |
| Tombol primer | 137–138 × 44 px pada A | 296 × 44 px | 6 px / 12 px mendatar; ikon 16, teks 14, jarak 6 px |
| Judul dan nilai | 19 px dan 26 px tinggi | Sama | Judul 13 px; nilai 26 px; jarak 4 px |
| Lencana status | Tinggi 20 px | Tinggi 20 px | 999 px / 2 px tegak, 8 px mendatar; teks/ikon 12 px |
| Skala normal (sebelum) | 325 × 57 px | 296 × 57 px | Jalur 4 px, penanda 2 × 16 px, inset 8 px, angka 12 px |
| Selisih pusat tombol A vs. pusat kartu | 0 px dibulatkan, semua keadaan | Tidak berlaku: tombol di bawah isi | Cincin fokus 2 px, offset 2 px |
| Selisih pusat tombol B vs. pusat lencana | 1 px dibulatkan, jika ada lencana | Tidak berlaku | — |

**Bukti:** `bukti/kartu-jam-kerja-{semua,libur-fokus,hub}-*`; Chromium 1280×720, HP 360×800, terang/gelap. Bukti Hub menempatkan potongan kepala kartu tanpa tab dari acuan dan draf A di kanvas yang sama (berdampingan di laptop, bertumpuk di HP). Jam kerja memang tidak punya keadaan lipat/buka; tidak dibuat contoh palsu. Belum diuji di HP asli, Staging, alur absen nyata, atau pada semua pemakai komponen bersama.
