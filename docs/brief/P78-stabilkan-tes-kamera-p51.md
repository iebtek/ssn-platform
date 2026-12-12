# P78 · Stabilkan tes kamera P51 di WebKit CI

**Jenis:** tugas teknis (tidak mengubah perilaku untuk pengguna, aturan bisnis, atau data). **Effort:** high (diagnosis CI goyah).

**Tujuan:** CI cabang lain (mis. P56) tidak lagi gagal oleh satu tes kamera P51 yang tidak ada hubungannya dengan perubahannya, supaya gabung ke Staging tidak tertahan dan CI bisa dipercaya.

## Masalah (terverifikasi PM dari log CI)
- Tes `Formulir menandai tiap duplikat dan membuka selfie untuk pendaftar baru` (`tests/p51-freelance.spec.ts:232`, helper `selfie()` sekitar baris 431–438) gagal di job **WebKit (3/3)**: `expect(potret).toBeEnabled()` habis waktu 5 detik, tombol "Potret" tetap `disabled`.
- Terjadi pada cabang `codex/p56` di dua run berurutan (CI #48997415163 dan #48999878765, commit `dee690d9`) dan tetap gagal setelah dijalankan ulang. Diff P56 tidak menyentuh kamera, selfie, atau Freelance.
- Di laptop agent, tes yang sama lulus 3/3 di WebKit lokal, jadi sifatnya bergantung lingkungan (GitHub runner lebih lambat atau berbeda).
- Tombol "Potret" dinonaktifkan oleh `disabled={!siap || sibuk}` di `apps/web/app/_hrd/absensi/kamera.tsx` (baris ~112); `siap` baru true setelah aliran video benar-benar mengalir. Kamera palsu diatur oleh `kameraTiruan()` di spesifikasi yang sama (kanvas `captureStream`).

## Wilayah
`tests/p51-freelance.spec.ts` (dan helper tes kamera bersama bila ada), `apps/web/app/_hrd/absensi/kamera.tsx` **hanya bila** terbukti ada cacat nyata di komponen (bukan sekadar akal-akalan tes), `docs/modul/hrd/DEV-P78.md`, `QA-P78.md`. Jangan menyentuh berkas P56, P48, P77, atau migrasi.

## Butir (satu commit per butir)
1. **Diagnosis.** Baca log job WebKit (3/3) kedua run di atas (`gh run view <id> --log-failed`) dan bandingkan dengan run hijau terakhir di `main`. Tentukan apakah `siap` tidak pernah true (video tidak memicu `loadedmetadata`/`playing`, `captureStream` WebKit di CI, autoplay) atau hanya lambat. Catat temuan di DEV-P78.
2. **Reproduksi.** Coba ulang lokal di WebKit dengan pengulangan (`--repeat-each 20`, `--workers` tinggi, bila perlu pelambatan CPU/jaringan) sampai gagal, atau jelaskan bahwa hanya terjadi di runner GitHub dan sertakan bukti dari log.
3. **Perbaikan di akar.** Perbaiki sumber kegoyahan (kamera tiruan yang menunggu `playing`/frame pertama, atau status `siap` di komponen bila itu cacat nyata). **Dilarang** melemahkan tes: tidak boleh melewati (`skip`/`fixme`), mengubah tes menjadi tanpa pengecekan Potret, menaikkan retry, atau memperbesar timeout sebagai satu-satunya perbaikan.
4. **Bukti stabil.** Jalankan tes `p51-freelance.spec.ts` seluruhnya di WebKit sedikitnya 20 kali berturut-turut tanpa gagal (lokal), lalu push dan pastikan CI cabang hijau, termasuk WebKit (3/3).
5. Catat di DEV-P78 apa penyebabnya dan cara mencegah kegoyahan serupa di tes kamera lain (mis. P48 foto, absensi).

## Cara uji Owner
Tidak ada yang perlu dilihat di layar. Cukup bukti: CI cabang hijau termasuk WebKit (3/3), dan CI cabang P56 tidak lagi gagal di tes ini setelah P78 masuk.

## Selesai bila
CI hijau penuh di cabang `codex/p78`; DEV-P78 dan QA-P78 menjelaskan penyebab dan bukti 20 kali lulus; tidak ada tes yang dilewati atau dilemahkan.
