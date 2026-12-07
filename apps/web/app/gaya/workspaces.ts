import type { Peran } from "@ssn/domain/peran";

export type MenuGroup = { name: string; children?: string[]; legacy?: boolean };
export type Workspace = { slug: string; name: string; subtitle: string; home: string; groups: MenuGroup[] };

export const centralKitchen: Workspace = {
  slug: "central-kitchen",
  name: "Central Kitchen",
  subtitle: "Produksi & Tim",
  home: "Beranda Central Kitchen",
  groups: [
    { name: "Data Utama", children: ["Bahan Baku", "Supplier", "Pembeli"] },
    { name: "Stok", children: ["Inventori Stok", "Stok Opname", "Stok Terbuang"] },
    { name: "Pembelian", children: ["Purchase Order", "Faktur Pembelian"] },
    { name: "Produksi", children: ["Acuan Produksi", "Acuan Packing", "Rencana Produksi", "Log Produksi"] },
    { name: "Penjualan", children: ["Harga Produk", "Penjualan"] },
  ],
};
export const outlet: Workspace = {
  slug: "outlet",
  name: "Team Outlet",
  subtitle: "Absen & data diri",
  home: "Beranda Team Outlet",
  groups: [{ name: "Panduan" }, { name: "Data diri" }],
};
export const headOffice: Workspace = {
  slug: "head-office",
  name: "Head Office",
  subtitle: "HRD & Logistik",
  home: "Dashboard Head Office",
  groups: [
    { name: "HRD", children: ["Data Karyawan"] },
    { name: "Komunikasi", children: ["Broadcast", "Dokumen"] },
    { name: "Absensi HRD", children: ["Dashboard HRD", "Rekap absen"], legacy: true },
    {
      name: "Logistik & Maintenance",
      children: ["CheckPoint logistik", "Ambil barang", "Maintenance"],
      legacy: true,
    },
    { name: "Finance", children: ["Pembayaran Supplier", "Laporan Pembayaran", "Pengaturan Wallet"] },
    { name: "Inventory", children: ["Request jemput barang"], legacy: true },
  ],
};
export const workspaces = [outlet, centralKitchen, headOffice];
export function slug(name: string) {
  return name.toLowerCase().replaceAll(" ", "-");
}
export function menuPath(space: Workspace, name: string) {
  if (name === space.home) return "/" + space.slug + "/";
  if (space.slug === centralKitchen.slug) {
    if (name === "Penjualan") return "/central-kitchen/penjualan-ke-outlet/";
    if (name === "Pembeli") return "/central-kitchen/data-pembeli/";
  }
  return "/" + space.slug + "/" + slug(name) + "/";
}
export function menuItems(space: Workspace, sertakanAcuan = true) {
  const items = space.groups.flatMap((group) =>
    (group.children ?? [group.name]).map((name) => ({
      name,
      group,
      path: menuPath(space, name),
    })),
  );
  if (sertakanAcuan && space.slug === centralKitchen.slug) {
    const group = { name: "Contoh gaya" };
    items.push(
      { name: "Contoh stok", path: "/gaya/b/stok/", group },
      { name: "Contoh faktur", path: "/gaya/b/faktur/", group },
      { name: "Contoh komponen CK", path: "/central-kitchen/contoh-komponen/", group },
    );
  }
  // Rute detail dan pengalihan tetap memakai penjaga akses, tanpa masuk menu pencarian.
  if (sertakanAcuan && space.slug === outlet.slug && space.groups.some((group) => group.name === "Panduan")) {
    const group = { name: "Panduan" };
    items.push(
      { name: "SPK", path: "/outlet/spk/", group },
      { name: "Onboarding", path: "/outlet/onboarding/", group },
      { name: "Onboarding Tim", path: "/outlet/onboarding-tim/", group },
    );
  }
  if (sertakanAcuan && space.slug === headOffice.slug && items.some((item) => item.name === "Data Karyawan")) {
    items.push({ name: "Onboarding", path: "/head-office/onboarding/", group: { name: "HRD", children: ["Data Karyawan"] } });
  }
  return items;
}

export const alamatLama = process.env.NEXT_PUBLIC_APLIKASI_LAMA_URL?.trim();
export function areaPeran(peran?: Peran, teamOutlet = false): Workspace[] {
  const pengelola = peran && ["owner", "manager", "hrd"].includes(peran);
  const team = pengelola || teamOutlet || String(peran) === "crew" ? outlet : { ...outlet, groups: [{ name: "Data diri" }] };
  if (!peran || String(peran) === "crew") return [team];
  const semua = peran === "owner" || peran === "manager";
  const grup: Partial<Record<Peran, string>> = { hrd: "HRD", logistik: "Logistik & Maintenance", inventory: "Inventory", purchasing: "Inventory", finance: "Finance" };
  const groups = semua ? [...headOffice.groups] : headOffice.groups.filter((g) => g.name === grup[peran] || (peran === "hrd" && g.name === "Absensi HRD"));
  if (peran === "hrd") groups.push(headOffice.groups.find((g) => g.name === "Komunikasi")!);
  if (peran === "manager") {
    groups.splice(0, groups.length, ...groups.map((g) => g.name === "HRD"
      ? { ...g, children: ["Data Karyawan"] }
      : g.name === "Komunikasi" ? { ...g, children: ["Broadcast"] } : g));
  }
  if (peran === "purchasing") groups.push({ name: "Finance", children: ["Laporan Pembayaran"] });
  if (peran !== "owner") {
    const finance = groups.findIndex((g) => g.name === "Finance");
    if (finance >= 0) groups[finance] = { ...groups[finance], children: groups[finance].children?.filter((nama) => nama !== "Pengaturan Wallet") };
  }
  return [team, ...(semua || peran === "inventory" || peran === "purchasing" || peran === "finance" ? [centralKitchen] : []), { ...headOffice, groups }];
}
