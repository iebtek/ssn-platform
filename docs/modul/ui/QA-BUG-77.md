# QA-BUG-77 · Popup detail Pengajuan saya

## Kriteria brief

| Kriteria | Hasil | Bukti |
|---|---|---|
| Kepala berisi judul, status berikon, dan X | Belum terbukti lewat browser | Implementasi ada di `DetailPengajuan`. E2E berhenti di halaman masuk karena sesi QA lokal tidak tersedia di halaman aplikasi. |
| Rincian memakai pasangan label-nilai dan urutan yang diminta | Teruji statis | TypeScript dan build lulus. Tes memeriksa semua `dt` lalu `dd` secara berurutan di P127, P40, dan P57. |
| Alasan pengaju berada di kotak muted | Terbukti lewat build | Implementasi ada di `DetailPengajuan`. Tangkapan browser belum tersedia. |
| Informasi pemeriksaan, catatan pemeriksa, dan Bukti terkelompok pada mode hanya-lihat | Teruji statis | Implementasi dan asersi P127 ada. Tangkapan yang memuat blok info sengaja tidak dibuat. |
| Mode keputusan mempertahankan isian dan kaki aksi | Teruji statis | P127 memeriksa isian `Catatan (opsional)`, tombol `Batal`, tombol `Setujui`, dan popup tertutup setelah Batal. Browser lokal belum mencapai halaman karena sesi QA. |
| Pemakai Pengajuan saya, Verifikasi pengajuan, dan Finance tercakup | Terbukti lewat kode | Ketiganya memakai `DetailPengajuan` yang sama. P40 dan P57 memeriksa rincian Finance, P127 memeriksa Pengajuan saya dan Verifikasi pengajuan. |
| Hub diperbarui | Lulus | `docs/panduan/design-system/index.html` memuat pola popup dan tautan mockup BUG-77. |
| Tes P40 dan P57 memeriksa label serta nilai | Lulus statis | Asersi lama dihapus. P40/P57 memeriksa urutan `dt` dan `dd`, termasuk pasangan Yang tidak masuk dan Penerima. |

## Tes wajib

- `pnpm typecheck` lulus, 4 paket berhasil.
- `pnpm lint` lulus dengan 3 peringatan lama di dokumen mockup yang tidak terkait BUG-77.
- `pnpm test` lulus, 50 tes tambahan lulus.
- `pnpm build` lulus, 75 rute berhasil dibuat.
- `pnpm test:e2e:cepat tests/p127-popup.spec.ts` dijalankan di `SSN_JALUR=5` setelah Supabase jalur 5 dinyalakan. Dua tes gagal timeout dan satu tes dihentikan karena halaman tetap berada di layar masuk dengan pesan login Google belum disiapkan. Kontainer `ssn-p92-test` tidak disentuh.
- `git diff --check` lulus.

## Tangkapan dan perbandingan mockup

Belum ada tangkapan baru. E2E tidak mencapai popup karena sesi QA lokal tidak masuk ke halaman aplikasi. Tangkapan 1280×720, 360×800, 360×520, tema terang dan gelap untuk Pengajuan saya, Verifikasi pengajuan, dan Finance perlu diambil setelah CI atau lingkungan QA menyediakan sesi yang valid.

Perbandingan visual yang akan dipakai mengacu pada [mockup popup BUG-77](../referensi-mockup/batch-22des/bug-77/mockup-popup-pengajuan.html), [Kompensasi laptop](../referensi-mockup/batch-22des/bug-77/bukti/aplikasi-asli/usulan-kompensasi-menunggu-1280-terang.png), [Banding HP](../referensi-mockup/batch-22des/bug-77/bukti/aplikasi-asli/usulan-banding-satu-bukti-360-terang.png), dan [Verifikasi keputusan](../referensi-mockup/batch-22des/bug-77/bukti/aplikasi-asli/usulan-verifikasi-keputusan-1280-terang.png).

## Belum terbukti

Belum terbukti lewat browser lokal dan CI untuk fokus awal X, Escape, pemulihan fokus, tampilan 1280×720, 360×800, 360×520, tema terang, tema gelap, isi panjang bergulir, dan alur Batal pada aplikasi yang sudah masuk. Judul blok info masih sementara `Informasi pemeriksaan` sesuai arahan PM.
