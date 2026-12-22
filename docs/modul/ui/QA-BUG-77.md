# QA-BUG-77 · Popup detail Pengajuan saya

## Kriteria brief

| Kriteria | Hasil | Bukti |
|---|---|---|
| Kepala berisi judul, status berikon, dan X | Belum dijalankan | Tes Playwright belum dapat dijalankan karena perintah `pnpm` tidak tersedia di lingkungan ini |
| Rincian memakai label-nilai dan urutan yang diminta | Belum dijalankan | Asersi ditambahkan di `tests/p127-popup.spec.ts` |
| Alasan pengaju berada di kotak muted | Belum dijalankan | Implementasi di `DetailPengajuan` |
| Informasi pemeriksaan, catatan pemeriksa, dan Bukti terkelompok pada mode hanya-lihat | Belum dijalankan | Implementasi dan asersi tes ditambahkan. Tangkapan ditunda |
| Mode keputusan mempertahankan isian dan kaki aksi | Belum dijalankan | Implementasi mempertahankan children, galat, dan kaki aksi yang sudah ada |
| Pemakai Pengajuan saya, Verifikasi pengajuan, dan Finance tercakup | Belum dijalankan | Ketiganya memakai `DetailPengajuan` yang sama |
| Hub diperbarui | Selesai secara berkas | `docs/panduan/design-system/index.html` diperbarui |
| Tes P40 dan P57 memeriksa label serta nilai | Selesai secara berkas | Asersi lama diubah menjadi pasangan label dan nilai |

## Tes

- `git diff --check` lulus.
- `pnpm exec prettier --check ...` tidak berjalan karena `pnpm` tidak tersedia.
- `pnpm test:e2e:cepat tests/p127-popup.spec.ts` belum berjalan karena `pnpm` tidak tersedia.
- `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `pnpm build` belum berjalan karena `pnpm` tidak tersedia.

## Tangkapan
Ditunda sesuai arahan PM karena tangkapan yang memuat blok info masih menampilkan judul sementara.

## Belum terbukti
Belum terbukti lewat browser lokal, WebKit, layar 1280×720, layar 360×800, layar 360×520, tema terang, tema gelap, fokus X, Escape, pemulihan fokus, dan alur Batal pada Staging.
