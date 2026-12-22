# DEV P130 · Ponytail per agent

## Hasil

- `siapkan-tugas.sh` dan subperintah `siapkan-tugas`/`lanjut-tugas` menerima `--ponytail` serta `--tanpa-ponytail` dengan penolakan opsi ganda dari parser sebelum perubahan data.
- Profil baru dibentuk sebagai `codex exec -p ponytail ...`. Tanpa opsi, argumen lama tetap sama.
- Pengenalan proses dipusatkan di `berjalan()` dan panel web memakainya, sehingga proses lama serta proses dengan `-p ponytail` terbaca. Sesi lain tetap tidak cocok.
- Catatan agent menyimpan `ponytail: true`. Opsi mati menghapus kunci. Lanjutan, antrean, penerusan CI merah, dan pelepasan agent mempertahankan atau menghapus pilihan sesuai alur.
- Label terminal menjadi `6.2sol·M·PT`, sedangkan panel web menjadi `GPT 6.2 Sol · Medium · PT` saat aktif. Nilai Ponytail rusak tetap terlihat sebagai `·PT?` tanpa menjatuhkan panel.
- Validasi nilai rusak tetap keras pada peluncuran, lanjutan, antrean, dan penerusan CI. Pelepasan agent menghapus catatannya.
- Tes baru ada di `docs/brief/referensi-papan-tugas/tes_p130.py` dan mencakup argumen Codex serta isi `agents.json` untuk tugas baru, lanjutan, antrean, dan CI merah.

## Pemasangan setelah gabung

Orchestrator menyalin tiga berkas hasil ke alat PM yang terpasang setelah review dan gabung.

```bash
sumber="docs/brief/referensi-papan-tugas"
target="../alat-pm"
for berkas in siapkan-tugas.sh pantau_agent.py web-runner-ci.py; do
  cp "$target/$berkas" "$target/$berkas.bak-p130-$(date +%Y%m%d-%H%M%S)"
  cp "$sumber/$berkas" "$target/$berkas"
done
cmp "$sumber/siapkan-tugas.sh" "$target/siapkan-tugas.sh"
cmp "$sumber/pantau_agent.py" "$target/pantau_agent.py"
cmp "$sumber/web-runner-ci.py" "$target/web-runner-ci.py"
```

Bukti pemasangan adalah tiga perintah `cmp` berhasil, `bash -n` untuk skrip, tes `tes_p130.py`, dan tes alat PM terkait lulus. Pengembalian memakai cadangan berakhiran `.bak-p130-<waktu>` dengan menyalinnya kembali ke nama berkas asal, lalu menghapus cadangan setelah verifikasi.

## Commit

- `118ba16d` Butir 1
- `5fe5e9b8` Butir 2
- `c9789223` Butir 3
- `7dc75542` Butir 4
- `9a108ae0` Butir 5
