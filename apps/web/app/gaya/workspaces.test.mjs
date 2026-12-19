import assert from "node:assert/strict";
import { test } from "node:test";
import { areaPeran, menuItems, workspaceAwal } from "./workspaces.ts";

const dasar = ["Panduan", "Data diri"];
const lengkap = ["Absensi", "Panduan", "Pengajuan", "Lapor kerusakan", "Data diri"];
for (const tertaut of [false, true]) {
  for (const peran of ["owner", "manager", "hrd", "crew", "finance", "logistik", "inventory"]) {
    test(`${peran}, tertaut = ${tertaut}`, () => {
      const crew = areaPeran(peran, tertaut).find(({ slug }) => slug === "outlet");
      const diharapkan = peran === "owner" || peran === "crew" ? lengkap
        : ["manager", "hrd"].includes(peran) ? tertaut ? lengkap.filter((g) => g !== "Lapor kerusakan") : dasar
          : tertaut ? dasar : ["Data diri"];
      assert.deepEqual(crew.groups.map(({ name }) => name), diharapkan);
      assert.ok(!menuItems(crew).some(({ name }) => name === "Kompensasi"));
    });
  }
}

test("Kompensasi tetap mengikuti penanda yang sudah ada", () => {
  assert.ok(menuItems(areaPeran("crew", true, true)[0]).some(({ name }) => name === "Kompensasi"));
});

test("beranda awal mengikuti peran aktif dan ruang kerja yang diizinkan", () => {
  const tujuan = {
    owner: "head-office", manager: "head-office", hrd: "head-office", logistik: "head-office",
    finance: "head-office", inventory: "central-kitchen", purchasing: "central-kitchen", crew: "outlet",
  };
  for (const [peran, slug] of Object.entries(tujuan)) {
    assert.equal(workspaceAwal(areaPeran(peran), peran).slug, slug, peran);
  }
});
