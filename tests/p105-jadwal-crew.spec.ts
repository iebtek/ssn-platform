import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { hapusAkunSkenario, sesiUji, storageUji } from "./local-auth.mjs";
import { sqlP91 } from "./p91-lokal";

test("P105 · Crew berpindah jadwal dua Outlet dan tidak mendapat tab saat hanya satu Outlet", async ({ browser }, info) => {
  const kode = randomUUID().slice(0, 8);
  const alias = "qa-" + kode;
  const akun = await sesiUji(alias, "inventory", true);
  const asal = "A-" + kode;
  const lain = "B-" + kode;
  const id = "P105-" + kode;
  const nama = "Crew Uji P105";
  const data = { asal, lain, id, nama, uid: akun.user.id };
  const konteks = await browser.newContext({ ...info.project.use, storageState: storageUji(akun) });
  try {
    sqlP91(`update public.undangan u set peran='crew' from public.profil p, fixture
      where p.undangan_id=u.id and p.id=(d->>'uid')::uuid`, data);
    sqlP91(`, outlet_uji as (
        insert into hrd.outlet(id,nama)
        select d->>'asal','Outlet Uji A '||(d->>'asal') from fixture
        union all select d->>'lain','Outlet Uji B '||(d->>'lain') from fixture
        returning id
      ) insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tampil_di_web)
      select d->>'id',(d->>'uid')::uuid,o.id,d->>'nama','Staff',true
      from fixture join outlet_uji o on o.id=d->>'asal'`, data);
    sqlP91(`insert into hrd.jam_kerja_outlet(outlet_id,berlaku_mulai,jam_masuk,jam_pulang,
        toleransi_telat_menit,batas_pulang_cepat_menit,mode_lembur,nominal_lembur)
      select d->>'asal',date '1900-01-01',time '07:00',time '15:00',5::smallint,30::smallint,'per_hari',0 from fixture
      union all
      select d->>'lain',date '1900-01-01',time '10:30',time '20:30',5::smallint,30::smallint,'per_hari',0 from fixture`, data);
    sqlP91(`, versi as (
        insert into hrd.jadwal_outlet_versi(outlet_id,berlaku_mulai,alasan,peran_penyimpan)
        select o.id,hrd.hari_pengaturan_jadwal()-1,'Jadwal uji P105','hrd'
        from hrd.outlet o,fixture where o.id in (d->>'asal',d->>'lain')
        returning id,outlet_id
      ) insert into hrd.jadwal_outlet_anggota(versi_id,posisi,karyawan_id,nama,jabatan,outlet_asal,tampil,pola)
      select v.id,1,d->>'id',d->>'nama','Staff',d->>'asal',true,
        case when v.outlet_id=d->>'asal' then '1000000' else '0110000' end
      from versi v,fixture`, data);

    const page = await konteks.newPage();
    const lebar = page.viewportSize()!.width;
    await page.setViewportSize({ width: lebar, height: 720 });
    await page.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
    await page.goto("/outlet/jadwal/");
    const tabs = page.getByRole("tablist", { name: "Outlet", exact: true });
    const tabAsal = tabs.getByRole("tab", { name: /Outlet Uji A/ });
    const tabLain = tabs.getByRole("tab", { name: /Outlet Uji B/ });
    const tabel = page.getByRole("table", { name: "Jadwal Outlet", exact: true });
    const jam = page.getByText("Jam Outlet", { exact: false });
    const baris = tabel.getByRole("row").filter({ hasText: nama });
    const sel = baris.getByRole("cell");

    async function cekJadwal(waktu: string, senin: string, selasa: string, hari: string) {
      await expect(tabel).toBeVisible();
      await expect(jam).toContainText(waktu);
      await expect(sel.nth(1)).toHaveText(senin);
      await expect(sel.nth(2)).toHaveText(selasa);
      await expect(sel.last()).toHaveText(hari);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(lebar);
    }

    async function bukti(nama: string) {
      if (!process.env.P105_BUKTI || !info.project.name.startsWith("chromium")) return;
      const folder = "docs/modul/hrd/qa-screenshot/p105";
      await mkdir(folder, { recursive: true });
      await page.screenshot({ path: `${folder}/jadwal-${nama}-${lebar}-terang.png`, animations: "disabled" });
    }

    await expect(tabs.getByRole("tab")).toHaveCount(2);
    await expect(tabAsal).toHaveAttribute("aria-selected", "true");
    await cekJadwal("07.00–15.00", "Masuk", "Libur", "1");
    await bukti("outlet-asal");

    await tabLain.click();
    await expect(tabLain).toHaveAttribute("aria-selected", "true");
    await cekJadwal("10.30–20.30", "Libur", "Masuk", "2");
    await expect(jam).not.toContainText("07.00–15.00");
    await bukti("outlet-lain");

    await tabAsal.click();
    await cekJadwal("07.00–15.00", "Masuk", "Libur", "1");

    sqlP91(`delete from hrd.jadwal_outlet_anggota a using hrd.jadwal_outlet_versi v,fixture
      where a.versi_id=v.id and v.outlet_id=d->>'lain' and a.karyawan_id=d->>'id'`, data);
    await page.reload();
    await cekJadwal("07.00–15.00", "Masuk", "Libur", "1");
    await expect(tabs).toHaveCount(0);
    await bukti("satu-outlet");
  } finally {
    await konteks.close();
    sqlP91("delete from hrd.jadwal_outlet_anggota using fixture where karyawan_id=d->>'id'", data);
    sqlP91("delete from hrd.jadwal_outlet_versi using fixture where outlet_id in (d->>'asal',d->>'lain')", data);
    sqlP91("delete from hrd.jam_kerja_outlet using fixture where outlet_id in (d->>'asal',d->>'lain')", data);
    sqlP91("delete from hrd.karyawan using fixture where id=d->>'id'", data);
    sqlP91("delete from hrd.outlet using fixture where id in (d->>'asal',d->>'lain')", data);
    hapusAkunSkenario(alias);
  }
});
