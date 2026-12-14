# DEV P92 · Baca Periode gaji

Owner memberi LOCK P92 pada 14 Desember 2026. PM mengonfirmasi status Draf di brief tertinggal. Profil dimulai dari `e6853424` di jalur lokal C#1.

## 1 · Profil sebelum perubahan

Fixture sintetis memuat 60 Crew, 6 Outlet, 31 hari, dan 3.720 kejadian dalam satu bulan. Edge lokal memakai jalur layar Periode gaji dengan `cekRevisi: true`. PostgreSQL mencatat jumlah panggilan dan waktu fungsi pada pengukuran terpisah. Profil ini memakai tiga permintaan HTTP per kondisi untuk menemukan bagian terlama. Benchmark pembanding memakai dua pemanasan dan tujuh sampel.

| Kondisi | SQL total | Fungsi terlama | Edge HTTP | Panggilan sumber per Baca |
| --- | ---: | --- | ---: | ---: |
| Terbuka, tanpa slip | 4.432,7 ms | `p54_masukan` 4.410,2 ms | 4.217–4.796 ms | 1 |
| Terbuka, dengan slip | 4.486,0 ms | `p54_masukan` 4.463,7 ms per panggilan | 8.413–8.597 ms | 2 |
| Tertutup, tanpa slip | 860,6 ms | `p89_temuan_rekap` 855,9 ms | 820–832 ms | 0 |
| Tertutup, dengan slip | 861,9 ms | `p89_temuan_rekap` 855,8 ms | 825–842 ms | 0 |

Pada Baca terbuka tanpa slip, `p48_hari` tercatat 5.580 panggilan selama 2.884 ms. Di dalamnya, `p48_sebab` dievaluasi 16.740 kali selama 2.234 ms. Angka fungsi bertingkat sudah termasuk waktu fungsi yang dipanggilnya. Pemeriksaan tanda sendiri sekitar 5,5 ms dan overlay 0,8 ms. Pada Baca dengan slip, tiga permintaan memanggil `p54_masukan` enam kali. Panggilan kedua muncul saat database memvalidasi revisi slip. Waktu SQL di tabel itu mengukur RPC baca pertama, sedangkan HTTP mencakup keduanya.
