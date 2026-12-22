# P131 · Stabilisasi dua tes kambuhan P88 dan P46 (cabang `codex/p131`)

**Tujuan:** CI `main` bisa dipercaya pada percobaan pertama. Dua tes ini membuat CI BUG-77 baru hijau pada percobaan ke-4, sehingga gabungan berikutnya tertahan dan menit CI terbuang.

**Status:** Tugas teknis (mandat teknis Owner 17 Des 2026). Tanpa perubahan aplikasi, SQL, UI, aturan bisnis, hak akses, data asli, biaya, konfigurasi keamanan atau Production.

## Bukti awal (dari log CI)

Run CI main #51098786995 pada `f21bae97`, job WebKit (2/3), 3 worker:

1. **P88, percobaan 2.** `tests/p88-bulan-rekap.spec.ts:82`, langkah `2024-01`, baris 102: RPC `hrd_p48_rekap` menjawab HTTP 500, diharapkan 200. Gagal dua kali berturut-turut (termasuk retry). Gejala HTTP 500 yang sama tercatat di #50490130342 (WebKit 2/3) dan #50199906471 (Chromium 1280, saat itu baris 75, langkah `2024-01`). Run #50263016804 juga memuat kegagalan tes ini; baca rinciannya sendiri. Pada percobaan 4 tes ini lulus, tetapi memakan sekitar 29 detik.
2. **P46, percobaan 3.** `tests/p46-absen.spec.ts:393`, gagal di `selfie` (baris 119) yang dipanggil dari **baris 409**, yaitu selfie **kedua** (absenkan teman) saat `context.setOffline(true)`. Selfie pertama lulus. Tombol Potret tetap `disabled` selama 5 detik, dua kali berturut-turut. Pada percobaan 2 tes yang sama gagal sekali lalu lulus saat retry (flaky).

Penyebab keduanya **belum diketahui**. Dugaan yang perlu dibuktikan atau dibantah:

- P88: tes ini memanggil RPC asli, sementara dua tes P88 lain memakai tiruan. RPC menghitung setiap hari untuk setiap karyawan sebulan penuh, jadi bisa melewati batas waktu kueri saat tes lain menambah data dan beban. Isi badan respons 500 (kode Postgres) belum pernah terekam; ambil itu dulu.
- P46: Potret aktif hanya lewat `onPlaying` di `apps/web/app/_hrd/absensi/kamera.tsx`. Periksa apakah WebKit tidak mengirim `playing` pada aliran kedua, dan apakah sumbernya tiruan kamera di tes (`tiruanHP`: kanvas dengan `requestAnimationFrame` dan `captureStream`) atau komponennya.

## Butir (satu commit per penyebab)

1. **Diagnosis P88.** Rekam kode dan pesan galat database, durasi RPC, jumlah karyawan dan kejadian absen saat gagal. Bandingkan tes sendirian dengan tes bersama shard yang sama.
2. **Diagnosis P46.** Rekam urutan peristiwa video (`loadedmetadata`, `playing`, `pause`), `readyState`, dan status track pada selfie pertama dan kedua, daring dan luring.
3. **Perbaikan**, hanya pada `tests/p88-bulan-rekap.spec.ts` dan/atau `tests/p46-absen.spec.ts`, dan hanya bila penyebabnya terbukti ada di tes.
4. **Bila sumbernya aplikasi atau SQL** (RPC Rekap memang lambat, atau kamera bisa macet pada pemakaian nyata): **berhenti di diagnosis**, jangan mengubah tes supaya hijau. Tulis dampaknya bagi pengguna dan usulan perbaikan di DEV; Orchestrator menyampaikannya ke Owner.

## Larangan

Menaikkan batas waktu, menambah retry atau pengulangan buta, `skip`/`fixme`, mengurangi asersi atau daftar alamat, menurunkan worker, menerima status selain 200, memaksa klik tombol nonaktif, mengubah fixture bersama, workflow, migrasi, atau berkas di `apps/`. Jangan menyalin log mentah, akun, token atau muatan permintaan ke repo. Data uji sintetis di jalur lokal saja.

## Skenario gagal sebelum, lulus sesudah

- P88: keadaan yang menghasilkan HTTP 500 diulang dengan sengaja, lalu lulus sesudah perbaikan. Galat 500 yang sungguhan tetap menggagalkan tes.
- P46: selfie kedua saat luring diulang di WebKit sampai gejalanya muncul, lalu lulus sesudah perbaikan. Kamera yang benar-benar tidak menyala tetap menggagalkan tes.

Bila gejala tidak bisa dimunculkan, laporkan itu apa adanya beserta apa yang sudah dicoba; jangan mengirim perbaikan tebakan.

## Peran, tema dan ukuran

Tetap seperti sekarang: P88 sebagai Manager, P46 sebagai Crew; Chromium 360, Chromium 1280 dan WebKit 360. Tidak ada tampilan baru dan tidak perlu mockup.

## Dependensi

Tidak ada. Acuan pola diagnosis: `docs/modul/qa-bersama/DEV-P129.md`.

## Cara uji Owner

Tidak ada layar yang perlu dicoba.

## Selesai bila

- Penyebab tiap gejala tertulis dengan bukti, atau dinyatakan belum terbukti.
- Typecheck, lint dan kedua spec lulus di tiga proyek browser lokal; WebKit diulang minimal 10 kali untuk kedua tes tanpa gagal.
- `docs/modul/qa-bersama/DEV-P131.md` dan `QA-P131.md` terisi, cabang di-push.
- Orchestrator menjalankan CI cabang penuh tiga kali berurutan: kedua tes lulus tanpa retry. Lalu review, gabung, dan CI `main`.
