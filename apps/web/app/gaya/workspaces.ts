import type { Peran } from "@ssn/domain/peran";

type Submenu = { name: string; children: string[] };
export type MenuGroup = { name: string; children?: string[]; subgroups?: Submenu[]; legacy?: boolean };
export type Workspace = { slug: string; name: string; subtitle: string; home: string; groups: MenuGroup[]; bolehFreelance?: boolean; ruteTersembunyi?: string[] };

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
  slug: "operasional-outlet",
  name: "Outlet",
  subtitle: "Operasional outlet",
  home: "Inventori Stok",
  groups: [
    { name: "Data Utama", children: ["Daftar Outlet", "Bahan Baku", "Supplier"] },
    { name: "Stok", children: ["Inventori Stok", "Stok Opname", "Kirim Mutasi", "Terima Mutasi", "Stok Terbuang"] },
    { name: "Produk", children: ["Master Resep", "Produk Ekstra", "Produk Utama", "Produk Paket"] },
    { name: "Pengadaan", children: ["Purchase Order", "Faktur Pembelian"] },
  ],
};
export const crew: Workspace = {
  slug: "outlet",
  name: "Crew",
  subtitle: "Aktivitas karyawan",
  home: "Beranda Crew",
  bolehFreelance: true,
  groups: [
    { name: "Aktivitas", children: ["Panduan", "Riwayat absen", "Jadwal", "Pengajuan saya", "Lapor kerusakan"] },
    { name: "Akun", children: ["Payslip saya", "Data diri"] },
  ],
  ruteTersembunyi: ["Absen", "Freelance", "SPK", "Onboarding", "Onboarding Tim", "Perizinan", "Banding", "Kompensasi"],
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
export const workspaces = [crew, outlet, centralKitchen, headOffice];
export function slug(name: string) {
  return name.toLowerCase().replaceAll(" ", "-");
}
export function menuPath(space: Workspace, name: string) {
  if (space.slug === outlet.slug) return "/outlet/" + slug(name) + "/";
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

export function berandaTerpisah(space: Workspace) {
  return !space.groups.some((group) => namaMenuGrup(group).includes(space.home));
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
  const grupAktivitas = space.slug === crew.slug ? space.groups.find((group) => group.name === "Aktivitas") : undefined;
  if (sertakanAcuan && grupAktivitas) {
    for (const name of space.ruteTersembunyi ?? []) {
      items.push({ name, path: menuPath(space, name), group: grupAktivitas });
    }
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
  const penggunaCrew = peran === "crew";
  const pengelola = peran && ["owner", "manager", "hrd"].includes(peran);
  const bolehDaftarOutlet = peran === "owner" || peran === "manager";
  const bolehBahanOutlet = peran === "owner" || peran === "manager" || peran === "purchasing" || peran === "finance";
  const bolehStokOutlet = bolehBahanOutlet || penggunaCrew;
  const bolehProdukOutlet = peran === "owner" || peran === "manager" || peran === "purchasing";
  const dataUtama = [
    ...(bolehDaftarOutlet ? ["Daftar Outlet"] : []),
    ...(bolehBahanOutlet ? ["Bahan Baku", "Supplier"] : []),
  ];
  const groupsOutlet = [
    ...(dataUtama.length > 0 ? [{ name: "Data Utama", children: dataUtama }] : []),
    ...(bolehStokOutlet ? [{ name: "Stok", children: ["Inventori Stok", "Stok Opname", ...(bolehBahanOutlet ? ["Kirim Mutasi"] : []), "Terima Mutasi", "Stok Terbuang"] }] : []),
    ...(bolehProdukOutlet ? [{ name: "Produk", children: ["Master Resep", "Produk Ekstra", "Produk Utama", "Produk Paket"] }] : []),
    ...(bolehBahanOutlet || penggunaCrew ? [{ name: "Pengadaan", children: penggunaCrew ? ["Faktur Pembelian"] : ["Purchase Order", "Faktur Pembelian"] }] : []),
  ];
  const ruangOutlet = groupsOutlet.length > 0 ? [{ ...outlet, groups: groupsOutlet }] : [];
  const punyaAksesOutlet = Boolean(pengelola || teamOutlet || penggunaCrew);
  const bolehSemuaOutlet = penggunaCrew || peran === "owner";
  const bolehAbsen = bolehSemuaOutlet || Boolean(pengelola && teamOutlet);
  const bolehPanduan = punyaAksesOutlet;
  const bolehPengajuan = punyaAksesOutlet && (bolehSemuaOutlet || Boolean(pengelola && teamOutlet) || bolehKompensasi);
  const bolehIzinBanding = bolehPengajuan && (bolehSemuaOutlet || Boolean(pengelola));
  const bolehFreelance = penggunaCrew || (peran === "owner" && teamOutlet);
  const aktivitas = [
    ...(bolehPanduan ? ["Panduan"] : []),
    ...(bolehAbsen ? ["Riwayat absen", "Jadwal"] : []),
    ...(bolehPengajuan ? ["Pengajuan saya"] : []),
    ...(bolehSemuaOutlet ? ["Lapor kerusakan"] : []),
  ];
  const ruteTersembunyi = [
    ...(bolehAbsen ? ["Absen"] : []),
    ...(bolehFreelance && bolehAbsen ? ["Freelance"] : []),
    ...(bolehPanduan ? ["SPK", "Onboarding", "Onboarding Tim"] : []),
    ...(bolehIzinBanding ? ["Perizinan", "Banding"] : []),
    ...(bolehPengajuan && bolehKompensasi ? ["Kompensasi"] : []),
  ];
  const team = {
    ...crew,
    bolehFreelance,
    groups: [
      ...(aktivitas.length > 0 ? [{ name: "Aktivitas", children: aktivitas }] : []),
      { name: "Akun", children: ["Payslip saya", "Data diri"] },
    ],
    ruteTersembunyi,
  };
  if (!peran || penggunaCrew) return [team, ...ruangOutlet];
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
  return [team, ...ruangOutlet, ...(semua || peran === "inventory" || peran === "purchasing" || peran === "finance" ? [centralKitchen] : []), { ...headOffice, groups }];
}

export function workspaceAwal(areas: Workspace[], peran?: Peran | "crew") {
  const slugAwal = peran === "inventory" || peran === "purchasing"
    ? centralKitchen.slug
    : peran === "crew" ? crew.slug : headOffice.slug;
  return areas.find(({ slug }) => slug === slugAwal) ?? areas[1] ?? areas[0] ?? crew;
}
