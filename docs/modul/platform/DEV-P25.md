# DEV P25 — Ringkasan kerja PM

Jalankan dari direktori `alat-pm/`.

- `./ringkas-ci.sh 48041575558` mengambil percobaan terbaru menurut GitHub. Untuk contoh di bawah, data dibekukan pada percobaan 4. CI hijau memakai satu baris dan tidak mengunduh log. CI berjalan menambah satu baris berisi job aktif. CI gagal menampilkan paling banyak 30 baris dan setiap baris galat dipotong menjadi 200 karakter.
- `./cek-pm.sh` menulis jam WIB ke `/tmp/ssn-pantau/pm-cek.txt` dan menyimpan pembandingnya di `cek-pm-p25.json`. `BERUBAH` muncul pada pemeriksaan pertama atau bila isi berbeda. Jam pemeriksaan dikecualikan dari perbandingan. Status agent memakai aturan P21h. Origin dibaca sekaligus untuk semua cabang aktif.
- `./ringkas-diff.sh codex/p21l` menghitung perubahan sejak titik pangkal bersama dengan `origin/main`. Untuk membuka satu bagian, pakai `./ringkas-diff.sh codex/p21l --isi tests`. Skrip mengutamakan cabang yang sudah dipush dan memakai ref lokal jika belum tersedia. Statistik mencakup semua berkas. Daftar baca melewati artefak dan dokumen biasa.

Alat terpasang lokal. Versi pemantau sebelumnya disimpan di `pantau_agent.py.bak-p25`. Ringkasan memakai kembali pembacaan job, galat, agent, dan CI dari P21h, termasuk fungsi yang dipakai LaunchAgent.

## Contoh keluaran

```text
CI 48041575558 · codex/p21k · failure · 56356073b648 · 21m49s · percobaan 4
- check / Uji browser sesuai profil dan cakupan
  [chromium-1280] tests/p9z-bahan-bisa-dijual.spec.ts:51:1 · P9z · tanda tersimpan dan bahan aktif muncul di dua katalog Outlet · flaky: tidak tercatat · Error: expect(locator).toBeChecked() failed
  [webkit-360] tests/p11l-alur-satu-hari.spec.ts:19:32 · P11l · PO sampai penjualan satu hari, saldo dan modal konsisten antarmenu · flaky: lulus saat ulang · Error: expect(locator).toBeVisible() failed
```

```text
C#1 Siaga · — · SIAGA · origin — · laporan —
C#2 Perbaiki tes · codex/uji · TANYA · origin aaaaaaaaaaaa · laporan baru
C#3 Siaga · — · SIAGA · origin — · laporan —
CI berjalan · main in_progress #22/1
CI terakhir · codex/uji success #21/1
BERUBAH
```

```text
Diff codex/p21l terhadap origin/main · 4 berkas · +53 −5
apps · 0 berkas · +0 −0
supabase · 0 berkas · +0 −0
packages · 0 berkas · +0 −0
tests · 2 berkas · +31 −5
docs · 2 berkas · +22 −0
lainnya · 0 berkas · +0 −0
Berkas untuk dibaca PM
tests/p11l-alur-satu-hari.spec.ts
tests/p9z-bahan-bisa-dijual.spec.ts
```

## Ukuran contoh historis

| Sampel | Sebelum | Sesudah | Pengurangan |
| --- | ---: | ---: | ---: |
| CI P21k `48041575558` percobaan 4, keluaran `gh run view --log-failed` | 65.035 karakter | 525 karakter | 99,2% |
| Diff P21l `1c5c7c0`, dibandingkan dengan main saat cabang dibuat | 6.224 karakter | 308 karakter | 95,1% |

Ukuran menghitung karakter teks termasuk pergantian baris. Pengukuran replay memakai data CI historis serta dua ref Git yang dibekukan di repo sementara. Status flaky dicatat jika ringkasan Playwright mencantumkan bahwa tes lulus pada pengulangan. Durasi CI memakai waktu mulai dan pembaruan terakhir dari GitHub.

## Format laporan agent

```text
Hasil: selesai | bertanya | gagal
Commit: cabang dan SHA, atau —
Berubah: layar atau berkas utama
Tes: jumlah lulus atau gagal
Sisa untuk PM: yang perlu diperiksa atau diputuskan
Pertanyaan: nomor, opsi, dan rekomendasi bila ada
```

Maksimal 15 baris di `/tmp/ssn-pantau/laporan-C<n>.txt`. Rincian ada di DEV/QA.

Brief meminta aturan ini masuk `AGENTS.md`, sedangkan bagian **Boleh diedit** di berkas itu mengecualikan `AGENTS.md`. Format di atas siap disalin PM. P25 sendiri mengikuti format itu di laporan C#2.
