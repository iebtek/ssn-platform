# DEV P175 · Effort `xhigh` di sumber Alat Orchestrator

## Hasil

Sumber `pantau_agent.py` menerima `xhigh` bersama `medium` dan `high`. Pesan galat menyebut ketiga pilihan. Label panel web memakai `Xhigh`, sedangkan `cek-pm.sh` dan panel terminal memakai singkatan `X`, mengikuti pola label effort yang sudah ada.

## Berkas dan pola yang dipakai

- `pantau_agent.py` tetap menjadi sumber daftar effort dan label singkat.
- `web-runner-ci.py`, `ringkas_pm.py` yang dipanggil `cek-pm.sh`, dan `pantau-codex.py` memakai label dari sumber bersama. Fallback panel terminal juga mengenali `xhigh` sebagai `X`.
- Tes CLI P66 dipakai untuk menguji `siapkan-tugas` dan `lanjut-tugas`, termasuk penyimpanan effort dan argumen `model_reasoning_effort` ke Codex.

## Pasang setelah gabung

Jalankan dari akar repo utama. Orchestrator memasang sesudah review.

```bash
sumber="docs/brief/referensi-papan-tugas"
target="../alat-pm"
cap=$(date +%Y%m%d-%H%M%S)
for berkas in pantau_agent.py pantau-codex.py \
  tes_pantau_agent.py tes_p66.py tes_web_runner_ci.py tes_ringkas_pm.py; do
  cp "$target/$berkas" "$target/$berkas.bak-p175-$cap"
  cp "$sumber/$berkas" "$target/$berkas"
  cmp "$sumber/$berkas" "$target/$berkas"
done
```

Salinan tes terbaru ikut dipasang agar tes alat terpasang sama dengan sumber repo.

## Balikkan

Salin setiap berkas `.bak-p175-<waktu>` kembali ke nama asalnya. Tidak ada perubahan database, aplikasi, akun, kuota, atau konfigurasi.
