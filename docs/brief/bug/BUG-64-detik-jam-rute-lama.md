# BUG-64 · Detik pada jam rute lama bisa hilang saat simpan ulang (dugaan)

Temuan peninjau kedua P91 · 15 Des 2026 · **dugaan, belum direproduksi**. Kecil; **belum Locked**.

**Cara melihat:** data rute lama yang menyimpan jam dengan detik, lalu dibuka dan disimpan ulang di Atur rute. `hrd_simpan_rute` kini menolak jam berdetik (DEV-P91 butir E), jadi detik lama bisa terbuang atau menolak simpan tanpa penjelasan.

**Hasil diminta:** reproduksi dulu dengan data sintetis. Bila benar, pesan jelas atau pembulatan yang disepakati Owner; catat perilaku di DEV. Bila tidak terjadi, tutup kartu dengan bukti.

**Acuan:** `docs/modul/hrd/DEV-P91.md` butir E, migrasi `20261221009117_hrd_jam_rute_menit.sql`.
