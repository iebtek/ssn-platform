import type { Peran } from "@ssn/domain/peran";

type Submenu = { name: string; children: string[] };
export type MenuGroup = { name: string; children?: string[]; subgroups?: Submenu[]; legacy?: boolean };
export type Workspace = { slug: string; name: string; subtitle: string; home: string; groups: MenuGroup[]; bolehFreelance?: boolean };

export const centralKitchen: Workspace = {
  slug: "central-kitchen",
  name: "Central Kitchen",
  subtitle: "Operasional dapur",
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
  name: "Crew",
  subtitle: "Aktivitas karyawan",
  home: "Beranda Crew",
  bolehFreelance: true,
  groups: [
    { name: "Data Utama", children: ["Daftar Outlet"] },
    { name: "Absensi", children: ["Riwayat absen", "Jadwal"] },
    { name: "Panduan" },
    { name: "Pengajuan", children: ["Pengajuan saya", "Perizinan", "Banding", "Kompensasi"] },
    { name: "Lapor kerusakan" },
    { name: "Data diri", children: ["Data diri", "Payslip saya"] },
  ],
};
const menuPenyesuaian = "Tunjangan/Penyesuaian";

export function bolehKelolaSeblakBerkah(peran: Peran | "crew") {
  return ["owner", "manager", "hrd"].includes(peran);
}

export const headOffice: Workspace = {
  slug: "head-office",
  name: "Head Office",
  subtitle: "Operasional kantor",
  home: "Dashboard Head Office",
  groups: [
    {
      name: "HRD",
      children: ["Beranda HRD", "Data Karyawan", "Freelance", "Verifikasi pengajuan", "Jadwal"],
      subgroups: [
        { name: "Absensi", children: ["Rekap absen", "Periksa foto"] },
        { name: "Gaji", children: ["Periode gaji", menuPenyesuaian, "Komponen Gaji"] },
      ],
    },
    { name: "Komunikasi", children: ["Broadcast", "Dokumen"] },
    { name: "Maintenance", children: ["Maintenance", "Tugas maintenance"] },
    { name: "Logistik", children: ["Checkpoint Logistik", "Pengantaran barang", "Laporan CheckPoint", "Atur rute"] },
    { name: "Finance", children: ["Pembayaran Supplier", "Pembayaran karyawan", "Pengaturan Wallet"] },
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
  if (space.slug === headOffice.slug && name === "Beranda HRD") return "/head-office/dashboard-hrd/";
  if (space.slug === headOffice.slug && name === menuPenyesuaian) return "/head-office/tunjangan-penyesuaian/";
  if (space.slug === headOffice.slug && name === "Checkpoint Logistik") return alamatCheckPoint;
  if (space.slug === headOffice.slug && name === "Pembayaran karyawan") return alamatPembayaranKaryawan;
  return "/" + space.slug + "/" + slug(name) + "/";
}
export function namaMenuGrup(group: MenuGroup): string[] {
  return [
    ...(group.children ?? (group.subgroups ? [] : [group.name])),
    ...(group.subgroups?.flatMap(({ children }) => children) ?? []),
  ];
}

type MenuItem = { name: string; group: MenuGroup; subgroup?: Submenu; path: string };

export function menuItems(space: Workspace, sertakanAcuan = true) {
  const items: MenuItem[] = space.groups.flatMap((group) =>
    namaMenuGrup(group).map((name) => ({
      name,
      group,
      subgroup: group.subgroups?.find(({ children }) => children.includes(name)),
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
  const grupAbsen = space.slug === outlet.slug && space.groups.find((group) => group.name === "Absensi");
  if (sertakanAcuan && grupAbsen) {
    items.push({ name: "Absen", path: "/outlet/absen/", group: grupAbsen });
  }
  if (sertakanAcuan && space.bolehFreelance && grupAbsen) {
    items.push({ name: "Freelance", path: "/outlet/freelance/", group: grupAbsen });
  }
  if (sertakanAcuan && space.slug === outlet.slug && space.groups.some((group) => group.name === "Panduan")) {
    const group = { name: "Panduan" };
    items.push(
      { name: "SPK", path: "/outlet/spk/", group },
      { name: "Onboarding", path: "/outlet/onboarding/", group },
      { name: "Onboarding Tim", path: "/outlet/onboarding-tim/", group },
    );
  }
  const komponenGaji = sertakanAcuan && space.slug === headOffice.slug && items.find((item) => item.name === "Komponen Gaji");
  if (komponenGaji) {
    items.push(
      { ...komponenGaji, path: "/head-office/pengaturan-gaji/" },
      { ...komponenGaji, path: "/head-office/seblak-berkah/" },
    );
  }
  const jadwal = sertakanAcuan && space.slug === headOffice.slug && items.find((item) => item.name === "Jadwal");
  if (jadwal) {
    const name = "Pengaturan jadwal";
    items.push({ name, path: menuPath(space, name), group: jadwal.group });
  }
  if (sertakanAcuan && space.slug === headOffice.slug && items.some((item) => item.name === "Data Karyawan")) {
    items.push({ name: "Onboarding", path: "/head-office/onboarding/", group: { name: "HRD", children: ["Data Karyawan"] } });
  }
  return items;
}

export const alamatPembayaranSupplier = "/head-office/pembayaran-supplier/";
export const alamatLaporanPembayaranLama = "/head-office/laporan-pembayaran/";
export const alamatCheckPointLama = "/head-office/checkpoint-logistik/";
export const alamatCheckPoint = "/head-office/checkpoint/";
export const alamatAmbilBarangLama = "/head-office/ambil-barang/";
export const alamatPengantaranBarang = "/head-office/pengantaran-barang/";
export const alamatKompensasiFinanceLama = "/head-office/kompensasi/";
export const alamatPembayaranKaryawan = "/head-office/transfer-karyawan/";

export const alamatLama = process.env.NEXT_PUBLIC_APLIKASI_LAMA_URL?.trim();
export function bolehWakilAbsen(peran: string) {
  return peran === "crew" || peran === "owner";
}

export function areaPeran(peran?: Peran | "crew", teamOutlet = false, bolehKompensasi = false): Workspace[] {
  const crew = peran === "crew";
  const pengelola = peran && ["owner", "manager", "hrd"].includes(peran);
  const team = {
    ...outlet,
    bolehFreelance: crew || (peran === "owner" && teamOutlet),
    groups: pengelola || teamOutlet || crew ? outlet.groups.filter((g) => {
      if (g.name === "Data Utama") return peran === "owner" || peran === "manager";
      if (crew || peran === "owner") return true;
      if (g.name === "Lapor kerusakan") return false;
      if (g.name === "Pengajuan") return (pengelola && teamOutlet) || bolehKompensasi;
      return g.name !== "Absensi" || (pengelola && teamOutlet);
    }).map((g) => {
      if (g.name !== "Pengajuan") return g;
      if (!bolehKompensasi) return { ...g, children: g.children?.filter((nama) => nama !== "Kompensasi") };
      if (!pengelola && !crew) return { ...g, children: ["Pengajuan saya", "Kompensasi"] };
      return g;
    })
      : outlet.groups.filter((g) => g.name === "Data diri"),
  };
  if (!peran || crew) return [team];
  const semua = peran === "owner" || peran === "manager";
  const grup: Partial<Record<Peran, string[]>> = {
    hrd: ["HRD"], logistik: ["Maintenance", "Logistik"],
    finance: ["HRD", "Finance"],
  };
  const groups = headOffice.groups
    .filter((g) => semua || grup[peran]?.includes(g.name))
    .map((g) => {
      if (g.name === "HRD" && peran === "finance") {
        return { ...g, children: [], subgroups: [{ name: "Gaji", children: ["Periode gaji"] }] };
      }
      if (g.name === "HRD" && peran === "manager") {
        return { ...g, subgroups: g.subgroups?.map((subgroup) => ({
          ...subgroup, children: subgroup.children.filter((nama) => nama !== menuPenyesuaian),
        })) };
      }
      if (g.name === "Maintenance" && peran !== "owner") {
        return { ...g, children: [peran === "manager" ? "Maintenance" : "Tugas maintenance"] };
      }
      if (g.name === "Logistik" && !semua) return { ...g, children: ["Checkpoint Logistik", "Pengantaran barang"] };
      if (g.name === "Finance")
        return { ...g, children: g.children?.filter((nama) => peran === "owner" || nama !== "Pengaturan Wallet") };
      return g;
    });
  if (peran === "hrd") groups.push(headOffice.groups.find((g) => g.name === "Komunikasi")!);
  if (peran === "purchasing") {
    groups.push(
      { name: "Logistik", children: ["Pengantaran barang"] },
      { name: "Finance", children: ["Pembayaran Supplier"] },
    );
  }
  return [team, ...(semua || peran === "inventory" || peran === "purchasing" || peran === "finance" ? [centralKitchen] : []), { ...headOffice, groups }];
}

export function workspaceAwal(areas: Workspace[], peran?: Peran | "crew") {
  const slugAwal = peran === "inventory" || peran === "purchasing"
    ? centralKitchen.slug
    : peran === "crew" ? outlet.slug : headOffice.slug;
  return areas.find(({ slug }) => slug === slugAwal) ?? areas[1] ?? areas[0] ?? outlet;
}
