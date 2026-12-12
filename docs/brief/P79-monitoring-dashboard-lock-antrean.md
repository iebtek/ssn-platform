# P79 · Monitoring Dashboard: tampilan 6 agent, status antrean, Lock requirement, C#6 prioritas alat PM

**Tujuan:** Owner membaca satu layar untuk tahu apa yang perlu diputuskan, apa yang sedang jalan, dan apa yang antre beserta alasannya. Kesalahpahaman "tugas terkunci tetapi menunggu syarat" dan "aba-aba" yang artinya ganda dihilangkan, dan satu agent (C#6) dibiasakan merawat alat PM. Ini tugas alat PM (tanpa `apps/`, `supabase/`, atau perubahan perilaku aplikasi).

**Keputusan Owner (13 Des 2026, chat PM; mockup disetujui dengan "1 A, 2 A"):**
1. Panel diganti nama menjadi **Monitoring Dashboard** (judul halaman, tab, label aksesibilitas, dokumen).
2. **Lock requirement** menggantikan "aba-aba": requirement yang sudah di-LOCK Owner = izin jalan; yang belum = **Draf**. Kata "Kunci" tidak dipakai, selalu "Lock/Locked".
3. Tugas yang sudah Locked tetapi syaratnya (`menunggu_tugas`) belum digabung tampil **Menunggu** (biru), bukan "Terhambat" (merah, kesannya gagal); tetap di antrean dan jalan otomatis begitu syaratnya terpenuhi.
4. Agent **C#6 = prioritas alat PM**: diutamakan untuk tugas modul Alat PM, tetapi boleh mengerjakan tugas lain. Bila C#6 sedang sibuk dan ada tugas alat PM antre, tugas itu menunggu dan diambil C#6 begitu selesai.
5. Di tabel antrean hanya **kode tugas** yang bisa diklik (bergaris bawah); judul tugas bukan tautan.

## Acuan tampilan
Mockup yang disetujui: `docs/modul/alat-pm/referensi-mockup/panel-6-agent/index.html` (font Geist ikut di folder itu; tombol di atas halaman mengganti keadaan contoh). Panel asli harus tampil sama dengan mockup pada keadaan yang sama. Kode `P99` di mockup hanya contoh. Kartu "Format Lock requirement" di mockup adalah contoh pesan chat, **bukan** bagian panel.

## Wilayah berkas
`docs/brief/referensi-papan-tugas/**` (pola P70/P71/P77), tes alat PM di folder itu, `docs/modul/alat-pm/DEV-P79.md`, `QA-P79.md`, tangkapan di `docs/modul/alat-pm/qa-screenshot/p79/`. Folder `../alat-pm/` tidak disentuh; PM memasang hasilnya setelah gabung. Jangan mengubah `apps/`, `supabase/`, `papan.json`/`agents.json` asli.

## Butir (satu commit per butir)
1. **Nama.** Ganti "Panel Monitoring" menjadi "Monitoring Dashboard" di `runner-ci/panel.html` (title, h1, aria-label), `panel.js`, `contoh.json`, `pantau-codex.py` bila memuatnya, dan tes.
2. **Font dan judul.** Pakai Geist (berkas `geist.woff2` dari folder mockup, disajikan oleh `web-runner-ci.py` atau ditanam seperti di mockup), judul gaya bilah berkotak seperti mockup, hanya teks "Monitoring Dashboard".
3. **Kartu agent.** 6 slot tetap (C#1 sampai C#6), 3 kolom pada lebar ≥1100 px dengan tinggi baris sama, 2 kolom dan 1 kolom pada layar lebih sempit. Slot idle memakai kartu putus-putus dengan ikon bulan "zzz" di tengah, kata **Idle** (bukan "Siaga") dan "Siap menerima tugas berikutnya"; tinggi dan tata letak baris tidak berubah saat agent idle.
4. **Perlu Anda.** Bagian bisa dilipat/dibuka (`<details>`, awalnya terbuka). Saat tertutup tampil ringkasan "Owner n · Orchestrator n · Agent n" dan hanya chevron di kanan. Baris setinggi sama (46 px): label peran, teks aksi tanpa paragraf penjelas, lalu chip kode (ikon gembok pada chip "Lock requirement"). Tanpa teks "Buka/Tutup".
5. **Antrean agent: logika.** Tabel menampilkan semua tugas To Do yang sudah final: (a) **Locked + Siap jalan** (tak ada syarat), (b) **Locked + Menunggu** (`menunggu_tugas` belum masuk `main`; teks "Menunggu P54 digabung", maksimal 3 kode seperti P74), (c) **Draf + Belum antre** (butir ⏸, `tunggu_aba`, atau `tahan_public`; teks "Menunggu LOCK Owner"). Nama kolom data (`tunggu_aba`, `menunggu_tugas`) **tidak diganti**, hanya label tampilan. Status "Terhambat" karena dependensi diganti "Menunggu"; "Terhambat" untuk tugas di daftar `blocked` manual tetap. Kolom di panel dan filter Status ikut label baru ("Menunggu aba-aba" menjadi "Draf"). Tanggal "Locked 11 Des" diambil dari `antre_sejak` (atau `lock_sejak` bila ada). Urutan: Locked siap jalan, Locked menunggu, lalu Draf; di tiap kelompok menurut `antre_sejak`, urgent duluan.
6. **Antrean agent: tampilan.** Tabel dengan kolom No, Kode (satu-satunya tautan), Tugas, Modul, Requirement (pil Locked/Draf dengan ikon gembok/pensil), Status antrean (pil Siap jalan hijau / Menunggu biru / Belum antre abu-abu + teks penjelas). Baris 46 px, di HP tabel melebar ke samping (aturan UI tetap 2 butir 5), legenda tiga kelompok di bawah tabel seperti mockup.
7. **C#6 prioritas alat PM.** Entri `agents.json` menerima kolom opsional `prioritas` (nilai `"Alat PM"`). Kartu agent itu menampilkan tag "Prioritas alat PM" (juga saat idle). Teks antrean tugas modul Alat PM: bila C#6 idle "Otomatis ke C#6", bila C#6 sibuk "Menunggu C#6 selesai". Catatan di bawah daftar agent menyebut tugas yang siap jalan dan agent yang akan mengambilnya (seperti mockup). Panel hanya **menampilkan**; peluncuran tetap oleh PM lewat `siapkan-tugas.sh`.
8. **Tes dan bukti.** Perbarui `tes_web_runner_ci.py`, `tes_p74_status.mjs`, `tes_p77_panel.mjs`; tambah tes: tiga status antrean, label "Menunggu" untuk dependensi dan "Terhambat" untuk `blocked` manual, urutan antrean, hanya kode yang tautan, tag prioritas, `agents.json` tanpa kolom `prioritas` tetap jalan. Tangkapan Chrome 1500 dan 390 px untuk empat keadaan mockup (kondisi sekarang, 6 aktif, semua idle, tugas alat PM dengan C#6 idle) di `qa-screenshot/p79/`, tanpa data pribadi. DEV-P79 memuat langkah pemasangan untuk PM.

## Di luar lingkup
Mengubah cara PM meluncurkan agent atau aturan `CLAUDE.md` (dikerjakan PM). Baris RAM/disk. Perubahan lain di tab Tugas selain label dan filter di butir 5. Kartu contoh pesan chat "Format Lock requirement".

## Cara uji Owner
Setelah PM memasang: buka Monitoring Dashboard. (1) Judul "Monitoring Dashboard" dan huruf Geist. (2) 6 kartu, tiga per baris, kartu idle bertanda Idle dengan ikon bulan di tengah. (3) "Perlu Anda" bisa dilipat. (4) Antrean: P55 dan P57 tampil Locked dengan status Menunggu (biru) dan syaratnya, P58 dan P60 tampil Draf. (5) Hanya kode tugas yang bisa diklik. (6) C#6 bertanda "Prioritas alat PM".

## Mockup
Tangkapan dari mockup yang disetujui Owner (data contoh):

![Kondisi sekarang: 4 aktif, 2 idle](../modul/alat-pm/referensi-mockup/panel-6-agent/panel-kondisi-sekarang.png)

![Tugas alat PM dan C#6 idle](../modul/alat-pm/referensi-mockup/panel-6-agent/panel-tugas-alat-pm-c6-idle.png)

![6 agent aktif](../modul/alat-pm/referensi-mockup/panel-6-agent/panel-6-aktif.png)

![Tampilan HP 390 px](../modul/alat-pm/referensi-mockup/panel-6-agent/panel-hp-390.png)

**File sumber HTML:** [`index.html`](../modul/alat-pm/referensi-mockup/panel-6-agent/index.html)

## Selesai bila
Butir 1-8 lulus tes Python dan Node alat PM, DEV-P79 dan QA-P79 terisi, sudah di-push ke `codex/p79`. Laporkan jujur apa yang belum terbukti (mis. data live).
