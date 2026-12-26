# P172 · Stabilkan tes database pengantaran barang (cabang `codex/p172`)

**Tujuan:** CI `main` merah sehingga gabungan lain tertahan. Tugas teknis murni, tanpa mengubah perilaku aplikasi.

## Gejala
`supabase/tests/p139_pengantaran_barang.test.sql` baris 188: `ERROR: Pilih penyebab keterlambatan.` pada catatan Tiba luring (`jam_hp` = hari ini dikurangi 2 hari, pukul 23.00). CI `main` 51998359125 gagal dua kali (27 Des sekitar 02.40 dan 03.15 WIB). Run cabang yang berisi kode database sama lulus sekitar 01.50 dan 02.10 WIB.

## Diminta
1. Temukan penyebab pasti mengapa hasilnya bergantung tanggal atau jam (jadwal rute hari itu, pengecualian tanggal, data dari tes lain, atau aturan waktu). Tulis buktinya.
2. Buat tes itu menyiapkan sendiri jadwal yang dibutuhkan sehingga hasilnya sama kapan pun dijalankan. Jangan menghapus atau melonggarkan asersi.
3. Bila penyebabnya cacat aturan aplikasi (bukan tes), jangan ubah migrasi: berhenti dan laporkan.
4. Periksa tes lain dengan pola tanggal yang sama dan sebutkan, jangan diubah kecuali memang gagal.

## Tidak termasuk
Migrasi, fungsi SQL, kode aplikasi, tampilan.

## Bukti
`scripts/lokal/jalur.mjs test-db` jalur sendiri (minta persetujuan eskalasi biasa untuk Docker dan git push; Supabase dimatikan sesudahnya). Catatan singkat di `docs/modul/logistik/QA-P172.md`.
