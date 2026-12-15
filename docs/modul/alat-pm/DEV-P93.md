# DEV P93 · Opsi model agent

- `siapkan-tugas.sh` menerima `--model <id>` untuk tugas baru dan `--lanjut`. Pemilihan model dipakai saat membuat sesi baru dan saat memulai giliran kerja. Tugas baru tanpa opsi itu tetap memakai `gpt-6.2-sol`. ID di luar GPT 6.2 Sol, GPT 6.3 Astra, dan pola `claude/<id>` ditolak sebelum skrip menyentuh cabang, papan, atau catatan agent.
- `agents.json` menyimpan `model` per penugasan, sejajar dengan `effort`. Sesi yang belum punya kolom itu memakai Sol. Lanjutan dan penerusan CI merah membaca model tercatat. Pesan yang masuk antrean membawa pilihan model jika diberikan. Saat pesan dikirim sesuai urutan masuk, pilihan eksplisit dicatat dan menjadi bawaan pesan berikutnya. `lepas-agent.sh` menghapus kolom saat slot kembali Siaga.
- Sesuai pilihan B dari Orchestrator, `cek-pm.sh` tetap memakai format seperti `6.2sol·H` dan panel tetap memakai `GPT 6.2 Sol · High`. Model pilihan mengikuti gaya masing-masing, misalnya `sonnet5.5·M` dan `Claude Sonnet 5.5 · Medium`. Panel memakai baris label model yang sudah ada.
- Contoh bentuk perintah lanjutan `siapkan-tugas.sh --lanjut 'C#6' 'Pesan lanjutan' --model claude/claude-sonnet-5-5`. Orchestrator menjalankan skrip dengan jalur absolut yang sudah disetujui Owner.

## Pemasangan oleh Orchestrator setelah gabung

1. Dari akar repo utama, saat pemantau giliran lama selesai, salin tiga berkas berikut ke instalasi alat PM. Pemantau yang sedang hidup masih memakai kode yang dimuat saat mulai.

   ```sh
   sumber=docs/brief/referensi-papan-tugas
   cp "$sumber/siapkan-tugas.sh" "$sumber/pantau_agent.py" "$sumber/web-runner-ci.py" ../alat-pm/
   ```

2. Buktikan berkas terpasang sama dengan hasil gabung. Kedua bantuan perintah harus menampilkan `--model`.

   ```sh
   for berkas in siapkan-tugas.sh pantau_agent.py web-runner-ci.py; do
      cmp "$sumber/$berkas" "../alat-pm/$berkas" || break
   done
   bash ../alat-pm/siapkan-tugas.sh --help
   bash ../alat-pm/siapkan-tugas.sh --lanjut --help
   ```

3. Mulai ulang panel agar memuat kode baru.

   ```sh
   bash ../alat-pm/web-runner-ci.sh berhenti
   bash ../alat-pm/web-runner-ci.sh mulai
   ```

4. Jalankan uji Sonnet 5.5 pada butir F P91 setelah C#3 selesai, sesuai keputusan Owner. Tambahkan `--model claude/claude-sonnet-5-5 --effort medium` pada perintah penugasan yang berlaku. Cek label di `cek-pm.sh` dan panel saat tugas tercatat, lalu cocokkan waktu dan sesi dengan log Magpie. Laporkan model yang benar-benar membalas karena label panel berasal dari pilihan yang tercatat.
