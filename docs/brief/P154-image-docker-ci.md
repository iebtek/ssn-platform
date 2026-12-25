# P154 · CI tidak merah karena batas unduhan image Docker (cabang `codex/p154`)

**Tujuan:** 25 Des 2026 CI cabang dan `main` berkali-kali merah hanya karena `toomanyrequests` saat `docker pull public.ecr.aws/supabase/edge-runtime`, sehingga gabung tertunda dan diulang manual. Tugas teknis murni (mandat teknis Orchestrator): tanpa `apps/`, `supabase/`, perubahan perilaku, biaya, akun, atau rahasia baru.

## Keadaan
`scripts/lokal/image-edge.mjs` menarik image dengan satu kali coba ulang sesudah 5 detik. Dipakai `scripts/lokal/jalur.mjs` dan langkah CI (lihat `.github/workflows/`). Cari semua titik yang memicu unduhan image Supabase di CI.

## Diminta
Unduhan image tidak lagi menggagalkan CI karena pembatasan registry. Pilih cara paling sederhana yang gratis: simpan image di cache GitHub Actions dan/atau coba ulang dengan jeda bertambah. Tanpa registry berbayar atau login/rahasia baru. Jumlah tes dan pemeriksaan tidak boleh berkurang; kegagalan yang bukan unduhan tetap merah.

## Bukti
Tes `image-edge.test.mjs` diperbarui (kena batas lalu berhasil; tetap gagal sesudah batas coba). Bandingkan lama CI sebelum dan sesudah, sebutkan bila cache belum terisi. DEV-P154 dan QA-P154 di `docs/modul/platform/`. Push sekali.
