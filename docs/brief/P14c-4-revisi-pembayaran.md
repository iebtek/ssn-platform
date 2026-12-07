# P14c-4: Revisi pembayaran dari uji Staging (BUG-2 s.d. BUG-5)

> Dibuat PM 7 Des 2026. Owner ACC mockup: termin **A**, dialog Bayar **A**, lihat bukti sesuai mockup. Cabang `codex/p14c-4` dari `origin/main`. Hanya ke Staging.
> **Acuan visual wajib:** `docs/modul/finance/referensi-mockup/mockup-revisi-pembayaran-7des.html` (pilihan A). Buat tangkapan banding mockup vs aplikasi, HP dan laptop, terang dan gelap.

1. **Termin pembayaran** (`brief/bug/BUG-3`): di form Supplier, pilihan terpilih berwarna gelap seperti tombol Metode bayar (`bg-foreground text-background`). Hanya kontrol ini, bukan semua ToggleGroup.
2. **Dialog Bayar** (`brief/bug/BUG-4`): latar isi dialog abu, tiap bagian (ringkasan Faktur, metode + tujuan, tanggal + akun, bukti, "Akan dicatat") jadi kartu putih bergaris. Pakai token tema, bukan warna tetap. Berlaku untuk dialog yang sama dari detail Faktur. Isi, urutan, dan perilaku tidak berubah.
3. **Lihat bukti** (`brief/bug/BUG-5`): foto/PDF tampil langsung di dialog dengan baris ringkas nomor pembayaran, supplier, total; tanpa tautan "Buka bukti di tab baru". Berlaku di Laporan Pembayaran dan detail Faktur Lunas. PDF harus terbaca di HP (Safari/Chrome HP tidak selalu menampilkan PDF dalam iframe; uji dan sebut hasilnya di QA).
4. **Pesan error** (`brief/bug/BUG-2`): dialog Bayar, metode bayar Supplier, dan Pengaturan Wallet menampilkan pesan singkat bahasa Indonesia; pesan mentah server tidak tampil. Pesan aturan yang sudah berbahasa Indonesia dari server tetap ditampilkan.

## Selesai bila
Keempat butir sesuai, tes otomatis ramping, typecheck/lint/test/build dan Playwright terkait lulus. Tulis `docs/modul/finance/DEV-P14c-4.md` dan `QA-P14c-4.md`. Tanpa data pribadi atau rekening nyata.
