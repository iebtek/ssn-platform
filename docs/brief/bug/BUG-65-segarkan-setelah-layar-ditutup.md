# BUG-65 · Segarkan data bisa terpanggil setelah layar Checkpoint ditutup

Temuan peninjau kedua P94 · 15 Des 2026 · dicek Orchestrator ke kode. Kecil; **belum Locked**.

**Cara melihat:** `apps/web/app/head-office/checkpoint/layar.tsx` sekitar baris 256 sampai 262: efek sinkron antrean menjalankan `void ulangAntrean(akun).then((perluSegar) => { if (perluSegar) segarkan(akun); })`. Pembersihan hanya membatalkan timer, bukan jawaban yang datang sesudah layar ditutup. Penjaga `aktif` dibuang di P94.

**Hasil diminta:** `segarkan` tidak dipanggil sesudah layar ditutup atau akun berganti (penjaga pembatalan di efek yang sama), tanpa mengembalikan flaky WebKit yang diperbaiki P94. Tes yang membuktikan, tanpa retry, skip, atau timeout baru.

**Konteks:** [QA-P94](../../modul/hrd/QA-P94.md).
