# DEV P177 · Stabilkan tes kamera tiruan P123 dan P51

Cabang `codex/p177`. Brief `docs/brief/P177-stabil-tes-kamera.md`.

## Butir 1

Kamera tiruan di dua spec memakai pola yang sama dengan `tiruanHP()` pada `tests/p46-absen.spec.ts` setelah P174.

- `tests/p123-segmen-terpilih.spec.ts` mengisi kanvas sebelum `captureStream()`, mengirim lukisan berikutnya lewat `window.setInterval(lukis, 100)`, lalu membersihkan interval saat track berhenti.
- `tests/p51-freelance.spec.ts` mengganti loop `requestAnimationFrame` dengan interval 100 ms dan membersihkannya saat track berhenti.
- Asersi `Potret`, batas waktu, retry, dan alur aplikasi tidak diubah.

Pola P174 dipakai karena callback `requestAnimationFrame` dapat ditunda WebKit ketika halaman tidak aktif. Interval penggambar tetap mengirim bingkai ke stream sehingga video dapat memicu `playing` dan tombol `Potret` aktif.

## Bukti

Baseline yang tercatat di brief adalah CI `main` #52054385881 percobaan 1, WebKit 360, P123 gagal pada asersi `Potret` aktif.

Sesudah perubahan, perintah yang diminta adalah:

```text
SSN_JALUR=ci pnpm jalur test --project=webkit-360 --repeat-each=10 tests/p123-segmen-terpilih.spec.ts tests/p51-freelance.spec.ts
```

Dengan pnpm 12.23.0 dan Supabase jalur 5, perintah berjalan sampai selesai. Hasilnya 200 lulus, 40 dilewati, dan 30 gagal dari 270 kasus. Tidak ada kegagalan pada P123 selama 10 pengulangan. Tiga tes P51 gagal konsisten pada setiap pengulangan setelah pengiriman absen, yaitu asersi hasil `Tercatat` atau `Offline` pada baris 409, 455, dan 818. Helper `selfie()` sudah melewati asersi tombol `Potret`, sehingga kegagalan ini berada setelah kamera tiruan.

## Pemeriksaan

- ESLint dua berkas berubah lulus.
- `pnpm lint` lulus dengan tiga peringatan lama di berkas referensi.
- `pnpm typecheck` lulus pada empat paket.
- Tidak ada perubahan aplikasi, Supabase, konfigurasi, dependency, fixture, atau export.

## Perbaikan lanjutan setelah CI 52085363508

CI WebKit 360 gagal di `tests/p123-segmen-terpilih.spec.ts:453` saat `Potret` belum aktif. Kamera tiruan P123 masih membuat stream dengan `captureStream(8)` sebelum lukisan pertama dari fungsi penggambar. Urutannya disamakan dengan P174, yaitu menggambar frame pertama, memanggil `captureStream()` tanpa argumen frame rate, lalu menjalankan interval 100 ms.

Kasus P123 yang gagal dijalankan ulang di jalur 5 dengan WebKit 360, `--repeat-each=10 --retries=0`, dan lulus 10/10.

CI berikutnya juga menunjukkan P51 perlu menunggu video siap sebelum memeriksa tombol `Potret`. Helper `selfie()` sekarang menunggu `playing` dan `HAVE_CURRENT_DATA` dengan `expect.poll`, mengikuti helper P174. Tiga skenario P51 terkait dijalankan 10× di jalur 5. Semua melewati helper kamera, lalu gagal pada asersi hasil `Tercatat` atau `Offline` setelah pengiriman absen. Asersi tersebut tidak diubah.

Commit butir 1 adalah `1e52a71b`. Dokumentasi butir 2 dibuat dalam commit terpisah. Perbaikan lanjutan CI dibuat pada commit berikutnya.

## Sisa untuk PM

- Selidiki tiga kegagalan P51 pada hasil pengiriman absen bila PM menganggapnya termasuk cakupan P177. Asersi kamera sudah dilewati.
- Verifikasi CI cabang setelah push.
