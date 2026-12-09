import { expect, test } from "@playwright/test";
import { kerjakanWallet, type Klaim } from "../supabase/functions/wallet-kirim/kirim";
import { walletTiruan } from "../scripts/finance/wallet-tiruan.mjs";

const bayar = {
  akun:"contoh-b",metode:"transfer",kategori:null,kategori_ambigu:false,kompensasi:true,total:40000,
  waktu:"2026-12-10T08:00:00Z",catatan:"Kompensasi HRD · KP-20261210-001",cocokkan:false,boleh_post:true,
} satisfies NonNullable<Klaim["bayar"]>;
const tugas = { klaim:"klaim-uji",generasi:"generasi-uji",token:["wallet","uji"].join("-"),bayar };
const induk = { id:"induk-uji",name:"Beban Karyawan",customName:true,customCategory:false };
const anak = { id:"anak-uji",name:"Beban Karyawan",customCategory:true,parentId:"induk-uji" };
const kuota = async () => true;

test("P37 Wallet memakai kategori induk dan mencocokkan kiriman putus tanpa POST kedua",async ({},info) => {
  test.skip(info.project.name !== "chromium-360","uji HTTP cukup sekali");
  const mock = await walletTiruan();
  const jaringan: typeof fetch = async (input,init) => String(input).includes("/categories?")
    ? Response.json({ categories:[anak,induk] }) : fetch(input,init);
  try {
    mock.skenario.push("tersimpan-putus");
    await expect(kerjakanWallet(tugas,mock.alamat,kuota,jaringan)).resolves.toMatchObject({ hasil:"ulang",cocokkan:true });
    const ulang = { ...tugas,bayar:{ ...bayar,cocokkan:true } };
    await expect(kerjakanWallet(ulang,mock.alamat,kuota,jaringan)).resolves.toMatchObject({ hasil:"tercatat",id_wallet:"record-1" });
    expect(mock.records).toHaveLength(1);
    expect(mock.kiriman).toHaveLength(1);
    expect(mock.kiriman[0][0]).toMatchObject({ accountId:"contoh-b",categoryId:"induk-uji",amount:{ currencyCode:"IDR",value:-40000 } });
    expect(mock.jejak.every((r: { jalur: string }) => r.jalur === "records")).toBe(true);
  } finally { await mock.tutup(); }
});

test("P37 Wallet pulih setelah POST timeout tanpa menyimpan",async ({},info) => {
  test.skip(info.project.name !== "chromium-360","uji HTTP cukup sekali");
  const mock = await walletTiruan();
  const jaringan: typeof fetch = async (input,init) => String(input).includes("/categories?")
    ? Response.json({ categories:[induk] }) : fetch(input,init);
  try {
    mock.skenario.push("tunggu");
    await expect(kerjakanWallet(tugas,mock.alamat,kuota,jaringan,500)).resolves.toMatchObject({ hasil:"ulang",cocokkan:true });
    expect(mock.kiriman).toHaveLength(1);
    expect(mock.records).toHaveLength(0);
    const ulang = { ...tugas,bayar:{ ...bayar,cocokkan:true } };
    mock.galatPencocokan(500);
    await expect(kerjakanWallet(ulang,mock.alamat,kuota,jaringan)).resolves.toMatchObject({ hasil:"gagal",kode:"tidak_pasti",cocokkan:true });
    expect(mock.kiriman).toHaveLength(1);
    mock.galatPencocokan(undefined);
    await expect(kerjakanWallet(ulang,mock.alamat,kuota,jaringan)).resolves.toMatchObject({ hasil:"tercatat",id_wallet:"record-1" });
    expect(mock.jejak.map(({ metode }) => metode)).toEqual(["POST","GET","GET","POST"]);
    expect(mock.records).toHaveLength(1);
  } finally { await mock.tutup(); }
});

test("P37 Wallet menahan ketika kategori induk hilang atau kiriman lama belum terkonfirmasi",async ({},info) => {
  test.skip(info.project.name !== "chromium-360","uji HTTP cukup sekali");
  const mock = await walletTiruan();
  const jaringan: typeof fetch = async (input,init) => String(input).includes("/categories?")
    ? Response.json({ categories:[anak] }) : fetch(input,init);
  try {
    await expect(kerjakanWallet(tugas,mock.alamat,kuota,jaringan)).resolves.toMatchObject({ hasil:"gagal",kode:"kategori_hilang" });
    await expect(kerjakanWallet({ ...tugas,bayar:{ ...bayar,cocokkan:true,boleh_post:false } },mock.alamat,kuota,jaringan))
      .resolves.toMatchObject({ hasil:"gagal",kode:"tidak_pasti",cocokkan:true });
    expect(mock.kiriman).toHaveLength(0);
  } finally { await mock.tutup(); }
});

test("P37 Wallet menolak nama yang cocok tanpa penanda hierarki kategori",async ({},info) => {
  test.skip(info.project.name !== "chromium-360","uji HTTP cukup sekali");
  const mock = await walletTiruan();
  const jaringan: typeof fetch = async (input,init) => String(input).includes("/categories?")
    ? Response.json({ categories:[{ id:"tanpa-hierarki",name:"Beban Karyawan" },induk] }) : fetch(input,init);
  try {
    await expect(kerjakanWallet(tugas,mock.alamat,kuota,jaringan)).resolves.toEqual({ hasil:"gagal",kode:"hierarki_kategori" });
    expect(mock.kiriman).toHaveLength(0);
  } finally { await mock.tutup(); }
});
