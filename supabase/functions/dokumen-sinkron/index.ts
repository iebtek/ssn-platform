import { periksaTumpangTindih, type Kategori } from "./sumber.ts";
import { konversiDocs } from "./blok-docs.ts";
import { kolomSPKTidakDikenal, teksSinkronAman, type DokumenGagalSinkron } from "./komunikasi.ts";
import { siapkanBerkas } from "./siapkan-berkas.ts";
import { contohDokumen } from "./contoh.ts";
import { idLinkGoogle, sumberGoogle, SumberDiSampah, tokenGoogle, unduhGambarGoogle } from "./google.ts";

const cors = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, apikey, x-client-info, content-type",
  "access-control-allow-methods": "POST, OPTIONS",
  "cache-control": "no-store",
};
const jawab = (data: unknown, status = 200) => Response.json(data, { status, headers: cors });
const ekstensi: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

async function gambarPrivat(alamat: string, judul: string, project: string, auth: Record<string,string>, batas: AbortSignal, token?: string) {
  const gambar = await unduhGambarGoogle(alamat, judul, batas, token);
  const mime = gambar.headers.get("content-type")?.split(";")[0].trim().toLowerCase() ?? "";
  if (!Object.hasOwn(ekstensi, mime)) {
    await gambar.body?.cancel().catch(() => undefined);
    throw new Error(`Gambar di dokumen ${judul} tidak didukung.`);
  }
  const pembaca = gambar.body?.getReader();
  if (!pembaca) throw new Error("Gambar kosong.");
  const potongan: Uint8Array<ArrayBuffer>[] = [];
  let ukuran = 0;
  let melebihiBatas = false;
  try {
    for (;;) {
      const { done, value } = await pembaca.read();
      if (done) break;
      ukuran += value.byteLength;
      if (ukuran > 8388608) { melebihiBatas = true; break; }
      potongan.push(new Uint8Array(value));
    }
  } catch (e) {
    const penyebab = e instanceof Error && (e.name === "AbortError" || e.name === "TimeoutError")
      ? "waktu habis" : "koneksi terputus";
    throw new Error(`Gambar di dokumen ${judul} gagal diunduh: ${penyebab}.`);
  } finally {
    await pembaca.cancel().catch(() => undefined);
  }
  if (melebihiBatas) throw new Error(`Gambar di dokumen ${judul} melebihi 8 MB.`);
  const bytes = new Uint8Array(await new Blob(potongan).arrayBuffer());
  const sidik = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  const jalur = Array.from(sidik, (b) => b.toString(16).padStart(2, "0")).join("") + "." + ekstensi[mime];
  const unggah = await fetch(project + "/storage/v1/object/hrd-dokumen/" + jalur, {
    method: "POST", headers: { ...auth, "content-type": mime, "x-upsert": "true" }, body: bytes,
    signal: AbortSignal.any([batas, AbortSignal.timeout(12_000)]),
  });
  if (!unggah.ok) throw new Error("Gambar belum bisa disimpan.");
  return jalur;
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (request.method !== "POST") return jawab({ galat: "Metode tidak didukung." }, 405);
  const project = Deno.env.get("SUPABASE_URL");
  const server = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const publik = Deno.env.get("SUPABASE_ANON_KEY");
  if (!project || !server || !publik) return jawab({ galat: "Layanan belum siap." }, 503);
  const batas = AbortSignal.any([request.signal, AbortSignal.timeout(95_000)]);
  const auth = { authorization: "Bearer " + server, apikey: server };
  const panggil = async <T>(nama: string, data: object, signal = batas): Promise<T> => {
    const respons = await fetch(project + "/rest/v1/rpc/" + nama, {
      method: "POST", headers: { ...auth, "content-type": "application/json" },
      body: JSON.stringify({ data }), signal,
    });
    if (!respons.ok) {
      const galat = await respons.json().catch(() => null);
      const pesan = galat?.code === "P0001" ? galat.message : "Pengaturan atau dokumen belum bisa disimpan.";
      throw new Error(teksSinkronAman(pesan));
    }
    return respons.json();
  };
  let kategoriId: string | undefined;
  try {
    const cron = Deno.env.get("DOKUMEN_CRON_SECRET");
    const otomatis = Boolean(cron && request.headers.get("x-dokumen-cron") === cron);
    const masukan = await request.json().catch(() => ({}));
    kategoriId = masukan.kategori_id;
    if (otomatis && !kategoriId) return jawab({ galat: "Kategori sinkron otomatis wajib dipilih." }, 400);
    let pelaku: string | undefined;
    if (!otomatis) {
      const authorization = request.headers.get("authorization");
      if (!authorization?.startsWith("Bearer ")) return jawab({ galat: "Akses ditolak." }, 403);
      const headers = { authorization, apikey: publik };
      const izin = await fetch(project + "/rest/v1/rpc/peran_saya", {
        method: "POST", headers: { ...headers, "content-type": "application/json" },
        body: "{}", signal: batas,
      });
      if (!izin.ok || !["owner", "hrd", "manager"].includes(await izin.json())) return jawab({ galat: "Akses ditolak." }, 403);
      if (masukan.aksi === "simpan") {
        const profil = await fetch(project + "/auth/v1/user", { headers, signal: batas });
        if (!profil.ok) return jawab({ galat: "Akses ditolak." }, 403);
        pelaku = (await profil.json()).id;
      }
    }
    const kategori = await panggil<Kategori[]>("hrd_sumber_dokumen", {});
    const contoh = Deno.env.get("DOKUMEN_MODE") === "contoh";
    const folderLama = Deno.env.get("DOKUMEN_FOLDER_ID");
    let tokenRobot: string | undefined;
    const google = async () => {
      const akun = Deno.env.get("DOKUMEN_AKUN_ROBOT_JSON");
      if (!akun) throw new Error("Akun robot Drive belum disiapkan.");
      try {
        tokenRobot ??= await tokenGoogle(akun);
        return sumberGoogle(tokenRobot, batas);
      }
      catch { throw new Error("Akun robot belum bisa masuk ke Drive."); }
    };
    if (masukan.aksi === "uji" || masukan.aksi === "simpan") {
      if (otomatis) return jawab({ galat: "Akses ditolak." }, 403);
      const lama = kategori.find((k) => k.id === masukan.id);
      if (masukan.id && !lama) throw new Error("Kategori tidak ditemukan.");
      if (lama?.template_spk && masukan.aktif === false) {
        throw new Error("Sumber Template SPK masih dipakai dan tidak bisa dinonaktifkan.");
      }
      const template = typeof masukan.template_spk === "boolean" ? masukan.template_spk : Boolean(lama?.template_spk);
      const link = masukan.aktif === false ? "" : String(masukan.link ?? "").trim();
      let driveId: string | null = null;
      let templateSiap: { drive_id: string; judul: string; isi: Awaited<ReturnType<typeof konversiDocs>> } | undefined;
      let peringatan: string[] = [];
      let hasil: { jumlah: number; judul: string[] } | undefined;
      if (link) {
        try { driveId = idLinkGoogle(link, template); }
        catch { throw new Error(template ? "Masukkan link satu dokumen Google Docs." : "Link bukan folder Google Drive."); }
        const api = await google();
        const file = await api.sumber(driveId, template);
        peringatan = await periksaTumpangTindih(api, kategori, file, template, lama?.id);
        if (masukan.aksi === "uji") {
          const { dokumen } = await api.daftar(file, template);
          hasil = { jumlah: dokumen.length, judul: dokumen.slice(0, 3).map((d) => d.name) };
        } else if (template && (!lama?.template_spk || lama.drive_id !== driveId)) {
          const isi = await konversiDocs(await api.dokumen(file.id),
            (alamat) => gambarPrivat(alamat, file.name, project, auth, batas, tokenRobot));
          templateSiap = { drive_id: file.id, judul: file.name, isi };
        }
      }
      if (masukan.aksi === "uji") return hasil ? jawab({ ...hasil, peringatan }) : jawab({ galat: "Isi link terlebih dahulu." }, 400);
      const { id, nama, target, wajib, langkah, aktif } = masukan;
      return jawab({ id: await panggil("hrd_simpan_sumber_dokumen", {
        id, nama, target, wajib, langkah, aktif, template_spk: template, drive_id: driveId, pelaku, template_siap: templateSiap,
        kategori_diperiksa: kategori.map(({ id, drive_id, aktif, template_spk }) => ({ id, drive_id, aktif, template_spk })),
      }), peringatan });
    }

    const pilihan = kategori.filter((k) => k.aktif && (!kategoriId || k.id === kategoriId));
    const hasil = [];
    let api: ReturnType<typeof sumberGoogle> | undefined;
    const templateId = kategori.find((k) => k.template_spk && k.aktif)?.drive_id;
    for (const k of pilihan) {
      if (batas.aborted) throw new Error("Sinkron melewati batas waktu. Coba lagi.");
      const sumber = { kategori_id: k.id, sumber_drive_id: k.drive_id };
      let dilewati: number | undefined;
      let galat: string | undefined;
      let dokumenGagal: DokumenGagalSinkron[] | undefined;
      let simpan: object;
      let batasSimpan = batas;
      let jumlah: number | undefined;
      try {
        async function bacaKategori() {
          if (contoh) {
            const daftar = contohDokumen.filter((d) => d.kategori === k.nama_lama);
            return k.drive_id || daftar.length
              ? { dokumen: daftar, dilewati: 0, baca: (id: string) => daftar.find((item) => item.id === id)!.dokumen }
              : undefined;
          }
          if (!k.drive_id && (k.template_spk || !k.nama_lama || !folderLama)) return;
          const googleApi = api ??= await google();
          let file;
          if (k.drive_id) file = await googleApi.sumber(k.drive_id, k.template_spk);
          else if (k.nama_lama && folderLama) {
            for await (const anak of googleApi.anak(folderLama)) {
              if (anak.name === k.nama_lama && anak.mimeType === "application/vnd.google-apps.folder") { file = anak; break; }
            }
          }
          if (!file) return;
          const daftar = await googleApi.daftar(file, k.template_spk);
          return {
            dokumen: daftar.dokumen.filter((d) => k.template_spk || d.id !== templateId)
              .map(({ id, name }) => ({ id, nama: name })),
            dilewati: daftar.dilewati, baca: googleApi.dokumen,
          };
        }
        const daftar = await bacaKategori();
        if (!daftar) {
          simpan = { ...sumber, belum_diisi: true };
        } else {
          dilewati = daftar.dilewati;
          const { berkas, gagal } = await siapkanBerkas(daftar.dokumen, async (item) => {
            const isi = await daftar.baca(item.id);
            return konversiDocs(isi, (alamat) => gambarPrivat(alamat, item.nama, project, auth, batas, tokenRobot));
          }, batas);
          const templateGagal = k.template_spk
            ? berkas.filter((item) => kolomSPKTidakDikenal(item.isi).length > 0) : [];
          for (const item of templateGagal) {
            gagal.push({ nama: item.judul, galat: "Template memuat kolom yang tidak dikenal." });
          }
          jumlah = berkas.length - templateGagal.length;
          dokumenGagal = gagal.length ? gagal.map((item) => ({
            nama: teksSinkronAman(item.nama, "Dokumen"), galat: teksSinkronAman(item.galat),
          })) : undefined;
          if (dokumenGagal) galat = dokumenGagal[0].galat + (gagal.length > 1 ? ` · ${gagal.length - 1} dokumen lain gagal` : "");
          simpan = { ...sumber, berkas, contoh, dilewati,
            ditemukan: daftar.dokumen.map((item) => item.id), galat, dokumen_gagal: dokumenGagal };
        }
      } catch (e) {
        galat = batas.aborted ? "Sinkron melewati batas waktu. Coba lagi." : teksSinkronAman(e instanceof Error ? e.message : undefined);
        simpan = { ...sumber, galat, ditemukan: k.template_spk && e instanceof SumberDiSampah ? [] : undefined };
        batasSimpan = AbortSignal.any([request.signal, AbortSignal.timeout(5000)]);
      }
      try {
        const berubah = await panggil<boolean>("hrd_simpan_sinkron_dokumen", simpan, batasSimpan);
        hasil.push({ id: k.id, nama: k.nama, jumlah, dilewati, berubah, galat, dokumen_gagal: dokumenGagal });
      } catch (e) {
        if (otomatis) throw e;
        hasil.push({ id: k.id, nama: k.nama, dilewati, dokumen_gagal: dokumenGagal, permintaan_gagal: [
          galat, teksSinkronAman(e instanceof Error ? e.message : undefined),
        ].filter(Boolean).join(" ") });
      }
    }
    return jawab({ hasil, jumlah: hasil.reduce((n, item) => n + (item.jumlah ?? 0), 0),
      berubah: hasil.filter((item) => item.berubah).length });
  } catch (e) {
    return jawab({ kategori_id: kategoriId, galat: teksSinkronAman(e instanceof Error && !batas.aborted ? e.message : undefined) }, 400);
  }
});
