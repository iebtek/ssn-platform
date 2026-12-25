# DEV P152 · Panel menampilkan model worker yang sebenarnya

## Hasil

- `status_model.status_worker()` membaca `magpie usage --csv --last 7d` satu kali, hanya bila ada sesi worker. Yang dihitung: permintaan `codex` berhasil pada sesi tugas, `kind` kosong, bukan `codex-auto-review`. Kolom akun dan penyedia tidak dibaca.
- Label worker di panel web dan `cek-pm.sh` memakai penjawab terbaru. Tanpa bukti, lebih tua dari 2 jam, atau magpie gagal dibaca: model yang diminta + `(belum terbukti)`.
- Kartu panel memuat jumlah permintaan dan token keluaran per model penjawab. Penjawab di luar Codex, Sonnet, Helium (kecuali sama dengan yang diminta) berwarna merah dan kartunya berbingkai merah.
- Sumber repo kini menyalakan Ponytail secara bawaan, sama dengan versi terpasang. `tes_p66.py` dan `tes_pantau_agent.py` memanggil CLI dengan `--tanpa-ponytail` karena menguji hal lain.

## Keputusan yang diambil agent

- Batas data basi 2 jam, mengikuti status Orchestrator.
- Peringatan luar rantai juga muncul untuk model di riwayat tugas, walau penjawab terbaru sudah kembali ke rantai.
- Jendela riwayat 7 hari.
- `pantau-codex.py` (panel terminal lama) masih menampilkan model yang diminta.

## Pemasangan setelah gabung

Jalankan dari akar repo utama.

```bash
sumber="docs/brief/referensi-papan-tugas"
target="../alat-pm"
cap=$(date +%Y%m%d-%H%M%S)
for berkas in pantau_agent.py web-runner-ci.py ringkas_pm.py status_model.py runner-ci/panel.js runner-ci/panel.html; do
  cp "$target/$berkas" "$target/$berkas.bak-p152-$cap"
  cp "$sumber/$berkas" "$target/$berkas"
  cmp "$sumber/$berkas" "$target/$berkas"
done
"$target/web-runner-ci.sh" berhenti
"$target/web-runner-ci.sh" mulai
```

## Balikkan

Salin tiap berkas `.bak-p152-<waktu>` kembali ke nama asalnya, lalu jalankan `web-runner-ci.sh berhenti` dan `mulai`.
