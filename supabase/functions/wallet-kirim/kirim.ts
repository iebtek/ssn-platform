export type Bayar = {
  akun: string;
  kompensasi?: boolean;
  metode: "qris" | "transfer" | "tunai";
  kategori: string | null;
  kategori_ambigu: boolean;
  kategori_diatur?: boolean;
  total: number;
  waktu: string;
  catatan: string;
  catatan_lama?: string | null;
  cocokkan: boolean;
  boleh_post: boolean;
  penanda?: string;
  admin?: boolean;
  hapus?: boolean;
};

export type Klaim = {
  klaim: string;
  generasi: string;
  token: string;
  bayar?: Bayar;
  hapus_id?: string;
  p44?: boolean;
};

type Pilihan = { id: string; nama: string };
type Hasil = {
  hasil: "daftar" | "tercatat" | "dihapus" | "ulang" | "terputus" | "gagal";
  kode?: string;
  id_wallet?: string;
  cocokkan?: boolean;
  tunggu?: number;
  akun?: Pilihan[];
  kategori?: Pilihan[];
};
type Pembungkus = Record<string, unknown>;
type Fetch = typeof fetch;

const menit = 60_000;
const rentang = 2 * menit;
const maxHalaman = 5;
const benarObjek = (data: unknown): data is Pembungkus => !!data && typeof data === "object" && !Array.isArray(data);
const teks = (data: unknown): data is string => typeof data === "string" && data.length > 0;
const namaKategori = (item: Pembungkus) => teks(item.customName) ? item.customName : item.name;

class MasalahWallet extends Error {
  readonly status?: number;
  constructor(status?: number) {
    super("Permintaan Wallet belum selesai.");
    this.status = status;
  }
}

export function alamatWallet(mode: string | undefined, tiruan: string | undefined) {
  if (mode === "nyata") return "https://rest.budgetbakers.com/wallet";
  if (mode !== "tiruan" || !tiruan) return null;
  const url = new URL(tiruan);
  if (url.protocol !== "http:" || !["localhost", "127.0.0.1", "host.docker.internal"].includes(url.hostname)
    || url.username || url.password || url.pathname !== "/" || url.search || url.hash) return null;
  return url.origin;
}

function jedaPembatas(respons: Response) {
  const sisa = respons.headers.get("x-ratelimit-remaining") ?? respons.headers.get("ratelimit-remaining");
  const header = respons.headers.get("retry-after");
  if (header === null && respons.status !== 429 && sisa?.trim() !== "0") return 0;
  const detik = header === null ? 60 : /^\d+$/.test(header)
    ? Number(header) : Math.ceil((Date.parse(header) - Date.now()) / 1000);
  return Number.isFinite(detik) ? Math.max(1, detik) : 60;
}

function kodeGalat(error: unknown) {
  return error instanceof MasalahWallet ? error.status : undefined;
}

async function bacaDaftar(
  muat: (params: URLSearchParams) => Promise<Response>, jenis: string, params = new URLSearchParams(),
) {
  const hasil: Pembungkus[] = [];
  params.set("limit", "100");
  let sinkron = false;
  for (let putaran = 0; putaran < maxHalaman; putaran++) {
    const respons = await muat(params);
    if (!respons.ok) throw new MasalahWallet(respons.status);
    sinkron ||= respons.headers.get("x-sync-in-progress")?.toLowerCase() === "true";
    const jawaban: unknown = await respons.json();
    if (!benarObjek(jawaban) || !Array.isArray(jawaban[jenis]) || !jawaban[jenis].every(benarObjek)) {
      throw new MasalahWallet();
    }
    hasil.push(...jawaban[jenis]);
    const berikut = jawaban.nextOffset;
    if (berikut == null) return { hasil, sinkron };
    if (typeof berikut !== "number" || !Number.isSafeInteger(berikut) || berikut <= Number(params.get("offset"))) break;
    params.set("offset", String(berikut));
  }
  throw new MasalahWallet();
}

function daftarNama(items: Pembungkus[], kategori: boolean) {
  const daftar = new Map<string, Pilihan>();
  for (const item of items) {
    if (item.archived === true || (kategori && item.enabled === false)) continue;
    const nama = kategori ? namaKategori(item) : item.name;
    if (!teks(nama) || !teks(item.id)) throw new MasalahWallet();
    daftar.set(item.id, { id: item.id, nama });
  }
  return [...daftar.values()];
}

export async function kerjakanWallet(
  tugas: Klaim, dasar: string, kuota: () => Promise<boolean>, ambil: Fetch = fetch,
  timeout = 6000,
): Promise<Hasil> {
  let tunggu = 0;
  const hasil = (isi: Hasil): Hasil => ({ ...isi, ...(tunggu ? { tunggu } : {}) });
  async function panggil(jalur: string, query: URLSearchParams, body?: object, method = body === undefined ? "GET" : "POST") {
    if (tunggu || !await kuota()) throw new MasalahWallet(429);
    const respons = await ambil(dasar + "/v1/api/" + jalur + "?" + query, {
      method,
      headers: { authorization: "Bearer " + tugas.token, "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(timeout),
      redirect: "error",
    });
    tunggu = jedaPembatas(respons);
    return respons;
  }

  async function hapusRecord(id: string): Promise<Hasil> {
    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(id)) return hasil({ hasil: "gagal", kode: "id_hapus_tidak_valid" });
    try {
      const cek = await panggil("records/references", new URLSearchParams({ id }));
      if (!cek.ok) throw new MasalahWallet(cek.status);
      if (cek.headers.get("x-sync-in-progress")?.toLowerCase() === "true") return hasil({ hasil: "ulang" });
      const referensi: unknown = await cek.json();
      const record = benarObjek(referensi) && Object.hasOwn(referensi, id) ? referensi[id] : undefined;
      if (!benarObjek(record) || record.error !== undefined) return hasil({ hasil: "gagal", kode: "hapus_tidak_pasti" });
      if (Object.values(record).some((item) => !benarObjek(item) || item.total !== 0 || item.hasMore !== false))
        return hasil({ hasil: "gagal", kode: "masih_dirujuk" });
      const respons = await panggil("records", new URLSearchParams(), { ids: [id] }, "DELETE");
      if (!respons.ok) throw new MasalahWallet(respons.status);
      const data = await respons.json();
      const baris = data?.results?.length === 1 ? data.results[0] : null;
      if (baris?.inputIndex === 0 && baris.success === true && (baris.id === undefined || baris.id === id))
        return hasil({ hasil: "dihapus" });
      if (baris?.errorType === "client_error") return hasil({ hasil: "gagal", kode: "hapus_tidak_pasti" });
      return hasil({ hasil: "ulang" });
    } catch (error) {
      const status = kodeGalat(error);
      if (status === 401 || status === 403) return hasil({ hasil: "terputus" });
      if (status && status < 500 && status !== 408 && status !== 429 && status !== 409)
        return hasil({ hasil: "gagal", kode: "hapus_tidak_pasti" });
      return hasil({ hasil: "ulang" });
    }
  }

  if (tugas.hapus_id !== undefined) return hapusRecord(tugas.hapus_id);

  const bayar = tugas.bayar;
  if (!bayar) {
    try {
      const akun = await bacaDaftar((q) => panggil("accounts", q), "accounts");
      const kategori = await bacaDaftar((q) => panggil("categories", q), "categories");
      if (akun.sinkron || kategori.sinkron) return hasil({ hasil: "ulang" });
      return hasil({ hasil: "daftar", akun: daftarNama(akun.hasil, false), kategori: daftarNama(kategori.hasil, true) });
    } catch (error) {
      const status = kodeGalat(error);
      return hasil({ hasil: status === 401 || status === 403 ? "terputus" : "ulang" });
    }
  }

  if (bayar.cocokkan || bayar.catatan_lama) {
    const waktu = Date.parse(bayar.waktu);
    try {
      const cocok = new Set<string>();
      if (bayar.penanda) {
        const penanda = bayar.penanda;
        const daftar = await bacaDaftar((q) => panggil("records", q), "records",
          new URLSearchParams({ accountId: bayar.akun, note: (bayar.admin ? "eq." : "contains.") + penanda }));
        if (daftar.sinkron) throw new MasalahWallet();
        for (const row of daftar.hasil) {
          if (!teks(row.id) || typeof row.note !== "string" || !teks(row.accountId)) throw new MasalahWallet();
          if (row.accountId === bayar.akun && (bayar.admin ? row.note === penanda
            : !row.note.startsWith("Biaya admin · ") && row.note.endsWith(penanda))) cocok.add(row.id);
        }
      }
      const catatan = bayar.catatan_lama && bayar.catatan_lama !== bayar.catatan
        ? [bayar.catatan_lama, bayar.catatan] : [bayar.catatan];
      const catatanPencarian = bayar.hapus ? []
        : bayar.penanda ? (bayar.catatan_lama ? [bayar.catatan_lama] : []) : catatan;
      for (const note of catatanPencarian) {
        const params = new URLSearchParams({ accountId: bayar.akun, amount: "eq." + -bayar.total, note: "eq." + note });
        params.append("recordDate", "gte." + new Date(waktu - rentang).toISOString());
        params.append("recordDate", "lte." + new Date(waktu + rentang).toISOString());
        const daftar = await bacaDaftar((q) => panggil("records", q), "records", params);
        if (daftar.sinkron) throw new MasalahWallet();
        for (const row of daftar.hasil) {
          if (!teks(row.id) || !teks(row.accountId) || !teks(row.recordDate) || !benarObjek(row.amount)
            || typeof row.amount.value !== "number" || !teks(row.amount.currencyCode)) throw new MasalahWallet();
          if (row.accountId === bayar.akun && row.amount.value === -bayar.total && row.amount.currencyCode === "IDR"
            && Number.isFinite(Date.parse(row.recordDate)) && Math.abs(Date.parse(row.recordDate) - waktu) <= rentang
            && row.note === note) cocok.add(row.id);
        }
        if (cocok.size > 1) throw new MasalahWallet();
      }
      if (cocok.size === 1) {
        const id = [...cocok][0];
        if (bayar.hapus) return { ...await hapusRecord(id), cocokkan: true };
        return hasil({ hasil: "tercatat", id_wallet: id });
      }
      if (bayar.penanda && !bayar.boleh_post) return hasil({ hasil: "ulang", cocokkan: true });
    } catch (error) {
      const status = kodeGalat(error);
      if (status === 401 || status === 403) return hasil({ hasil: "terputus", cocokkan: true });
      return hasil({ hasil: bayar.penanda ? "ulang" : "gagal", kode: "tidak_pasti",
        cocokkan: !bayar.penanda || bayar.cocokkan || !!bayar.hapus });
    }
  }

  if (!bayar.boleh_post) return hasil(bayar.kompensasi
    ? { hasil: "gagal", kode: "tidak_pasti", cocokkan: true } : { hasil: "gagal" });
  if (bayar.kategori_ambigu) return hasil({ hasil: "gagal", kode: "kategori_ambigu" });
  if (bayar.total <= 0 && (bayar.kompensasi || bayar.kategori)) return hasil({ hasil: "gagal", kode: "jumlah_nol" });
  let kategori = bayar.kategori;
  let labelId: string | undefined;
  try {
    if (bayar.kompensasi && !bayar.kategori_diatur) {
      const daftar = await bacaDaftar((q) => panggil("categories", q), "categories");
      if (daftar.sinkron) return hasil({ hasil: "ulang" });
      const kandidat = daftar.hasil.filter((item) => {
        const nama = namaKategori(item);
        return item.archived !== true && item.enabled !== false && teks(nama) && nama.trim().toLowerCase() === "beban karyawan";
      });
      // OpenAPI menghilangkan parentId untuk kategori dasar. customCategory=false menegaskan tipe itu.
      if (kandidat.some(({ parentId, customCategory }) => parentId !== null && !teks(parentId)
        && !(parentId === undefined && customCategory === false))) {
        return hasil({ hasil: "gagal", kode: "hierarki_kategori" });
      }
      const induk = daftarNama(kandidat.filter((item) => item.customCategory !== true && item.parentId == null), true);
      if (induk.length > 1) return hasil({ hasil: "gagal", kode: "kategori_ambigu" });
      kategori = induk[0]?.id ?? null;
    } else if (!bayar.kompensasi && kategori) {
      const daftar = await bacaDaftar((q) => panggil("labels", q), "labels");
      if (daftar.sinkron) return hasil({ hasil: "ulang" });
      const metode = bayar.metode.toLowerCase();
      const cocok = daftarNama(daftar.hasil, false).filter(({ nama }) => nama.trim().toLowerCase() === metode);
      if (cocok.length !== 1) return hasil({ hasil: "gagal", kode: "label_hilang" });
      labelId = cocok[0].id;
    }
  } catch (error) {
    const status = kodeGalat(error);
    return hasil({ hasil: status === 401 || status === 403 ? "terputus" : "ulang" });
  }
  if (!kategori) return hasil({ hasil: "gagal", kode: "kategori_hilang" });
  try {
    const respons = await panggil("records", new URLSearchParams({ returnData: "false" }), [{
      accountId: bayar.akun,
      amount: { value: -bayar.total, currencyCode: "IDR" },
      recordDate: new Date(bayar.waktu).toISOString(),
      ...(labelId ? { labelIds: [labelId] } : {}),
      categoryId: kategori,
      recordState: "cleared",
      note: bayar.catatan,
    }]);
    if (respons.status === 401 || respons.status === 403) return hasil({ hasil: "terputus" });
    if (respons.status === 429) return hasil({ hasil: "ulang" });
    if (respons.status === 409) {
      const detail = await respons.json();
      if (detail?.error === "init_sync_in_progress") {
        const menitSinkron = Number(detail.retry_after_minutes);
        tunggu = Math.max(tunggu, Number.isFinite(menitSinkron) && menitSinkron > 0 ? Math.ceil(menitSinkron * 60) : 300);
        return hasil({ hasil: "ulang" });
      }
      return hasil({ hasil: "ulang", cocokkan: true });
    }
    if (respons.status >= 400 && respons.status < 500 && respons.status !== 408) {
      return hasil({ hasil: "gagal", kode: "ditolak" });
    }
    if (respons.ok) {
      const data = await respons.json();
      const baris = data?.results?.length === 1 ? data.results[0] : null;
      if (baris?.inputIndex === 0 && baris.success === true && teks(baris.id)) {
        return hasil({ hasil: "tercatat", id_wallet: baris.id });
      }
      if (baris?.inputIndex === 0 && baris.success === false && baris.errorType === "client_error") {
        return hasil({ hasil: "gagal", kode: "ditolak" });
      }
    }
    return hasil({ hasil: "ulang", cocokkan: true });
  } catch (error) {
    // Putus setelah POST mungkin terjadi setelah Wallet sudah menyimpan.
    return hasil({ hasil: "ulang", cocokkan: kodeGalat(error) !== 429 });
  }
}
