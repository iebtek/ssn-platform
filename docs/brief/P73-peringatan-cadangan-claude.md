# P73 · Peringatan "Claude habis, pakai cadangan" (cabang `codex/p73`)

**Tujuan:** Owner dan PM tahu kapan orchestrator sedang dijawab model cadangan (Codex), karena model tidak bisa mengetahuinya sendiri.

Keputusan Owner 12 Des 2026 (grill Q1–Q5): magpie meneruskan permintaan Claude ke `codex/gpt-6.2-astra` saat semua akun Claude habis. Jalankan setelah P72 digabung (berkas sama).

## Butir (satu commit per butir)
1. **Pembaca kuota:** satu fungsi yang membaca kuota dari magpie (`magpie quota --json` atau `GET /v1/magpie/quotas` di `127.0.0.1:3425`; CLI di `/Applications/magpie.app/Contents/MacOS/magpie`). Cadangan dianggap dipakai bila **semua** akun Claude tidak punya sisa (jendela 5 jam atau mingguan habis; batas pool per akun ikut dihitung). Hasil tiga keadaan: tersedia, habis, tidak diketahui (magpie tidak menjawab). Sertakan jam pulih paling awal.
2. **`cek-pm.sh`** (`ringkas_pm.py`): saat habis, tampilkan satu baris `Claude habis · pakai cadangan Codex · pulih HH:MM`, dan hitung sebagai perubahan saat keadaan berganti. Saat tersedia, tidak menampilkan baris tambahan.
3. **Panel terminal dan panel web:** peringatan yang sama. Di web pakai bilah `.attention` yang sudah ada di `runner-ci/panel.html`; jangan membuat komponen baru.
4. **Tes:** kasus tersedia, sebagian habis, semua habis, dan magpie tidak menjawab, dengan data buatan.

## Wilayah berkas
`docs/brief/referensi-papan-tugas/**`, `docs/modul/alat-pm/{DEV,QA}-P73.md` dan tangkapannya.

## Aturan data
Nama akun, alamat email, ID akun, dan kunci dari keluaran magpie **tidak boleh** ditulis ke berkas, log, panel, tes, atau tangkapan layar. Yang boleh tampil hanya keadaan dan jam pulih. Repo ini public.

## Selesai bila
- Tiga keadaan tampil benar di `cek-pm.sh`, panel terminal, dan panel web (1280 dan 360 px).
- Panel tetap tampil bila magpie mati.
- Semua tes Python lulus.
