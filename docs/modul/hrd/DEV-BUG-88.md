# DEV · BUG-88

Pengaturan Seblak Berkah → Umum memakai `w-fit!` pada grup **Voucher per bulan** agar lebarnya mengikuti isi. `Isian` menerima satu anak sehingga ID dari label diteruskan ke grup. Teks jadwal berada tepat di bawah `Isian` dengan jarak 8 px.

Acuan lebar mengikuti pembanding Owner dan mockup P101. Susunan dua kolom mengikuti kartu Umum yang sudah ada. Pembungkus teks memakai pola `min-w-0 space-y-2` dari Peringatan Outlet di Head Office → Jadwal.

## Sisa untuk PM

Cek hasil CI cabang. Pemeriksaan pemakai `ToggleGroup` lain berada di luar brief.
