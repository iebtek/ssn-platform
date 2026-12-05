# P15d: perbaikan uji Staging P15a — panel Masuk + Daftar baru wajib lengkap

> Dibuat PM 5 Des 2026 dari uji owner di Staging. Perbaikan atas pekerjaan yang sudah disetujui; hanya ke Staging. Cabang `codex/p15d` dari `origin/main`.

## 1. Panel gambar halaman Masuk = mockup
- Sekarang panel kanan abu-abu, maskot di tengah, teks di tengah: [masuk-implementasi.png](../modul/hrd/referensi-feedback-p15d/masuk-implementasi.png).
- Seharusnya sama dengan mockup layar `masuk` (`docs/modul/hrd/referensi-mockup/mockup-hrd-lengkap.html`): panel **merah merek** dengan pola bulatan transparan, maskot di tengah, judul "Seblak Ngambek" + tagline **putih, rata kiri, di bawah**: [masuk-mockup.png](../modul/hrd/referensi-feedback-p15d/masuk-mockup.png).
- Ambil warna dari token tema (primary), bukan heksa baru. Mode gelap tetap terbaca. Panel tetap hilang di HP seperti sekarang.

## 2. Daftar karyawan baru: semua kolom wajib
- Owner bisa mengirim pengajuan dengan data kosong. Semua kolom di keempat langkah (Data kerja, Data diri, Rekening, Foto) wajib diisi sebelum **Lanjut** dan **Kirim data**.
- Rekening: pilih jenis (bank atau e-wallet), lalu semua kolom jenis itu wajib (nama bank/e-wallet, nomor, atas nama). Foto karyawan dan foto KTP wajib.
- Pola galat mengikuti form CK yang ada (pesan di bawah kolom, kolom pertama yang salah difokuskan, tanda `*` pada label).
- **Ditegakkan juga di server**: RPC pengajuan `daftar_baru` menolak data yang kurang (kode galat + pesan Indonesia), supaya tidak bisa dilewati lewat API. Berlaku juga untuk **Ajukan perubahan** di Data diri: kolom wajib tidak boleh dikosongkan.
- Validasi di `packages/domain` (dipakai form dan tes), dengan tes.

## Uji
- Domain: tiap kolom kosong → galat; bank vs e-wallet.
- SQL: RPC menolak tiap kolom wajib yang kosong; data lengkap tetap diterima.
- Playwright Chromium 360/1280 + WebKit 360 (1 worker): tidak bisa Lanjut/Kirim saat ada kolom kosong; alur lengkap tetap lulus; spes Masuk tetap lulus.
- Tangkapan Masuk 1280 terang + gelap bersebelahan dengan mockup → `docs/modul/hrd/qa-screenshot/p15d/`.

## Kriteria selesai
Semua uji lulus, typecheck/lint/build, `DEV-P15d.md` + `QA-P15d.md` di `docs/modul/hrd/`. Commit, push `codex/p15d`, lapor singkat, berhenti.
