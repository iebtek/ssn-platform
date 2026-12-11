# DEV P62 — Effort high untuk lanjutan agent

Saat meneruskan agent setelah CI gagal, `pantau_agent.py` mengirim argumen model
dari `ARGUMEN_MODEL_AGEN`. Konstanta ini menyimpan model `gpt-6.2-sol` dan
`model_reasoning_effort=high` di satu tempat.

Audit berkas Python dan shell di `alat-pm/` menemukan satu perintah yang
menetapkan effort saat meneruskan agent. `pantau-codex.py` membaca dan
menampilkan effort sesi. Nilai `medium` di `tes_pantau.py` adalah contoh
tampilan, sehingga dipertahankan. Tes penerusan mengunci argumen aktual
`gpt-6.2-sol` dan `high`, serta tetap memeriksa deduplikasi dan batas dua
penerusan per cabang.

Skrip dan tes berada di `alat-pm/` serta
`docs/brief/referensi-papan-tugas/`.
