# P168 · Semua gerak panel jalan dan garis tombol filter utuh (cabang `codex/p168`)

**Tujuan:** Owner menguji Staging: daftar filter muncul tanpa halus dan garis tombol Jenis/Status putus-putus. Owner minta gerak jalan di semua alur dan garis dibuat utuh. `LOCK P168` 26 Des 2026.

## Acuan

- Hub: `docs/panduan/design-system/animasi-transisi.html`.
- Mockup lokal: `/Users/iebtek/Documents/claude-project/acuan-popup-buat-pengajuan/index.html` (`.popover-panel`, `popIn`; `.pf-btn` sekarang garis utuh).
- Audit lokal: `/Users/iebtek/Documents/claude-project/audit-gaya-26des/AUDIT-GERAK.md` (73 halaman, 1280 dan 360, diukur pada elemen panel).

## Diminta

1. **Semua daftar filter** (Faceted: Jenis, Status, Kolom, Supplier, Outlet, dan lainnya) muncul `120ms ease-out`, opacity 0→1, scale .96→1, geser −4px→0. Sebab sekarang diam: aturan di `globals.css` hanya mengenai `data-slot="popover-content"`, sedangkan `FacetedContent` memakai `faceted-content`. Selektor `data-slot="faceted-content"` dipakai tes, jadi jangan diganti namanya. Sudut dan bayangan tetap.
2. **Semua tombol filter bergaris utuh.** Tempatnya: `central-kitchen/_bersama/filter.tsx`, `central-kitchen/purchase-order/filter.tsx`, `central-kitchen/inventori-stok/filter.tsx`, `gaya/table-filter.tsx`, `outlet/inventori-stok/kolom.tsx`, `outlet/lapor-kerusakan/page.tsx`. Cari juga yang terlewat. Perbarui Hub `filter-pagination.html` dan `tabel.html`. Garis putus lain (kotak unggah foto, keadaan kosong, tahap "dilewati") **tidak** diubah.
3. **Lembar bawah HP** selain popup Pengajuan (`dialog-kirim-wa`, `ringkasan-onboarding`, `langkah-onboarding`, dan lainnya yang menempel di bawah pada HP; cari sendiri) naik seperti lembar bawah Hub: `200ms cubic-bezier(.22,1,.36,1)`, dari opacity .7 dan 28px.
4. **Laci menu samping di HP** (sheet sidebar) sekarang muncul seketika karena kelas `animate-in`/`slide-in` tidak tersedia. Geser masuk dari kiri `200ms cubic-bezier(.22,1,.36,1)`, latar memudar 160ms. Tambahkan aturan ini ke halaman animasi Hub.
5. **Isian lama tanpa gerak fokus** (`/central-kitchen/bahan-baku`, `daftar-stok`, `inventori-stok`, `/head-office/data-karyawan`, `onboarding`, `pengguna`, `rekap-absen`, `seblak-berkah`, `tunjangan-penyesuaian`): garis dan cincin fokus bertransisi `120ms ease-out`. Bentuk dan ukuran isian tidak diubah (itu tahap 2).

Semua gerak mati saat `prefers-reduced-motion: reduce`. Menutup tetap langsung, tanpa kedip.

## Tidak termasuk

Gerak saat menutup, ukuran dan warna, bentuk isian lama, pustaka animasi baru, database, Prod.

## Bukti wajib

- Tes Playwright mengukur **pada elemen panelnya** dengan `reducedMotion: "no-preference"`: `animation-name` dan `animation-duration` (atau transisi/pergerakan nyata untuk laci) untuk tiap jenis di atas, ditambah dialog, dropdown, popover, dan select sebagai pagar; satu kasus `reduce`. **Dilarang** membuktikan dengan mencari teks di stylesheet. Tes harus gagal pada kode sebelum perbaikan.
- Telusuri semua halaman seperti audit (klik tiap pemicu, ukur panel yang muncul). Tidak boleh ada panel yang diam. Tulis tabel hasilnya di QA; yang tidak bisa dibuka (butuh data atau peran) disebut satu per satu.
- Garis tombol filter diukur `border-style: solid`.
- Tangkapan 360 dan 1280, terang dan gelap, bilah filter Pengajuan dan satu halaman Central Kitchen, data uji saja, di `docs/modul/ui/qa-screenshot/p168/`. Tangkapan harus benar-benar diambil setelah perubahan.
- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` dan `pnpm test:e2e:cepat` berkas terkait (termasuk P165, P166, P137) di jalur 1. Build tes lewat `scripts/lokal/jalur.mjs build`; bila `pnpm` tidak ada di PATH, pakai jalur itu dengan program di `node_modules/.bin` dan sebutkan. Matikan Supabase setelahnya.
- `docs/modul/ui/DEV-P168.md` dan `QA-P168.md`: hanya yang terbukti.
- Push sekali, lalu lapor perintah yang dijalankan dan hasilnya.

## Cara uji Owner (Staging)

1. Pengajuan saya: garis tombol Jenis dan Status utuh; klik Jenis, Status, Kolom, Semua bulan bergantian, munculnya sama halus.
2. Satu halaman Central Kitchen (mis. Purchase Order): filter muncul halus.
3. HP: buka menu samping, lacinya bergeser masuk.
