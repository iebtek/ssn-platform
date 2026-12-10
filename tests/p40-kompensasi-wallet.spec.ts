import { expect, test, type Browser, type Page, type TestInfo } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { walletTiruan } from "../scripts/finance/wallet-tiruan.mjs";
import { pngUji } from "./foto-uji";
import { sesiUji, storageUji } from "./local-auth.mjs";
import { sqlP40, transaksiWalletP40 } from "./p40-wallet-db";

const outlet = "01";
const kategoriInduk = "beban-karyawan";
const halamanFinance = "/head-office/kompensasi/";
type MockWallet = Awaited<ReturnType<typeof walletTiruan>>;

async function siapkanKompensasi(browser: Browser, info: TestInfo) {
  expect(sqlP40(`select not exists (select from vault.secrets
    where name in ('wallet_project_url','wallet_cron_secret'));`), "Gunakan DB tanpa pemicu Wallet eksternal").toBe("t");

  const kode = randomUUID();
  const idKaryawan = kode.replaceAll("-", "");
  const akun = "p40-outlet-" + kode;
  const staf = "Staf Contoh " + kode.slice(0, 8);
  const [crew, hrd, finance] = await Promise.all([
    sesiUji("qa-p40-crew-" + kode, "inventory", true),
    sesiUji("qa-p40-hrd-" + kode, "hrd", true),
    sesiUji("qa-p40-finance-" + kode, "inventory", true),
  ]);
  const [idCrew, idFinance] = [crew, finance].map(({ user }) => {
    const id = String(user.id);
    if (!/^[a-f\d-]{36}$/.test(id)) throw new Error("ID akun uji P40 tidak valid.");
    return id;
  });
  sqlP40(`begin;
    update public.undangan u set peran=case when p.id='${idCrew}' then 'crew'::public.peran else 'finance'::public.peran end
    from public.profil p where p.undangan_id=u.id and p.id in ('${idCrew}','${idFinance}');
    insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web,akun_id) values
      ('${idKaryawan}-spv','${outlet}','Penyelia Contoh','SPV',true,'${idCrew}'),
      ('${idKaryawan}-staf','${outlet}','${staf}','Staff',true,null);
    commit;`);

  const konteks = await Promise.all([crew, hrd, finance].map((sesi) =>
    browser.newContext({ ...info.project.use, storageState: storageUji(sesi) })));
  const tutup = async () => { await Promise.all(konteks.map((satu) => satu.close())); };
  try {
    const [pengaju, pemeriksa, kasir] = await Promise.all(konteks.map((satu) => satu.newPage()));
    await pengaju.goto("/outlet/kompensasi/");
    await pengaju.getByRole("combobox", { name: "Yang tidak masuk" }).click();
    await pengaju.getByRole("option", { name: staf, exact: true }).click();
    await pengaju.getByLabel("Alasan").fill("Pengajuan uji P40 " + kode);
    await pengaju.getByRole("button", { name: "Kirim kompensasi" }).click();
    await expect(pengaju.getByText(/Pengajuan terkirim/)).toBeVisible();

    const { id, nomor } = JSON.parse(sqlP40(`select jsonb_build_object('id',id,'nomor',nomor)
      from hrd.pengajuan where pengaju='${idKaryawan}-spv';`)) as { id: string; nomor: string };
    if (!/^[a-f\d-]{36}$/.test(id)) throw new Error("ID pengajuan P40 tidak valid.");
    await expect(barisPengajuan(pengaju, nomor)).toContainText("Menunggu HRD");

    await pemeriksa.goto("/head-office/verifikasi-pengajuan/");
    await pemeriksa.getByRole("searchbox", { name: "Cari nama atau nomor" }).fill(nomor);
    await barisPengajuan(pemeriksa, nomor).getByRole("button", { name: "Aksi " + nomor }).click();
    await pemeriksa.getByRole("menuitem", { name: "Setujui" }).click();
    await pemeriksa.getByRole("dialog", { name: "Setujui pengajuan" }).getByRole("button", { name: "Setujui" }).click();
    await expect(barisPengajuan(pemeriksa, nomor)).toContainText("Disetujui");
    expect(statusAntrean(id)).toBeNull();

    await kasir.goto(halamanFinance);
    await kasir.getByRole("searchbox", { name: "Cari nama atau nomor" }).fill(nomor);
    await barisPengajuan(kasir, nomor).getByRole("button", { name: "Transfer " + nomor }).click();
    const dialog = kasir.getByRole("dialog", { name: "Transfer kompensasi" });
    await dialog.locator('input[type="file"]').setInputFiles({ name: "bukti-uji.png", mimeType: "image/png", buffer: pngUji });
    await dialog.getByRole("button", { name: "Tandai Sudah TF" }).click();
    await expect(kasir.getByText("Transfer ditandai.", { exact: true })).toBeVisible();
    await expect(barisPengajuan(kasir, nomor)).toContainText("Ditransfer");
    await expect(barisPengajuan(kasir, nomor).getByRole("cell", { name: "Belum tercatat", exact: true })).toBeVisible();
    expect(statusAntrean(id)).toEqual({ status: "belum", wallet_id: null, perlu_cocok: false, galat: null });
    expect(sqlP40(`select (bukti_tf is not null) and ditransfer is not null
      from hrd.pengajuan_kompensasi where id='${id}';`)).toBe("t");
    return { id, akun, nomor, kasir, tutup };
  } catch (error) {
    await tutup();
    throw error;
  }
}

function barisPengajuan(page: Page, nomor: string) {
  return page.getByRole("row").filter({ has: page.getByRole("cell", { name: nomor, exact: true }) });
}

function statusAntrean(id: string) {
  return JSON.parse(sqlP40(`select coalesce(
    (select jsonb_build_object('status',status,'wallet_id',wallet_id,'perlu_cocok',perlu_cocok,'galat',galat)
     from hrd.wallet_kompensasi where id='${id}'), 'null'::jsonb);`));
}

const buatWallet = (akun: string) => walletTiruan({ awalanRecord: akun + "-", kategori: [
  { id: "sub-beban-karyawan", name: "Beban Karyawan", parentId: kategoriInduk, customCategory: true },
  { id: kategoriInduk, name: "Beban Karyawan", customCategory: false },
] });

let handler: ((req: Request) => Promise<Response>) | undefined;
async function jalankanPekerja(fixture: { id: string; akun: string }, mock: MockWallet, jumlah: number) {
  await transaksiWalletP40(fixture.id, fixture.akun, async (rpc) => {
    const globalDeno = globalThis as typeof globalThis & { Deno?: unknown };
    const denoAsli = globalDeno.Deno;
    const fetchAsli = globalThis.fetch;
    const pemicu = randomUUID();
    const db = "http://p40-uji.invalid";
    const env = new Map([
      ["WALLET_MODE", "tiruan"], ["WALLET_TIRUAN_URL", mock.alamat], ["WALLET_CRON_SECRET", pemicu],
      ["SUPABASE_URL", db], ["SUPABASE_SERVICE_ROLE_KEY", "otorisasi-adapter-p40"],
    ]);
    globalDeno.Deno = {
      env: { get: (nama: string) => env.get(nama) },
      serve: (fungsi: typeof handler) => { handler = fungsi; },
    };
    globalThis.fetch = async (input, init) => {
      const alamat = new URL(String(input));
      if (alamat.origin === mock.alamat) return fetchAsli(input, init);
      const prefix = "/rest/v1/rpc/";
      if (alamat.origin !== db || !alamat.pathname.startsWith(prefix) || init?.method !== "POST") {
        throw new Error("Jaringan di luar fixture Wallet P40 ditolak.");
      }
      return rpc(alamat.pathname.slice(prefix.length), String(init.body));
    };
    try {
      if (!handler) await import("../supabase/functions/wallet-kirim/index");
      const respons = await handler!(new Request(mock.alamat, { method: "POST", headers: { "x-wallet-cron": pemicu } }));
      expect(respons.status).toBe(200);
      expect(await respons.json()).toEqual({ selesai: jumlah });
    } finally {
      globalThis.fetch = fetchAsli;
      if (denoAsli === undefined) delete globalDeno.Deno;
      else globalDeno.Deno = denoAsli;
    }
  });
}

async function cekTercatat(fixture: { id: string; nomor: string; kasir: Page }, idWallet: string) {
  expect(statusAntrean(fixture.id)).toEqual({ status: "tercatat", wallet_id: idWallet, perlu_cocok: false, galat: null });
  await fixture.kasir.reload();
  await fixture.kasir.getByRole("searchbox", { name: "Cari nama atau nomor" }).fill(fixture.nomor);
  await expect(barisPengajuan(fixture.kasir, fixture.nomor).getByRole("cell", { name: "Tercatat", exact: true })).toBeVisible();
}

test.beforeEach(({}, info) => {
  test.skip(info.project.name !== "chromium-360", "Satu profil cukup untuk alur database dan Wallet.");
});

test("P40 · Kompensasi dari layar tercatat sekali di Wallet outlet", async ({ browser }, info) => {
  const fixture = await siapkanKompensasi(browser, info);
  const mock = await buatWallet(fixture.akun);
  try {
    await jalankanPekerja(fixture, mock, 1);
    expect(mock.records).toHaveLength(1);
    const catatan = mock.records[0];
    expect(catatan).toMatchObject({
      accountId: fixture.akun, categoryId: kategoriInduk, amount: { currencyCode: "IDR", value: -40000 },
      note: expect.stringContaining(fixture.nomor),
    });
    await cekTercatat(fixture, catatan.id);
    await jalankanPekerja(fixture, mock, 0);
    expect(mock.kiriman).toHaveLength(1);
    expect(mock.records).toHaveLength(1);
  } finally {
    await Promise.all([mock.tutup(), fixture.tutup()]);
  }
});

test("P40 · Finance mencoba lagi respons Wallet putus tanpa membuat catatan ganda", async ({ browser }, info) => {
  const fixture = await siapkanKompensasi(browser, info);
  const { id, kasir, nomor } = fixture;
  const mock = await buatWallet(fixture.akun);
  try {
    mock.skenario.push("tersimpan-putus");
    await jalankanPekerja(fixture, mock, 1);
    expect(mock.records).toHaveLength(1);
    expect(statusAntrean(id)).toEqual({ status: "belum", wallet_id: null, perlu_cocok: true, galat: null });

    // Lewati waktu tunggu hanya untuk pengajuan ini. Gagalkan pencarian supaya
    // Finance harus memakai Coba lagi sebelum catatan lama dapat diakui.
    sqlP40(`update hrd.wallet_kompensasi set coba_pada=now() where id='${id}';`);
    mock.galatPencocokan(500);
    await jalankanPekerja(fixture, mock, 1);
    const galat = "Catatan belum terkonfirmasi di Wallet. Coba lagi untuk memeriksa.";
    expect(statusAntrean(id)).toEqual({ status: "gagal", wallet_id: null, perlu_cocok: true, galat });
    await kasir.reload();
    await kasir.getByRole("searchbox", { name: "Cari nama atau nomor" }).fill(nomor);
    const baris = barisPengajuan(kasir, nomor);
    await expect(baris.getByRole("cell", { name: "Gagal", exact: true })).toBeVisible();
    await baris.getByRole("button", { name: "Lihat " + nomor }).click();
    const detail = kasir.getByRole("dialog", { name: "Kompensasi" });
    await expect(detail.getByText(galat, { exact: true })).toBeVisible();
    await kasir.keyboard.press("Escape");
    await expect(detail).toBeHidden();
    await baris.getByRole("button", { name: "Coba lagi " + nomor }).click();
    await expect(baris.getByRole("cell", { name: "Belum tercatat", exact: true })).toBeVisible();
    expect(statusAntrean(id)).toEqual({ status: "belum", wallet_id: null, perlu_cocok: true, galat: null });

    mock.galatPencocokan(undefined);
    await jalankanPekerja(fixture, mock, 1);
    await cekTercatat(fixture, mock.records[0].id);
    expect(mock.jejak.filter((entri) => entri.jalur === "records").map((entri) => entri.metode))
      .toEqual(["POST", "GET", "GET"]);
    expect(mock.kiriman).toHaveLength(1);
    expect(mock.records).toHaveLength(1);
  } finally {
    await Promise.all([mock.tutup(), fixture.tutup()]);
  }
});
