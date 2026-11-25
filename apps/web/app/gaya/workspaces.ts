export type MenuGroup = { name: string; children?: string[]; legacy?: boolean };
export type Workspace = { slug: string; name: string; subtitle: string; home: string; groups: MenuGroup[] };

function staffGroups(team: string): MenuGroup[] {
  return [
    { name: "Absensi", children: [team, "Absen freelance"], legacy: true },
    { name: "Pengajuan", children: ["Perizinan", "Banding absensi", "Kompensasi"], legacy: true },
    { name: "Menu lain", children: ["Lapor kerusakan", "Data karyawan"], legacy: true },
  ];
}

export const centralKitchen: Workspace = {
  slug: "central-kitchen",
  name: "Central Kitchen",
  subtitle: "Produksi & Tim",
  home: "Beranda Central Kitchen",
  groups: [
    { name: "Stok", children: ["Daftar Stok", "Stok Opname", "Stok Terbuang"] },
    { name: "Pembelian", children: ["Purchase Order", "Faktur Pembelian", "Supplier"] },
    { name: "Bahan Baku" },
    { name: "Produksi", children: ["Acuan Produksi", "Rencana Produksi", "Log Produksi", "Daftar Log"] },
    { name: "Penjualan ke Outlet" },
    ...staffGroups("Absen Team CK"),
  ],
};
export const outlet: Workspace = {
  slug: "outlet",
  name: "Outlet",
  subtitle: "Tim Outlet",
  home: "Beranda Outlet",
  groups: staffGroups("Absen Team Outlet"),
};
export const headOffice: Workspace = {
  slug: "head-office",
  name: "Head Office",
  subtitle: "HRD & Logistik",
  home: "Dashboard Head Office",
  groups: [
    { name: "HRD", children: ["Dashboard HRD", "Rekap absen"], legacy: true },
    {
      name: "Logistik dan Maintenance",
      children: ["CheckPoint logistik", "Ambil barang", "Maintenance"],
      legacy: true,
    },
    { name: "Inventory", children: ["Request jemput barang"], legacy: true },
  ],
};
export const workspaces = [outlet, centralKitchen, headOffice];
export function slug(name: string) {
  return name.toLowerCase().replaceAll(" ", "-");
}
export function menuPath(space: Workspace, name: string) {
  if (name === space.home) return space === centralKitchen ? "/" : "/" + space.slug + "/";
  if (space === centralKitchen && name === "Daftar Stok") return "/gaya/b/stok/";
  if (space === centralKitchen && name === "Faktur Pembelian") return "/gaya/b/faktur/";
  return "/" + space.slug + "/" + slug(name) + "/";
}
export function menuItems(space: Workspace) {
  return space.groups.flatMap((group) =>
    (group.children ?? [group.name]).map((name) => ({
      name,
      group,
      path: menuPath(space, name),
    })),
  );
}
