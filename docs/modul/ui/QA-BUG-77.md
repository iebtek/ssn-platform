# QA-BUG-77 · Popup detail Pengajuan saya

## Kriteria brief

| Kriteria | Hasil | Bukti |
|---|---|---|
| Kepala berisi judul, status berikon, dan X | Teruji sebagian | P127 menemukan dialog dari judulnya dan menguji X 36×36, fokus awal, Escape, dan pemulihan fokus. Ikon status masih perlu dibandingkan dengan mockup. |
| Rincian memakai pasangan label-nilai dan urutan yang diminta | Lulus di tes browser | P127, P40, dan P57 memeriksa urutan dan pasangan `dt`/`dd` untuk data skenario masing-masing. |
| Alasan pengaju berada di kotak muted | Teruji sebagian | P127 menemukan label Alasan pengaju. Warna kotak masih perlu dibandingkan dengan mockup. |
| Informasi pemeriksaan, catatan pemeriksa, dan Bukti terkelompok pada mode hanya-lihat | Teruji sebagian | P127 memeriksa judul info, nilai dari sistem, catatan, dan kelompok Bukti yang muncul bila ada isinya. Batas kotak masih perlu dibandingkan dengan mockup. |
| Mode keputusan mempertahankan isian dan kaki aksi | Teruji sebagian | P127 memeriksa isian `Catatan (opsional)`, tombol `Batal`, tombol `Setujui`, dan popup tertutup setelah Batal. Pemeriksaan visual dan alur Tolak masih tersisa. |
| Pemakai Pengajuan saya, Verifikasi pengajuan, dan Finance tercakup | Lulus di tes browser | P127 memeriksa Pengajuan saya dan Verifikasi pengajuan. P40 dan P57 memeriksa detail Kompensasi di Finance. |
| Hub diperbarui | Lulus | `docs/panduan/design-system/index.html` memuat pola popup dan tautan mockup BUG-77. |
| Tes P40 dan P57 memeriksa label serta nilai | Lulus di tes browser | P40/P57 memeriksa urutan `dt` dan `dd`, termasuk pasangan Yang tidak masuk dan Penerima. |

## Tes wajib

- `pnpm typecheck` lulus, 4 paket berhasil.
- `pnpm lint` lulus dengan 3 peringatan lama di dokumen mockup yang tidak terkait BUG-77.
- `pnpm test` lulus, 451 tes lulus dan 2 dilewati.
- `pnpm build` lulus, 75 rute berhasil dibuat.
- `pnpm test:e2e:cepat` di `SSN_JALUR=1` lulus 16/16 pada `p127-popup`, `p40-kompensasi-wallet`, dan `p57-transfer-karyawan`. Build khusus jalur 1 menyiapkan sesi lokal. Storage diperlukan agar P40 bisa mengunggah bukti pembayaran. Jalur C1 memakai data uji bawaan tiap skenario setelah seed umum terhenti karena pemeriksaan peran Purchasing.
- `pnpm jalur test --project=chromium-1280` pada tiga berkas yang sama lulus 13 tes. Tiga skenario Wallet P40 dikhususkan untuk profil HP dan dilewati.
- `git diff --check` lulus.

## CI 51058336950, percobaan 1

Chromium 1280 terhenti sebelum Playwright berjalan. Saat mengunduh `public.ecr.aws/supabase/edge-runtime:v1.79.5`, registry mengembalikan `toomanyrequests: Data limit exceeded`. Percobaan berikutnya ke endpoint token registry habis waktu. Tahap unggah juga gagal karena `blob-report/chromium-1280.zip` belum terbentuk.

## Tangkapan dan perbandingan mockup

Tangkapan dan perbandingan visual masih tersisa untuk Pengajuan saya, Verifikasi pengajuan, dan Finance pada 1280×720, 360×800, dan 360×520, tema terang dan gelap. Tangkapan yang memuat blok info ditunda sesuai arahan PM.

Perbandingan visual yang akan dipakai mengacu pada [mockup popup BUG-77](referensi-mockup/batch-22des/bug-77/mockup-popup-pengajuan.html), [Kompensasi laptop](referensi-mockup/batch-22des/bug-77/bukti/aplikasi-asli/usulan-kompensasi-menunggu-1280-terang.png), [Banding HP](referensi-mockup/batch-22des/bug-77/bukti/aplikasi-asli/usulan-banding-satu-bukti-360-terang.png), dan [Verifikasi keputusan](referensi-mockup/batch-22des/bug-77/bukti/aplikasi-asli/usulan-verifikasi-keputusan-1280-terang.png).

## Belum terbukti

Perbandingan visual tiga pemakai, tema gelap, dan gulir isi panjang masih perlu diverifikasi. Hasil CI Chromium 1280 menunggu percobaan berikutnya. Judul blok info sementara `Informasi pemeriksaan` menunggu keputusan Owner.
