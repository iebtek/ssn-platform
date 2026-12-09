# BUG-15 · Sinkron kategori SOP Outlet masih gagal mengunduh gambar

**Tujuan:** kategori SOP Outlet (dan dokumen mana pun yang memuat gambar) bisa disinkronkan, dan bila ada gambar yang gagal, pesannya menyebut penyebab yang jelas tanpa menggagalkan dokumen lain.

## Cara melihat
Staging (sudah memuat P29): Dokumen > Sinkron sekarang. Hasil, tangkapan Owner `docs/modul/hrd/referensi-uji-9des/126.png`: Tata Tertib SN dan Template SPK berhasil; **SOP Outlet** gagal dengan pesan "Gambar di dokumen SOP PENGGANTIAN MINYAK GORENG gagal diunduh: server docs.google.com."

## Yang sudah diketahui
- Server `docs.google.com` sudah lolos pemeriksaan host (revisi P29). Yang gagal adalah tahap unduh: `unduhGambarGoogle` di `supabase/functions/dokumen-sinkron/google.ts` memakai `redirect: "error"` dan tanpa token, lalu semua galat jadi satu pesan "gagal diunduh".
- Dugaan (BELUM TERBUKTI): alamat gambar dari Docs API mengalihkan (302) ke server Google lain, atau butuh header Authorization. Kunci akun robot ada di Staging; agent tidak punya aksesnya, jadi jangan menebak diam-diam.

## Hasil diminta
1. Ikuti pengalihan secara manual, maksimal 3 lompatan; **tiap lompatan wajib https dan host dalam daftar Google** (googleusercontent.com, googleapis.com, docs.google.com), tanpa port/kredensial. Pengalihan ke luar daftar ditolak.
2. Bila respons 401/403, ulangi sekali dengan header Authorization akun robot, **hanya ke host Google**. Token tidak boleh ikut ke host lain.
3. Pesan galat menyebut **penyebab singkat**: "pengalihan ke server X ditolak", "status 403", "waktu habis", "bukan gambar" (nama server dan kode status saja; tanpa alamat lengkap, query, atau token).
4. Satu gambar gagal tidak boleh menggagalkan dokumen lain di kategori itu: dokumen yang gagal mempertahankan versi lama dan masuk daftar "gagal" di hasil, dokumen lain tetap tersinkron. Bila perilaku ini sudah begitu, jangan ubah; catat di DEV.
5. Tes unit untuk: pengalihan ke host Google (lolos), ke host non-Google (ditolak), lebih dari 3 lompatan, 403 lalu berhasil dengan token, token tidak dikirim ke host non-Google, serta format pesan tanpa query.
6. DEV/QA-BUG15.md. Jujur: tanpa akses Google sungguhan, hasil sinkron SOP Outlet baru bisa dikonfirmasi di Staging oleh PM/Owner setelah digabung (fungsi server hanya dipasang saat gabung ke `main`).
