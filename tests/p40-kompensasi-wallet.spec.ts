import { formatNamaOrang } from "../packages/domain/src/hrd/nama";
import { expect, test, type Browser, type Page, type TestInfo } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { walletTiruan } from "../scripts/finance/wallet-tiruan.mjs";
import { pngUji } from "./foto-uji";
import { denganWalletEdge } from "./fixture-wallet-edge";
import { sesiUji, storageUji } from "./local-auth.mjs";
import { sqlP40, transaksiWalletP40 } from "./p40-wallet-db";

const outlet = "01";
const kategoriInduk = "beban-karyawan";
const halamanFinance = "/head-office/kompensasi/";
type MockWallet = Awaited<ReturnType<typeof walletTiruan>>;

test.describe.configure({ mode: "serial" });

async function siapkanKompensasi(browser: Browser, info: TestInfo) {
  expect(sqlP40(`select not exists (select from vault.secrets
    where name in ('wallet_project_url','wallet_cron_secret'));`), "Gunakan DB tanpa pemicu Wallet eksternal").toBe("t");

  const kode = randomUUID();
  const idKaryawan = kode.replaceAll("-", "");
  const akun = "p40-outlet-" + kode;
  const staf = formatNamaOrang("Staf Contoh " + kode.slice(0, 8));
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
    insert into hrd.karyawan_rahasia(karyawan_id,nomor_rekening)
      values ('${idKaryawan}-spv',repeat('7',8));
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
    const baris = barisPengajuan(kasir, nomor);
    const menu = baris.getByRole("button", { name: "Aksi " + nomor, exact: true });
    await menu.click();
    await kasir.getByRole("menuitem", { name: "Lihat detail pengajuan", exact: true }).click();
    const detail = kasir.getByRole("dialog", { name: "Kompensasi", exact: true });
    await expect(detail.getByText("Pengajuan uji P40 " + kode, { exact: true })).toBeVisible();
    const rincian = detail.locator("dl");
    await expect(rincian.locator("dt")).toContainText(["Pengaju", "No. pengajuan", "Tanggal", "Jenis", "Yang tidak masuk", "Nominal"]);
    await expect(rincian.locator("dd")).toContainText(["Penyelia Contoh", nomor, "Kompensasi · 1 orang tidak masuk", staf]);
    await expect(rincian.locator("dt").nth(4)).toHaveText("Yang tidak masuk");
    await expect(rincian.locator("dd").nth(4)).toHaveText(staf);
    await expect(detail.getByRole("button", { name: /^Lihat bukti/ })).toHaveCount(0);
    await detail.getByRole("button", { name: "Tutup", exact: true }).click();
    await menu.click();
    await kasir.getByRole("menuitem", { name: "Bayar", exact: true }).click();
    const dialog = kasir.getByRole("dialog", { name: "Bayar" });
    await dialog.locator('input[type="file"]').setInputFiles({ name: "bukti-uji.png", mimeType: "image/png", buffer: pngUji });
    const akunSebelum = sqlP40(`select coalesce(akun,'') from hrd.wallet_outlet where outlet_id='${outlet}'`);
    const akunSQL = "'" + akunSebelum.replaceAll("'", "''") + "'";
    sqlP40(`begin;
      insert into fin.wallet_akun_diizinkan(id_akun,nama) values ('${akun}','Wallet Outlet P40');
      insert into hrd.wallet_outlet(outlet_id,akun) values ('${outlet}','${akun}')
        on conflict (outlet_id) do update set akun=excluded.akun;
      commit;`);
    try {
      await dialog.getByRole("button", { name: "Bayar", exact: true }).click();
      await expect(barisPengajuan(kasir, nomor)).toContainText("Sudah dibayar");
    } finally {
      sqlP40(`begin;
        ${akunSebelum ? `update hrd.wallet_outlet set akun=${akunSQL} where outlet_id='${outlet}';`
          : `delete from hrd.wallet_outlet where outlet_id='${outlet}';`}
        delete from fin.wallet_akun_diizinkan where id_akun='${akun}';
        commit;`);
    }
    await expect(barisPengajuan(kasir, nomor).getByRole("cell", { name: "Menunggu Wallet", exact: true })).toBeVisible();
    expect(statusAntrean(id)).toEqual({ status: "belum", wallet_id: null, perlu_cocok: false, galat: null });
    expect(sqlP40(`select (bukti_tf is not null) and ditransfer is not null
      from hrd.pengajuan_kompensasi where id='${id}';`)).toBe("t");
    return { id, akun, nomor, kasir, tutup, idFinance };
  } catch (error) {
    await tutup();
    throw error;
  }
}

function barisPengajuan(page: Page, nomor: string) {
  return page.getByRole("row").filter({ has: page.getByText(nomor, { exact: true }) });
}

function statusAntrean(id: string) {
  return JSON.parse(sqlP40(`select coalesce(
    (select jsonb_build_object('status',case c.status when 'menunggu' then 'belum' else c.status end,
      'wallet_id',c.wallet_id,'perlu_cocok',c.perlu_cocok,'galat',c.galat)
      from fin.wallet_catatan c join fin.wallet_bayar b on b.id=c.bayar
      where b.kompensasi='${id}' and b.batal_pada is null and not c.admin),
    (select jsonb_build_object('status',status,'wallet_id',wallet_id,'perlu_cocok',perlu_cocok,'galat',galat)
     from hrd.wallet_kompensasi where id='${id}'), 'null'::jsonb);`));
}

const buatWallet = (akun: string) => walletTiruan({ awalanRecord: akun + "-", kategori: [
  { id: "sub-beban-karyawan", name: "Beban Karyawan", parentId: kategoriInduk, customCategory: true },
  { id: kategoriInduk, name: "Beban Karyawan", customCategory: false },
] });

async function jalankanPekerja(fixture: { id: string; akun: string }, mock: MockWallet, jumlah: number) {
  await transaksiWalletP40(fixture.id, fixture.akun, async (rpc) => {
    const fetchAsli = globalThis.fetch;
    const pemicu = randomUUID();
    const db = "http://p40-uji.invalid";
    const env = new Map([
      ["WALLET_MODE", "tiruan"], ["WALLET_TIRUAN_URL", mock.alamat], ["WALLET_CRON_SECRET", pemicu],
      ["SUPABASE_URL", db], ["SUPABASE_SERVICE_ROLE_KEY", "otorisasi-adapter-p40"],
    ]);
    await denganWalletEdge(env, async (input, init) => {
      const alamat = new URL(String(input));
      if (alamat.origin === mock.alamat) return fetchAsli(input, init);
      const prefix = "/rest/v1/rpc/";
      if (alamat.origin !== db || !alamat.pathname.startsWith(prefix) || init?.method !== "POST") {
        throw new Error("Jaringan di luar fixture Wallet P40 ditolak.");
      }
      return rpc(alamat.pathname.slice(prefix.length), String(init.body));
    }, async (web) => {
      const respons = await web(new Request(mock.alamat, { method: "POST", headers: { "x-wallet-cron": pemicu } }));
      expect(respons.status).toBe(200);
      expect(await respons.json()).toEqual({ selesai: jumlah });
    });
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
    sqlP40(`update fin.wallet_catatan c set coba_pada=now() from fin.wallet_bayar b where b.id=c.bayar and b.kompensasi='${id}';`);
    mock.galatPencocokan(500);
    await jalankanPekerja(fixture, mock, 1);
    expect(statusAntrean(id)).toMatchObject({ status: "belum", perlu_cocok: true });
    sqlP40(`update fin.wallet_catatan c set mulai=now()-interval '25 hours' from fin.wallet_bayar b
      where b.id=c.bayar and b.kompensasi='${id}';`);
    await jalankanPekerja(fixture, mock, 0);
    const galat = "Wallet belum selesai setelah 24 jam.";
    expect(statusAntrean(id)).toEqual({ status: "gagal", wallet_id: null, perlu_cocok: true, galat });
    await kasir.reload();
    await kasir.getByRole("searchbox", { name: "Cari nama atau nomor" }).fill(nomor);
    const baris = barisPengajuan(kasir, nomor);
    await expect(baris.getByText("Gagal", { exact: true })).toBeVisible();
    await expect(baris.getByText("Gagal", { exact: true }).locator("..")).toHaveAttribute("title", galat);
    await baris.getByRole("button", { name: "Aksi " + nomor }).click();
    await kasir.getByRole("menuitem", { name: "Coba lagi catat Wallet", exact: true }).click();
    await expect(kasir.getByRole("dialog").getByText(galat, { exact: true })).toBeVisible();
    await kasir.getByRole("dialog").getByRole("button", { name: "Kirim ulang" }).click();
    await expect(baris.getByRole("cell", { name: "Menunggu Wallet", exact: true })).toBeVisible();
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

test("P57 · Wallet menahan pembayaran ulang M2 lewat 24 jam sampai catatan Kompensasi lama terhapus", async ({ browser }, info) => {
  const fixture = await siapkanKompensasi(browser, info);
  const { id, akun, idFinance } = fixture;
  const mock = await buatWallet(akun);
  try {
    await jalankanPekerja(fixture, mock, 1);
    const idLama = mock.records[0].id;
    // Catatan independen juga memastikan tiruan yang memakai panjang daftar
    // untuk ID tidak mendaur ulang ID catatan yang baru dihapus.
    const idLain = "catatan-outlet-lain";
    mock.records.push({ id: idLain, accountId: "akun-lain", note: "Uji catatan lain" });
    const pembayaranLama = sqlP40(`select id from fin.wallet_bayar where kompensasi='${id}' and batal_pada is null;`);
    expect(pembayaranLama).toMatch(/^[a-f\d-]{36}$/);
    sqlP40(`begin;
      select set_config('request.jwt.claim.sub',(
        select p.id::text from public.profil p join public.undangan u on u.id=p.undangan_id
        join auth.users a on a.id=p.id and lower(a.email)=u.alamat
        where u.peran='owner' and u.aktif limit 1),true);
      select fin_wallet_p44_tindakan(jsonb_build_object('jenis','kompensasi','aksi','batal',
        'id','${id}','wallet_bayar','${pembayaranLama}','alasan','Uji riwayat Wallet P57'));
      select set_config('request.jwt.claim.sub','${idFinance}',true);
      select hrd_m2_transfer(jsonb_build_object('id','${id}','bukti',(
        select bukti_transfer from fin.wallet_bayar where id='${pembayaranLama}')));
      update fin.wallet_bayar set akun='${akun}' where kompensasi='${id}' and batal_pada is null;
      update fin.wallet_catatan set coba_pada='infinity' where bayar='${pembayaranLama}';
      commit;`);
    expect(sqlP40(`select not exists(select from hrd.p57_kompensasi_bukti p
      join fin.wallet_bayar b on b.id=p.wallet_bayar where b.kompensasi='${id}' and b.batal_pada is null);`)).toBe("t");
    await jalankanPekerja(fixture, mock, 0);
    expect(mock.records.map((r) => r.id)).toEqual([idLama, idLain]);
    expect(mock.kiriman).toHaveLength(1);

    const pembayaranBaru = sqlP40(`select id from fin.wallet_bayar where kompensasi='${id}' and batal_pada is null;`);
    expect(pembayaranBaru).toMatch(/^[a-f\d-]{36}$/);
    sqlP40(`update fin.wallet_catatan set mulai=now()-interval '25 hours'
      where bayar in ('${pembayaranLama}','${pembayaranBaru}');`);
    await jalankanPekerja(fixture, mock, 0);
    expect(sqlP40(`select status from fin.wallet_catatan where bayar='${pembayaranLama}';`)).toBe("gagal_hapus");
    expect(sqlP40(`select status='menunggu' and mulai<now()-interval '24 hours' and upaya=0 and galat is null
      from fin.wallet_catatan where bayar='${pembayaranBaru}';`)).toBe("t");
    expect(mock.records.map((r) => r.id)).toEqual([idLama, idLain]);
    expect(mock.kiriman).toHaveLength(1);

    sqlP40(`begin;
      select set_config('request.jwt.claim.sub',(
        select p.id::text from public.profil p join public.undangan u on u.id=p.undangan_id
        join auth.users a on a.id=p.id and lower(a.email)=u.alamat
        where u.peran='owner' and u.aktif limit 1),true);
      select fin_wallet_p44_tindakan(jsonb_build_object('jenis','kompensasi','aksi','ulang_hapus',
        'id','${id}','wallet_bayar','${pembayaranLama}'));
      commit;`);
    await jalankanPekerja(fixture, mock, 2);
    expect(sqlP40(`select baru.status='tercatat' and lama.status='selesai'
      and baru.mulai>=lama.mulai and baru.mulai>now()-interval '1 minute'
      from fin.wallet_catatan baru cross join fin.wallet_catatan lama
      where baru.bayar='${pembayaranBaru}' and lama.bayar='${pembayaranLama}';`)).toBe("t");
    expect(mock.jejak.filter(({ jalur }) => jalur === "records").map(({ metode }) => metode))
      .toEqual(["POST", "DELETE", "POST"]);
    expect(mock.records.map((r) => r.id)).toEqual([idLain, expect.any(String)]);
    expect(mock.records[1].id).not.toBe(idLama);
  } finally {
    await Promise.all([mock.tutup(), fixture.tutup()]);
  }
});
