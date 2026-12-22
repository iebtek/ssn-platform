# DEV-BUG-77 · Popup detail Pengajuan saya

## Tujuan
Merapikan isi popup detail pengajuan agar Crew, HRD, dan Finance dapat membaca label, nilai, alasan, pemeriksaan, catatan, dan bukti dalam sekali lihat.

## Perubahan

1. `DetailPengajuan` kini memakai konstanta bersama `wadahKeputusan`, `kepalaKeputusan`, `isiKeputusan`, dan `kakiKeputusan` untuk kepala, isi bergulir, dan kaki popup.
2. Kepala popup memuat judul, `StatusPengajuan` berikon, dan kontrol X yang sudah disediakan komponen Dialog.
3. Rincian memakai satu `dl` berurutan. Baris Jam, Yang tidak masuk, Penerima, dan Nominal hanya muncul bila datanya ada.
4. Alasan pengaju berada di kotak muted. Mode hanya-lihat dan keputusan sama-sama menampilkan `Informasi pengajuan` dalam satu blok bergaris saat `ajuan.info` ada. Mode hanya-lihat juga mengelompokkan bukti di bawah judul Bukti.
5. Mode keputusan tetap mempertahankan isian penerima, catatan, galat, dan kaki aksi yang dipasang oleh `verifikasi-pengajuan`.
6. Judul blok info disimpan satu kali di `judulInfoPengajuan` sebagai `Informasi pengajuan`, sesuai keputusan Owner 22 Des 2026. Blok yang sama dipakai pada mode hanya-lihat dan keputusan. Judul di mockup dan brief tidak diubah.
7. Asersi P40 dan P57 memeriksa seluruh urutan label dan nilai, termasuk tanggal dan nominal.
8. `tests/p127-popup.spec.ts` menambah uji Kompensasi/Perizinan tanpa bukti dan Banding dengan bukti. Nilai info memakai data sistem `Sakit ke-2 bulan ini` dan `Koreksi masuk TF 2`.
9. Design System mencatat ukuran wadah dan rincian, tema, posisi bukti, serta tautan galeri BUG-77.

## Contoh pola yang ditiru
Tata letak popup keputusan mengikuti `apps/web/app/central-kitchen/_bersama/dialog-keputusan.ts` dan pemakaiannya pada `head-office/periksa-foto/dialog-alasan.tsx`. Tidak dibuat komponen baru.

## Menjalankan tangkapan

Pada jalur lokal C1, aktifkan Storage saat menyalakan Supabase agar tes pembayaran dapat mengunggah bukti. Build jalur diperlukan agar aplikasi menggunakan Supabase lokal. Jalankan dari akar worktree setelah `pnpm` tersedia di PATH.

```sh
export SSN_JALUR=1
export NEXT_PUBLIC_APLIKASI_LAMA_URL=https://example.org/
env NOTA_AI_MODE=contoh pnpm jalur start
pnpm jalur build
P127_GAMBAR="$PWD/docs/modul/ui/bukti-bug-77-info" pnpm jalur test \
  --project=chromium-360 --project=chromium-1280 tests/p127-popup.spec.ts
```

Tiga ukuran dan dua tema menghasilkan 30 gambar untuk lima skenario di tiga layar, termasuk Setujui dan Tolak. Tes P127 memeriksa gulir dan fungsi popup secara terpisah dari tangkapan. Perbandingan ada di [QA-BUG-77](QA-BUG-77.md).

## Catatan
Keputusan Owner 22 Des 2026 menetapkan judul `Informasi pengajuan` untuk `ajuan.info`. Tangkapan dengan blok info sudah diambil untuk Pengajuan saya, Verifikasi Setujui/Tolak, dan Finance pada 360×800, 360×520, dan 1280×720 dalam tema terang dan gelap. Mockup acuan serta brief tetap tidak diubah. Tidak ada paket baru atau perubahan database.
