# KAJIAN STACK v2 — Produksi CK di stack baru

> Disusun PM 25 Nov 2026, **direvisi 25 Nov 2026** setelah owner mengubah rencana migrasi. Dibahas bersama owner **sebelum ada kode**.
> Menggantikan keputusan 11 Nov 2026 di `keputusan-stack.md` untuk modul CK. Dokumen lama tetap disimpan sebagai riwayat.
> Harga dan jumlah bintang GitHub dicek pada 25 Nov 2026. Sifatnya perkiraan dan dicek ulang sebelum berlangganan. Kurs yang dipakai Rp16.500 per USD.

## 0. Keputusan owner (25 Nov 2026)

| Hal | Keputusan |
|-----|-----------|
| Cakupan | **Modul HRD tetap berjalan di Apps Script** (absensi, gaji, pengajuan, logistik, maintenance, KPI, dan lainnya). **Hanya modul Produksi CK secara keseluruhan** (fase 1 dan fase 2) yang dibangun dari awal di stack baru. Ini mengganti pilihan sebelumnya "1 B pindah total". |
| CK fase 1 di Apps Script | Dihentikan (PRD keputusan 152). Cabang `ck-fase-1` hanya menjadi acuan logika dan uji. Aturan bisnis CK (keputusan 1 sampai 151) dan prototipe tetap berlaku. |
| 2 A | CK live sendiri begitu lolos, tanpa menunggu modul lain. |
| 3 B | **Tampilan baru sama sekali.** PM menyiapkan 2–3 pilihan untuk dipilih owner. |
| 4 B | **Login pribadi per orang memakai akun Google (Gmail) masing-masing**, lewat undangan. Hanya Gmail yang diundang yang bisa masuk, dan perannya (Owner, Manager, Inventory, PPIC) ditetapkan saat mengundang. |
| 1 A | **Platform: Supabase + Vercel** (P1). |
| Template (10.6 no. 1 A) | Dirakit dari bagian resmi: starter Next.js + Supabase, shadcn/ui, Turborepo. |
| Urutan modul (10.6 no. 2 A) | CK → Inventory Outlet → POS + Promo → Shopee/TikTok → HRD. Agent AI bertahap sejak CK. |
| Tempat menjalankan (10.7, 3 A) | Tetap terkelola (Supabase + Vercel), bukan VPS + Coolify. Kode tetap portabel. |
| Biaya awal (25 Nov 2026 malam) | **Mulai gratis (Rp0), naik ke berbayar saat dirasa perlu.** Batas anggaran awal Rp500 ribu per bulan. Rincian bagian 10.11. |
| Visi | Aplikasi ini kelak juga menangani **HRD (absensi + payroll), POS Outlet, Inventory Outlet, Promo POS, integrasi Shopee dan TikTok Shop, serta agent AI yang menjalankan pekerjaan di aplikasi**. Owner ingin stack yang **tidak perlu diganti lagi** dan **tidak lambat seperti Apps Script**. Arsitekturnya di bagian 10. |

Patokan memilih: **efektif membantu operasional, dengan biaya total serendah mungkin**, termasuk biaya yang tidak terlihat. "Gratis" bukan alasan.

## 1. Kenapa CK tidak dibangun di Apps Script

- Setiap panggilan ke server paling cepat sekitar 1 detik. Setelah P5b (data dimuat sekali ke memori halaman), uji owner 25 Nov tetap terasa belum halus.
- Halaman berat: `src/ui` naik dari 323 KB menjadi 528 KB hanya karena CK fase 1, dan fase 2 akan menambah lagi.
- Tampilan ditulis tangan tanpa pustaka komponen, sehingga hasil PROD lebih kasar daripada prototipe.
- CK berupa buku stok (kartu stok, harga modal rata-rata, opname, HPP). Data seperti ini cocok disimpan di database sungguhan, bukan di tab Sheet.

## 2. Kebutuhan wajib stack CK

1. Pindah layar ≤ 0,5 detik dan simpan ≤ 1 detik dari HP, tablet, dan laptop.
2. **Login Google + undangan per Gmail + peran.** PPIC tidak bisa melihat harga, dan aturan ini ditegakkan di database, bukan hanya di tampilan.
3. Hitungan stok sesuai PRD CK: harga modal rata-rata dengan putar ulang, Telat Input, opname, Stok Terbuang, dan nanti HPP fase 2. Semuanya dibuktikan dengan uji otomatis.
4. Email stok harian dan email Inventory tiap 12 jam (PRD P6).
5. Unduh Excel dan cetak dokumen (PO, Faktur).
6. Cadangan otomatis harian. DEV dan PROD terpisah.
7. Bisa dirawat owner + Claude + Codex tanpa admin server.
8. Satu pustaka komponen untuk tampilan baru. Prototipe dan produksi memakai komponen yang sama.

**Hubungan dengan SSN lama**: tombol Produksi CK di Beranda Central Kitchen (Web App Apps Script) diubah menjadi tautan ke aplikasi CK baru. Absen Team CK tetap di Apps Script. Untuk fase 1, CK tidak perlu membaca data HRD.

## 3. Lapis 1 — Platform (tempat data dan aplikasi)

| No | Platform | Biaya per bulan | Login Google + undangan | Perawatan | Catatan |
|----|----------|-----------------|-------------------------|-----------|---------|
| P1 | **Supabase + Vercel** (Next.js) | US$45 ≈ **Rp750 ribu** | Bawaan Supabase; undangan berupa daftar Gmail dan peran di tabel | Rendah | Postgres, login, penyimpanan berkas, dan cadangan harian dalam satu layanan. **Rekomendasi PM** |
| P2 | Supabase + Cloudflare | ≈ US$25–30 ≈ Rp450 ribu | Sama dengan P1 | Rendah–sedang | Lebih hemat sekitar Rp300 ribu, tetapi Next.js di Cloudflare butuh adaptor yang kadang merepotkan |
| P3 | Neon (Postgres) + Vercel + Auth.js | ≈ US$20–40 | Dirakit sendiri | Sedang | Login, penyimpanan berkas, dan email disambung sendiri |
| P4 | Firebase (Google) | Bayar sesuai pemakaian, kecil | Paling mudah | Rendah | Database Firestore bukan tabel relasional. Laporan kartu stok, rata-rata, dan HPP jadi sulit, sehingga **biaya tidak terlihatnya besar** |
| P5 | Google Cloud Run + Cloud SQL (Jakarta) | ≈ US$20–40 | Identity Platform, disiapkan sendiri | Sedang–tinggi | Data bisa di Jakarta, tetapi pengaturannya rumit |
| P6 | Railway (aplikasi + Postgres) | ≈ US$5–20 | Auth.js, dirakit sendiri | Sedang | Sederhana. Login, berkas, dan cadangan perlu diatur sendiri |
| P7 | VPS + Docker (mis. template ngodingpakeai) | Rp150–450 ribu | Tergantung template | **Tinggi** | Pembaruan keamanan, cadangan, dan pemantauan ditanggung sendiri. Tidak ada admin server |
| P8 | Low-code (AppSheet, Retool) | Biaya per pengguna | Ada | Rendah | Tampilan kaku, jadi bertentangan dengan keputusan 3 B (tampilan halus dan baru) |

## 4. Lapis 2 — Template awal (perbandingan dengan usulan owner)

**Catatan penting**: "SaaS template" adalah kit untuk **menjual langganan ke banyak perusahaan**. Isinya pembayaran (Stripe/Mayar), halaman harga, landing page, dan banyak penyewa (multi-tenant). CK adalah alat internal untuk satu perusahaan dengan sekitar 10–15 pengguna, tanpa penagihan. Sebagian besar isi template tidak terpakai, dan bagian itu harus dihapus atau ikut dirawat. Itu biaya tidak terlihat. Dari template, yang benar-benar kita perlukan hanya: login Google + undangan + peran, kerangka dasbor, tabel dan form, serta uji.

| Template | Bintang / lisensi | Isi | Penilaian PM |
|----------|-------------------|-----|--------------|
| **ngodingpakeai "Saas Template"** (usulan owner) | Berbayar **Rp399 ribu sekali** (normal Rp499 ribu), lisensi per akun, bukan sumber terbuka; versi **v0.1.2** | TanStack Start, PostgreSQL, Node.js, **Docker**, pembayaran **Mayar**; PRD, roadmap, dan skill agent AI ikut | **Tidak direkomendasikan.** Versinya masih sangat awal, daftar fitur di halamannya kosong ("Belum ada daftar fitur"), kodenya tidak bisa diperiksa sebelum membeli, Docker berarti server dirawat sendiri (P7), dan Mayar tidak dipakai. Nilai lebihnya (PRD dan skill agent) sudah kita punya |
| **wasp-lang/open-saas** (teratas di kedua topik) | ★16.425, MIT | Framework Wasp (React, Node, Prisma), login termasuk Google, admin, Stripe | Kurang cocok: Wasp memakai bahasa konfigurasi sendiri (terikat, lebih jarang dikenal agent), dan fitur jualannya tidak dipakai |
| **nextjs/saas-starter** (Vercel templates "Next.js SaaS Starter") | ★16.269, MIT | Next.js, Postgres, Drizzle, peran Owner/Member, undangan tim, log aktivitas, Stripe; login email + kata sandi | Kecil dan rapi. Bagus sebagai **acuan pola** (peran, undangan, log aktivitas), tetapi tidak ada login Google dan terakhir diperbarui Des 2025 |
| **ixartz/SaaS-Boilerplate** (#2 saas-boilerplate) | ★7.493, MIT | Next.js, shadcn/ui, Drizzle, login lewat **Clerk**, undang anggota + peran, uji Vitest + Playwright, Sentry | Paling lengkap untuk "undangan + peran + uji". Tetapi multi-tenant, landing, dan i18n tidak dipakai, dan Clerk menambah satu vendor lagi (data pengguna disimpan di Clerk). **Cadangan kedua** |
| **boxyhq/saas-starter-kit** | ★4.973, Apache-2.0 | Next.js, Prisma, NextAuth, tim + undangan, audit log, SSO SAML | Gaya perusahaan besar dan berat. Banyak bagian (SAML, webhook) tidak perlu |
| makerkit lite | ★467, MIT | Next.js + Supabase + shadcn/ui | Rapi dan cocok dengan P1, tetapi versi lite tanpa tim dan undangan |
| CMSaasStarter | ★2.372, MIT | SvelteKit + Supabase, fokus pemasaran | Svelte lebih jarang dikenal agent dibanding React. Isinya banyak halaman pemasaran |
| Sisanya di 10 besar | – | Aplikasi AI video dan UGC, Laravel/PHP (Wave), .NET, React MUI lama, daftar tautan | Tidak relevan atau bahasa pemrogramannya berbeda |
| Halaman Vercel templates/saas | – | Sebagian besar landing page dan situs pemasaran (Astro, Nuxt) | Hanya "Next.js SaaS Starter" dan starter Supabase yang relevan |

**Demo**: starter resmi Next.js + Supabase https://demo-nextjs-with-supabase.vercel.app · ixartz https://react-saas.com · next-forge (monorepo, ★7.797, Clerk) https://app.demo.next-forge.com · create-t3-turbo (monorepo web + aplikasi HP Expo, ★6.112) https://turbo.t3.gg

**Rekomendasi PM (diperbarui di bagian 10)**: **P1 (Supabase + Vercel)** dan memulai dari **starter resmi Next.js + Supabase** (kecil, MIT, login Google bawaan) + **shadcn/ui**. Pola peran, undangan, dan log aktivitas disalin dari `nextjs/saas-starter`. Alasannya, kode yang dirawat sedikit dan hampir semuanya terpakai.
**Cadangan**: `ixartz/SaaS-Boilerplate` bila owner ingin fondasi yang langsung lengkap, dengan menerima Clerk dan memangkas bagian SaaS.

## 5. Biaya total CK (perkiraan per bulan, P1)

| Komponen | Apps Script | P1 |
|----------|-------------|----|
| Langganan | Rp0 | ≈ Rp750 ribu (paket bisa dipakai juga untuk modul lain nanti) |
| Waktu tunggu tim CK | Terasa di setiap pindah layar | Hampir tidak ada |
| Akal-akalan teknis (cache, kunci, ukuran halaman) dan jam agent | Naik terus di fase 2 | Rendah |
| Template | – | Rp0 (sumber terbuka) |

## 6. Sistem desain v2 (keputusan 3 B)

1. Pustaka komponen **shadcn/ui + Tailwind** untuk tombol, tabel, form, dialog, menu, notifikasi, dan skeleton saat memuat.
2. Setelah fondasi siap, PM menyiapkan **2–3 arah tampilan baru** sebagai halaman contoh **di aplikasi DEV**, dengan komponen asli dan data fiktif (layar Daftar Stok dan Faktur). Owner memilih satu.
3. Token desain v2 (warna, huruf, jarak, sudut) dari pilihan owner menjadi satu-satunya acuan. Yang owner setujui sama dengan yang dirilis.
4. Prototipe CK lama dan `DESIGN.md` menjadi acuan isi dan alur, bukan acuan tampilan.

## 7. Urutan kerja CK

| Tahap | Isi | Perkiraan |
|-------|-----|-----------|
| T0 | Owner memutuskan bagian 9; owner membuat akun Supabase dan Vercel (PM memandu) | – |
| T1 Fondasi | Repo folder `web/`, DEV dan PROD, login Google + undangan + peran, 2–3 pilihan tampilan, struktur database CK fase 1 | 1–2 minggu |
| T2 CK fase 1 | Bahan Baku, Supplier, PO, Faktur, Daftar Stok dan Detail, Stok Opname, Stok Terbuang, email stok. Aturan dan uji diambil dari PRD dan cabang `ck-fase-1` | 4–6 minggu |
| T3 Uji | QA dan uji owner di DEV, uji akses per peran (PPIC tanpa harga) | 1–2 minggu |
| T4 Live | Undang tim CK, impor 122 bahan, 52 produk, dan 28 Supplier, Stok Opname awal (keputusan 148), lalu transaksi berjalan | 1 hari + pemantauan |
| T5 Fase 2 | Acuan Produksi, Rencana, Log Produksi, Penjualan CK ke Outlet | Setelah fase 1 stabil |

**Total sampai CK fase 1 live: sekitar 7–10 minggu.** Angka ini diukur ulang setelah T1.

## 8. Risiko dan penangkal

| Risiko | Penangkal |
|--------|-----------|
| Anggota tim CK belum punya Gmail | Owner membuatkan Gmail kerja sebelum T4 |
| Dua sistem (Apps Script dan CK baru) | CK fase 1 tidak membaca data HRD. Tautan dari Beranda Central Kitchen ke aplikasi baru |
| Peran salah sehingga harga bocor ke PPIC | Aturan akses di database dan uji akses wajib di T3 |
| Penyedia naik harga | Postgres dan Next.js standar, jadi bisa pindah penyedia |
| Data pribadi | CK hampir tidak menyimpan data pribadi; yang tersimpan hanya Gmail dan peran |

## 9. Yang perlu diputuskan owner

Nomor 1 (platform) sudah diputuskan: **A, Supabase + Vercel**. Pertanyaan yang tersisa ada di bagian 10.6.

## 10. Arsitektur jangka panjang (revisi 25 Nov 2026 sore)

### 10.1 Apakah Supabase + Vercel cukup untuk semua modul?

| Kebutuhan | Cara memenuhinya | Cukup? |
|-----------|------------------|--------|
| HRD absensi + payroll | Postgres (relasional, cocok untuk hitungan gaji), penyimpanan foto, penjadwal harian | Ya |
| POS Outlet | Aplikasi web yang **bisa dipasang di tablet dan tetap jalan saat internet putus** (data transaksi disimpan dulu di tablet, lalu dikirim saat sinyal kembali). Bila perlu printer struk, laci kas, atau pemindai, aplikasi yang sama dibungkus menjadi aplikasi Android (Capacitor) | Ya, diputuskan detailnya di kajian POS |
| Inventory Outlet | Mesin buku stok yang sama dengan CK (kartu stok, opname, harga modal), ditambah kolom outlet | Ya, memakai ulang kode CK |
| Promo POS | Mesin aturan promo di lapisan logika bisnis, dipakai POS dan laporan | Ya |
| Shopee dan TikTok Shop | Penerima webhook, antrean tugas (Supabase Queues), penjadwal sinkron, dan percobaan ulang otomatis. Akses API butuh pendaftaran dan persetujuan di Shopee Open Platform dan TikTok Shop Partner Center, jadi **pendaftarannya dimulai lebih awal** | Ya |
| Agent AI | Setiap tindakan di aplikasi berupa "perintah" bernama dengan cek izin dan catatan audit. Perintah yang sama dibuka untuk agent lewat MCP (cara standar agent memakai alat). Agent punya akun dan peran sendiri, dan tindakan berisiko (beli, ubah harga, gaji) masuk antrean persetujuan manusia | Ya |
| Skala | 5 outlet + CK + marketplace = ribuan transaksi per hari, masih kecil untuk Postgres. Bila perlu, tinggal menaikkan ukuran server di Supabase (sekali klik) | Ya |

### 10.2 "Tidak perlu ganti stack lagi"

Tidak ada stack yang dijamin abadi. Yang bisa dijamin adalah **memilih standar yang paling umum dan terbuka**, sehingga bila suatu saat penyedia bermasalah, **yang pindah hanya tempatnya, bukan kodenya**:
- **PostgreSQL**: database sumber terbuka paling banyak dipakai di dunia. Supabase sendiri sumber terbuka dan bisa dipasang di server lain.
- **TypeScript + React + Next.js**: paling banyak dipakai dan paling dikenal Claude dan Codex. Next.js bisa jalan di Vercel, Cloudflare, atau server sendiri.
- **Tidak ada vendor yang mengunci data**: login memakai Supabase Auth (data pengguna ada di database kita sendiri, bukan di Clerk), dan logika bisnis ditulis di kode kita, bukan di fitur khusus penyedia.

### 10.3 Kecepatan (bukan Apps Script lagi)

| Penyebab lambat di Apps Script | Di stack baru |
|--------------------------------|---------------|
| Tiap panggilan ≥ 1 detik (server Google menyalakan script, membaca Sheet) | Server di Singapura, sekitar 20–40 ms dari Jawa; kueri database berindeks hitungan milidetik |
| Semua layar (528 KB) dimuat sekaligus di dalam iframe | Tiap halaman hanya memuat kodenya sendiri, lalu disimpan di HP |
| Pindah menu = tanya server lagi | Data disimpan di memori aplikasi dan disegarkan di belakang, jadi pindah layar seketika |
| Penyimpanan antre di satu kunci | Database menangani banyak penulis bersamaan |
| POS bergantung internet | POS menulis ke tablet dulu, jadi kasir tidak menunggu sinyal |

**Target yang wajib diuji sebelum tiap rilis** (di HP sungguhan, sinyal 4G): buka aplikasi ≤ 2 detik, pindah layar ≤ 0,5 detik, simpan ≤ 1 detik, transaksi POS ≤ 0,3 detik. Pemeriksaan kecepatan dipasang di uji otomatis, jadi rilis yang lambat tertahan.

### 10.4 Bentuk arsitektur

| Hal | Pilihan | Alasan |
|-----|---------|--------|
| Repo | **Monorepo**: satu repo berisi semua aplikasi dan paket (Turborepo + pnpm) | Satu pemelihara + agent: satu tempat, satu uji, perubahan database dan layar dalam satu commit. Multi-repo menambah biaya koordinasi tanpa manfaat untuk tim sekecil ini |
| Struktur | **Modular monolith**: satu aplikasi dengan batas modul yang tegas (CK, Inventory, POS, Promo, HR, Integrasi, Agent) | **Bukan microservices.** Microservices cocok untuk banyak tim besar. Untuk kita, biayanya (banyak server, jaringan antarlayanan, data yang terpecah) jauh lebih besar daripada manfaatnya. Batas modul yang tegas membuat satu modul bisa dipisah kelak bila benar-benar perlu |
| Database | Satu Postgres, **satu skema per modul** (`ck`, `inventory`, `pos`, `promo`, `hr`, `integrasi`, `agent`), aturan akses per peran dan per outlet di database | Laporan lintas modul tetap mudah (mis. penjualan POS vs stok CK), tetapi data tiap modul tetap rapi |
| Logika bisnis | Paket terpisah berisi TypeScript murni (buku stok, harga modal, promo, gaji) dengan uji otomatis | Bisa diuji tanpa layar, dan dipakai ulang oleh aplikasi web, POS, tugas latar, dan agent |
| Antar modul | "Kejadian" dicatat di tabel (mis. `penjualan_dibuat`), lalu modul lain bereaksi (stok outlet berkurang, kebutuhan CK naik) | Modul tidak saling memanggil langsung, sehingga tetap terpisah rapi |
| Tugas latar | Antrean + penjadwal (Supabase Queues dan Cron) untuk sinkron marketplace, email, dan agent | Tidak membuat layar menunggu |
| Lingkungan | Supabase DEV dan PROD terpisah, Vercel Preview untuk tiap perubahan | Owner bisa mencoba perubahan di link uji sebelum rilis |
| Kualitas | GitHub Actions: cek tipe, uji logika, uji layar (Playwright), cek kecepatan, uji akses per peran | QA oleh Codex tetap berjalan, ditambah penjaga otomatis |
| Pemantauan | Sentry (galat), log Supabase, cadangan harian + salinan mingguan sendiri | Masalah terlihat sebelum dilaporkan tim |

Susunan monorepo:

```
ssn-platform/
  apps/
    web/          aplikasi kantor: CK, Inventory, Promo, HR, laporan, admin undangan
    pos/          POS outlet (web yang bisa dipasang dan jalan offline; nanti bisa dibungkus Android)
    worker/       tugas latar: sinkron Shopee/TikTok, email, agent
  packages/
    db/           skema, migrasi, tipe data hasil generate
    domain/       logika bisnis murni + uji (stok, harga modal, promo, gaji)
    ui/           sistem desain v2 (shadcn/ui + token)
    integrasi/    klien Shopee, TikTok Shop, email
    agent-tools/  perintah aplikasi yang dibuka untuk agent (MCP)
  docs/           PRD per modul, keputusan, status
```

**Keputusan PM**: repo baru **`ssn-platform`** (privat, GitHub yang sama). Repo `SN-Sistem` tetap untuk Apps Script HRD sampai HRD pindah. PRD dan prototipe CK disalin ke repo baru di T1.

### 10.5 Biaya bertahap (perkiraan per bulan)

| Tahap | Isi | Biaya |
|-------|-----|-------|
| CK | Supabase Pro + proyek DEV, Vercel Pro | ≈ US$55 ≈ **Rp900 ribu** |
| + Inventory, POS 5 outlet, Promo | Server database dinaikkan satu tingkat | ≈ Rp1,1–1,5 juta |
| + Marketplace, HRD, agent AI | Server dinaikkan lagi bila perlu, ditambah biaya model AI sesuai pemakaian | ≈ Rp1,5–2,5 juta + AI |

Pembanding untuk owner: **biaya langganan Majoo per outlet saat ini.** Bila POS sendiri menggantikan Majoo, langganan itu hilang. Masukkan angka itu ke hitungan biaya total.

### 10.6 Yang perlu diputuskan owner

1. **Template awal** (diperbarui karena kebutuhan monorepo dan POS): diputuskan owner 25 Nov 2026: **A**.
   - **A (rekomendasi):** monorepo dirakit dari bagian resmi (starter Next.js + Supabase, shadcn/ui, Turborepo). Semua bagian standar, tanpa vendor tambahan. Demo starter: https://demo-nextjs-with-supabase.vercel.app
   - **B:** ixartz/SaaS-Boilerplate. Satu aplikasi (bukan monorepo), memakai Clerk. Demo: https://react-saas.com
   - **C:** next-forge. Monorepo siap pakai, memakai Clerk dan banyak bagian SaaS. Demo: https://app.demo.next-forge.com
   - **D:** create-t3-turbo. Monorepo web + aplikasi HP (Expo). Demo: https://turbo.t3.gg
   Referensi per opsi (semua tautan dicek aktif 25 Nov 2026). Keempatnya memakai shadcn/ui + Tailwind, jadi tampilannya mirip; bedanya di "fondasi" (login, monorepo atau tidak, bagian SaaS bawaan). Tampilan akhir tetap diputuskan lewat 2–3 pilihan (3 B).

   | Opsi | Demo | Kode dan dokumentasi | Catatan |
   |------|------|----------------------|---------|
   | A | Starter: https://demo-nextjs-with-supabase.vercel.app · Contoh tampilan dasbor: https://ui.shadcn.com/examples/dashboard · Kumpulan blok layar: https://ui.shadcn.com/blocks | https://github.com/vercel/next.js/tree/canary/examples/with-supabase · https://supabase.com/docs/guides/getting-started/quickstarts/nextjs · https://turborepo.com · https://vercel.com/templates/next.js/supabase | Demo starter sengaja polos (masuk, halaman terlindungi). Layar aplikasi dirakit dari blok shadcn. |
   | B | https://react-saas.com (halaman depan; dasbor perlu daftar) | https://github.com/ixartz/SaaS-Boilerplate | Satu aplikasi, login Clerk. |
   | C | https://app.demo.next-forge.com (langsung ke halaman masuk) · https://next-forge.com | https://github.com/vercel/next-forge | Monorepo lengkap, login Clerk, banyak bagian SaaS. |
   | D | https://turbo.t3.gg | https://github.com/t3-oss/create-t3-turbo · https://create.t3.gg | Monorepo web + aplikasi HP (Expo). |

2. **Urutan modul:** diputuskan owner 25 Nov 2026: **A**.
   - **A (rekomendasi):** CK → Inventory Outlet → POS + Promo → Shopee/TikTok → HRD. HRD terakhir karena paling berisiko dan sudah berjalan, dengan uji paralel satu periode gaji. Agent AI ditambahkan bertahap sejak CK, mulai dari baca saja.
   - **B:** HRD dipindah tepat setelah CK.

### 10.7 Pendekatan VPS + Coolify (video Raf Dev, dicek 25 Nov 2026)

Sumber: video "Cara gua deploy puluhan app hasil AI coding gak nyampe Rp150.000 per bulan" (YouTube, Raf Dev; pembuat template ngodingpakeai; deskripsi video berisi tautan afiliasi Hostinger dan produk penjualnya). Isinya: satu VPS Hostinger KVM2 (2 vCPU, 8 GB RAM, sekitar Rp136 ribu per bulan setelah diskon) + **Coolify** (panel sumber terbuka untuk memasang aplikasi Docker) + Postgres di VPS yang sama + domain lewat Cloudflare + deploy otomatis dari GitHub + cadangan harian Postgres ke Cloudflare R2 + firewall diatur lewat SSH. Contoh aplikasinya QR menu + kasir + dasbor. Penjualnya menyebut lebih dari 10 aplikasi berjalan stabil di satu VPS.

| Hal | VPS + Coolify | Supabase + Vercel (1 A) |
|-----|---------------|--------------------------|
| Biaya per bulan | ≈ Rp136–200 ribu | ≈ Rp900 ribu |
| Kecepatan | Cepat (bukan sumber lambat seperti Apps Script) | Cepat |
| Tugas latar panjang (sinkron marketplace, agent) | **Lebih mudah**: proses bisa jalan terus tanpa batas waktu | Lewat antrean + penjadwal; bila perlu ditambah worker |
| Bila server mati | **Semua mati sekaligus** (CK, kelak POS 5 outlet dan gaji) sampai ada yang memperbaiki | Diurus penyedia |
| Perawatan | Pembaruan keamanan OS, Docker, Coolify, Postgres, disk penuh, pemantauan, uji pemulihan cadangan: **ditanggung sendiri**, padahal tidak ada admin server | Diurus penyedia |
| Cadangan | Harian ke R2 (bisa hilang data sampai 1 hari bila server rusak; pemulihan manual) | Harian otomatis, pulihkan dari dasbor |
| Data pribadi HRD (rekening, HP) | Keamanan server sepenuhnya tanggung jawab sendiri | Aturan akses + keamanan server oleh penyedia |
| Kunci vendor | Tidak ada | Rendah (Postgres dan Next.js standar) |

**Penilaian PM**: secara teknis **bisa** dan memang paling murah. Tetapi selisih sekitar Rp700 ribu per bulan setara beberapa jam kerja staf, sementara **satu kali server mati saat jam operasional** (kasir 5 outlet tidak bisa transaksi) atau **satu kali data hilang** biayanya jauh lebih besar. Untuk tim tanpa admin server, biaya totalnya lebih tinggi. Pendekatan ini cocok untuk banyak aplikasi kecil milik satu developer, bukan untuk sistem inti operasional perusahaan.

**Yang diambil**: kode dibuat **portabel** (bisa dibungkus Docker), sehingga pindah ke VPS + Coolify tetap terbuka kelak. Pemicu meninjau ulang: tagihan bulanan di atas sekitar Rp3 juta, atau tugas latar tidak muat di Vercel. Langkah tengahnya **hibrida**: database dan login tetap di Supabase (bagian paling mahal bila hilang), aplikasi dan worker di VPS + Coolify. Aplikasinya tanpa data, jadi bila VPS mati bisa dipasang ulang di Vercel dalam hitungan menit.

**Keputusan owner 25 Nov 2026: 3 A**, tetap Supabase + Vercel.

### 10.8 Arti "diurus penyedia" dan agent AI sebagai admin server

**Diurus penyedia** berarti pekerjaan berikut dikerjakan tim Supabase dan Vercel, sudah termasuk langganan:
- Pembaruan keamanan sistem operasi dan Postgres.
- Pemantauan 24 jam oleh insinyur jaga. Bila server rusak, mereka yang bangun dan memperbaiki.
- Cadangan database harian otomatis (Supabase Pro menyimpan 7 hari), dipulihkan dari dasbor.
- Aplikasi di Vercel berjalan di banyak server. Satu mati, yang lain melayani. Versi lama bisa dikembalikan sekali klik.
- Sertifikat HTTPS dan perlindungan serangan dasar.

Tidak berarti tidak pernah gangguan: penyedia besar pun sesekali gangguan (ada halaman status publik). Bedanya, perbaikan bukan tugas kita dan tidak bergantung pada satu server.

**Agent AI sebagai admin server VPS**: memungkinkan untuk tugas rutin (membaca log, memperbarui paket, memeriksa disk), tetapi belum menggantikan penyedia terkelola untuk sistem inti, karena:
1. Agent tidak menghilangkan titik gagal tunggal. Bila mesin atau pusat data VPS rusak, agent tidak bisa menghidupkan server yang mati.
2. Agent butuh akses penuh (root) ke server yang menyimpan data gaji dan rekening. Satu perintah keliru atau satu teks jahat yang terbaca agent (prompt injection) bisa menghapus atau membocorkan data.
3. Saat gangguan berat tetap perlu manusia yang paham untuk menyetujui dan memeriksa langkah pemulihan.
4. Biaya agent (pemakaian AI) dan waktu meninjau hasilnya mengurangi selisih hemat sekitar Rp700 ribu.

Yang diambil: agent AI tetap dipakai untuk **membantu operasi** di platform terkelola (membaca log dan Sentry, mengusulkan perbaikan lewat pull request, memeriksa tagihan). Bila kelak terbukti andal, itu menjadi alasan meninjau opsi hibrida di 10.7.

### 10.9 Apakah VPS juga "diurus penyedia"?

Sebagian. Penyedia VPS (Hostinger, IDCloudHost, dan sejenisnya) mengurus **mesin fisik, listrik, dan jaringan pusat data**. Bila mesinnya rusak, mereka memindahkan VPS ke mesin lain atau memulihkannya dari cadangan. Tetapi **isi di dalam VPS** (sistem operasi, Docker, Coolify, Postgres, aplikasi, cadangan database) adalah tanggung jawab penyewa. Bila Postgres macet, disk penuh, atau pembaruan Coolify gagal, penyedia VPS tidak memperbaikinya.

Ibaratnya VPS = sewa ruko: pemilik gedung mengurus atap dan listrik gedung, isi toko diurus sendiri. Supabase + Vercel = sewa kios di mal dengan jasa pengelola: listrik, keamanan, kebersihan, dan perbaikan ikut diurus.

Cadangan VPS dari penyedia biasanya berupa salinan seluruh server berkala (sering mingguan; harian kerap berbayar), sehingga data sejak cadangan terakhir bisa hilang dan selama pemulihan semua aplikasi mati. Rincian per penyedia belum dicek.

### 10.10 Akun dan langganan (keputusan owner 25 Nov 2026)

- **1 A**: Supabase dan Vercel didaftarkan dengan akun Google owner perusahaan (pemilik Apps Script PROD), bukan akun pribadi.
- **2 A**: paket gratis selama membangun (T1–T3), naik ke Pro sekitar 2 minggu sebelum CK live.

Harga resmi: https://supabase.com/pricing dan https://vercel.com/pricing. Dicek 25 Nov 2026:
- Supabase Free: maksimal 2 project aktif (pas untuk DEV + PROD), project dijeda setelah 1 minggu tanpa aktivitas, tanpa cadangan otomatis.
- Supabase Pro: US$25 per bulan termasuk kredit komputasi US$10 (menutup 1 project Micro); project kedua (DEV) sekitar US$10; cadangan harian disimpan 7 hari.
- Vercel Pro: US$20 per developer per bulan; penonton gratis; ada uji coba Pro 14 hari.
- Belum dicek ulang: apakah paket Hobby Vercel dibatasi untuk pemakaian non-komersial. Bila ya, Vercel naik ke Pro lebih awal (US$20).

### 10.11 Fase gratis (keputusan owner 25 Nov 2026 malam)

Owner: anggaran awal maksimal Rp500 ribu per bulan; mulai dari yang gratis, pindah ke berbayar bila dirasa perlu. Ini mengganti 10.10 nomor 2.

Fakta yang dicek 25 Nov 2026:
- Vercel Hobby (gratis) **dilarang untuk pemakaian komersial** (Vercel Terms bagian 4: hanya untuk pemakaian pribadi atau non-komersial). Jadi tidak dipakai untuk aplikasi perusahaan.
- Supabase Free **boleh untuk produksi**; FAQ harganya menyebut dua project gratis untuk DEV dan PROD. Batas: database 500 MB, dijeda setelah 1 minggu tanpa aktivitas, tanpa cadangan otomatis. Edge Functions gratis 500.000 panggilan per bulan.
- Cloudflare: permintaan ke berkas statis **gratis dan tanpa batas**.

Susunan fase gratis (keputusan PM):

| Bagian | Fase gratis | Saat naik ke berbayar |
|--------|-------------|-----------------------|
| Database, login Google, aturan akses | Supabase Free (DEV + PROD) | Supabase Pro, sekali klik, data tidak pindah |
| Logika bisnis | Fungsi di Postgres (RPC) + aturan akses per peran (RLS); Edge Functions untuk email dan tugas kecil | Tetap; ditambah kode server Next.js bila perlu |
| Aplikasi web | Next.js **ekspor statis** di Cloudflare (gratis, boleh komersial). Layar memanggil Supabase langsung | Kode yang sama dipasang di Vercel Pro dengan fitur server |
| Cadangan | GitHub Actions menyalin database tiap malam ke penyimpanan terpisah; uji pulih otomatis sebulan sekali ke database sementara di runner GitHub (diperbarui PM 26 Nov 2026 di brief P6a: memulihkan ke Staging akan menimpa data uji) | Cadangan harian Supabase Pro (cadangan sendiri boleh tetap jalan) |
| Pemantauan galat | Sentry gratis | Tetap |
| Repo | GitHub private gratis | Tetap |

Kecepatan: berkas aplikasi dikirim dari jaringan Cloudflare (cepat dibuka), data langsung ke Supabase Singapura. Target 10.3 tetap berlaku.

Batas yang diterima selama fase gratis: tidak ada tugas latar panjang (sinkron marketplace, agent yang jalan terus), server database kecil bersama, tanpa dukungan penyedia, cadangan diurus otomatis oleh kita.

**Pemicu naik ke berbayar** (salah satu): mulai membangun POS outlet; database di atas 400 MB; tim merasa lambat pada jam sibuk; perlu tugas latar panjang (Shopee/TikTok, agent AI); anggaran sudah memungkinkan.

Yang belum dicek: apakah salinan malam dihitung sebagai aktivitas sehingga project tidak dijeda saat libur panjang (bila tidak, ditambah panggilan otomatis harian gratis); tempat penyimpanan cadangan gratis yang dipakai ditetapkan saat T1.

### 10.12 Alur kerja proyek baru (sesi tanya-jawab owner 26 Nov 2026)

Dibandingkan dengan dua video Raf Dev (alur development QR menu/kasir dan deploy VPS + Coolify) dan satu video Helipod (tutorial satu layanan dengan tautan referral, bukan perbandingan). Keputusan owner:

| # | Keputusan |
|---|-----------|
| Q1 | Folder dan repo sendiri: `~/Documents/claude-project/ssn-platform` (sejajar SN-Sistem), GitHub private, CLAUDE.md/AGENTS.md/memori sendiri. Kajian ini, PRD CK, dan prototipe CK disalin sebagai bahan awal. SN-Sistem tetap untuk HRD Apps Script. |
| Q2 | Backend = Supabase (fungsi Postgres + RLS + API otomatis). Tanpa Express; server terpisah (`apps/api`/worker) ditambah saat ada pemicu (marketplace, agent AI yang jalan terus, naik berbayar). |
| Q3 | Prototipe = halaman aplikasi asli (Next.js + shadcn) dengan data contoh, dicoba lewat link Staging. Tidak ada prototipe HTML terpisah. |
| Q4 | UI: shadcn/ui + tema lewat tweakcn + grafik Tremor (gratis). Tidak memakai desainpakeai. |
| Q5 | Tiga lingkungan: Local (Supabase CLI + Docker Desktop di laptop) → Staging (Supabase project 1 + link uji Cloudflare) → Prod (Supabase project 2). Supabase Studio dipakai untuk melihat data. |
| Q6 | Cadangan database tiap malam ke Cloudflare R2. |
| Q7 | Format PRD lama dipertahankan; bagian struktur Sheet diganti skema tabel Postgres. |
| Q8 | Satu chat Codex merangkap desainer, developer, dan QA. Penyeimbang: tinjauan PM + tes otomatis (CI) wajib lolos. |
| Q9 | Alamat gratis Cloudflare dulu; domain sendiri nanti. |
| Q10 | Codex commit di cabang; PM meninjau, menggabungkan ke `main`, dan merilis ke Prod. |
| Q11 | Layar CK dirancang ulang total (alur dan tata letak), menggantikan prototipe HTML lama sebagai acuan tampilan. |
| Q12 | T0 dimulai setelah konfirmasi (26 Nov 2026). |
| Q13 | Aturan bisnis CK di PRD tetap berlaku; keputusan tampilan/tata letak lama tidak berlaku lagi. |
| Q14 | Codex mengusulkan 2–3 opsi gaya dari blok shadcn; owner boleh memberi screenshot aplikasi acuan. |
| Q15 | HP dan laptop sama penting: dirancang dan diuji setara. |
