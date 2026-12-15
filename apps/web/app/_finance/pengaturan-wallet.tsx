"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { CircleCheck, Link2Off, TriangleAlert } from "lucide-react";
import { Switch } from "@ssn/ui/components/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@ssn/ui/components/tabs";
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@ssn/ui/components/alert-dialog";
import { BilahFilter } from "../central-kitchen/_bersama/bilah-filter";
import { ProductFilter } from "../central-kitchen/_bersama/filter";
import { TabelCK } from "../central-kitchen/_bersama/tabel";
import { TombolAksi } from "../central-kitchen/_bersama/tombol-aksi";
import { Button } from "@ssn/ui/components/button";
import { useAkses } from "../masuk/sesi";
import { Card } from "../gaya/b/_ui/card";
import { Input } from "../gaya/b/_ui/input";
import { GarisMemuat, GalatMuat, useMuatDaftar } from "../central-kitchen/_bersama/muat";
import { PesanInduk, Isian } from "../central-kitchen/_bersama/induk";
import { Pilihan } from "../central-kitchen/_bersama/pilihan";
import { kartuIsian } from "../central-kitchen/_bersama/kartu-catatan";
import { WalletTerputus } from "./status-wallet";
import { rpcPembayaran } from "./rpc";

type Pengaturan = {
  status: "belum" | "terputus" | "tersambung";
  ada_token: boolean;
  terputus_pada: string | null;
  akun: { id: string; nama: string; diizinkan: boolean }[];
};
type OutletWallet = { outlet: string; nama: string; akun: string | null };
type Kategori = { id: string; nama: string };
type KategoriTersimpan = { kategori_id: string | null; kategori_nama: string };
type PengaturanKategori = {
  pilihan: Kategori[];
  supplier: (Kategori & KategoriTersimpan)[];
  transfer: ({ jenis: string } & KategoriTersimpan)[];
};
async function muat() {
  const [wallet,outlet,kategori,ringkasan] = await Promise.all([
    rpcPembayaran<Pengaturan>("fin_pengaturan_wallet"),
    rpcPembayaran<OutletWallet[]>("hrd_m2_wallet_pengaturan",{}),
    rpcPembayaran<PengaturanKategori>("fin_kategori_wallet_pengaturan"),
    rpcPembayaran<{ menunggu: number }>("fin_ringkasan_wallet"),
  ]);
  return { ...wallet, outlet, kategori, menunggu: ringkasan.menunggu };
}
const status = { belum: "Belum tersambung", terputus: "Terputus", tersambung: "Tersambung" };
const tanggalWIB = new Intl.DateTimeFormat("id-ID", { dateStyle: "short", timeZone: "Asia/Jakarta" });
const keadaan = [
  { kunci: "belum", ikon: Link2Off, teks: "Pembayaran tetap disimpan dan Faktur menjadi Lunas. Laporan menampilkan Belum tercatat." },
  { kunci: "tersambung", ikon: CircleCheck, teks: "Token sudah disimpan. Pembayaran dikirim ke Wallet secara otomatis." },
  { kunci: "terputus", ikon: TriangleAlert, teks: "Pembayaran tetap disimpan. Owner dapat mengganti token untuk menyambungkan kembali." },
] as const;
const langkah = [
  "Buka aplikasi Wallet → Pengaturan → REST API → Buat token, lalu salin tokennya.",
  "Tempel token di bawah lalu klik Simpan. Token disimpan terenkripsi di server.",
  "Pembayaran tertunda dikirim otomatis. Periksa hasilnya di Laporan Pembayaran.",
];

function FormWallet({ data, segarkan }: { data: Pengaturan & { outlet: OutletWallet[] }; segarkan: () => void }) {
  const [pilihan, aturPilihan] = useState<string[]>();
  const akun = pilihan ?? data.akun.filter((a) => a.diizinkan).map((a) => a.id);
  const akunOutlet = data.outlet.map((o) => o.akun);
  const [konfirmasiPutus, aturKonfirmasiPutus] = useState(false);
  const [sibuk, aturSibuk] = useState(false);
  const [pesan, aturPesan] = useState("");
  const [galat, aturGalat] = useState("");
  async function simpan(aksi: "simpan" | "putuskan", form?: HTMLFormElement) {
    const token = form ? String(new FormData(form).get("token") ?? "").trim() : "";
    if (sibuk) return;
    aturSibuk(true);
    aturPesan("");
    aturGalat("");
    try {
      await rpcPembayaran("hrd_m2_wallet_simpan", { aksi, akun, ...(token ? { token } : {}) });
      form?.reset();
      aturPilihan(undefined);
      aturKonfirmasiPutus(false);
      aturPesan(aksi === "simpan" ? "Pengaturan Wallet tersimpan." : "Sambungan Wallet diputuskan.");
      segarkan();
    } catch (e) {
      const pesan = e instanceof Error ? e.message : "";
      aturGalat(["Pengaturan Wallet tidak valid.", "Akun Wallet tidak dikenal.", "Token Wallet belum valid.",
        "Pilih akun outlet yang tersedia dan terpisah dari akun supplier.", "Tiap outlet harus memakai akun Wallet yang berbeda."].includes(pesan)
        ? pesan : "Pengaturan Wallet belum tersimpan. Coba lagi.");
    } finally { aturSibuk(false); }
  }
  const IkonStatus = data.status === "tersambung" ? CircleCheck : data.status === "terputus" ? TriangleAlert : Link2Off;
  return <Card id="sambungan" className={kartuIsian}>
    <h2 className="font-semibold">Sambungan</h2>
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,0.75fr)]">
    <form aria-label="Sambungan" className="grid min-w-0 gap-4" onSubmit={(e) => {
      e.preventDefault();
      void simpan("simpan", e.currentTarget);
    }}>
        <div role="status" className="flex flex-wrap items-center gap-2 text-sm">
          <span className="inline-flex items-center gap-1 rounded-md border bg-card px-2 py-1 font-medium">
            <IkonStatus aria-hidden className="size-4" />{status[data.status]}
          </span>
          {data.status === "terputus" && data.terputus_pada &&
            <span className="text-muted-foreground">Sejak {tanggalWIB.format(new Date(data.terputus_pada))}</span>}
        </div>
        <ol className="grid list-decimal gap-3 pl-5 marker:font-semibold">
          {langkah.map((teks) => <li key={teks}>{teks}</li>)}
        </ol>
        <Isian label="Token Wallet">
          <Input type="password" name="token" autoComplete="off" maxLength={4096} disabled={sibuk}
            placeholder={data.ada_token ? "••••••••" : "Tempel token dari Wallet di sini"} />
        </Isian>
        <p className="text-sm text-muted-foreground">Token yang sudah disimpan bisa diganti atau diputuskan.</p>
        <h2 className="font-semibold">Akun yang boleh dipakai untuk pembayaran supplier</h2>
        <div className="grid gap-2">
          {data.akun.filter((a) => !akunOutlet.includes(a.id)).map((a) => <label key={a.id} className="inline-flex w-fit items-center gap-2 py-1">
            <Switch aria-label={a.nama} checked={akun.includes(a.id)} disabled={sibuk}
              onCheckedChange={(pilih) => aturPilihan(pilih ? [...akun, a.id] : akun.filter((id) => id !== a.id))} />{a.nama}
          </label>)}
        </div>
        <p className="text-sm text-muted-foreground">Hanya akun yang aktif di sini muncul di dialog Bayar. Pembayaran dicatat sebagai Pengeluaran dengan label sesuai metode bayar.</p>
        {pesan && <PesanInduk>{pesan}</PesanInduk>}
        {galat && <PesanInduk gagal>{galat}</PesanInduk>}
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" disabled={sibuk || !data.ada_token} onClick={() => aturKonfirmasiPutus(true)}>Putuskan</Button>
          <Button type="submit" disabled={sibuk}>Simpan</Button>
        </div>
    </form>
    <AlertDialog open={konfirmasiPutus} onOpenChange={(buka) => { if (!sibuk) aturKonfirmasiPutus(buka); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Putuskan sambungan Wallet?</AlertDialogTitle>
          <AlertDialogDescription>Pembayaran tetap bisa disimpan. Kiriman tertahan dikirim setelah Wallet tersambung kembali.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={sibuk}>Batal</AlertDialogCancel>
          <Button variant="destructive" disabled={sibuk} onClick={() => void simpan("putuskan")}>Putuskan</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    <div className="grid gap-2">
      <h2 className="font-semibold">Tiga keadaan sambungan</h2>
      <p className="text-sm text-muted-foreground">Yang dilihat Finance dan Owner</p>
      {keadaan.map(({ kunci, ikon: Ikon, teks }) => <div key={kunci} className="flex items-start gap-3 rounded-lg border bg-card p-3 text-sm">
        <Ikon aria-hidden className="size-5 shrink-0 text-muted-foreground" />
        <div><p className="font-semibold">{status[kunci]}</p><p className="text-muted-foreground">{teks}</p></div>
      </div>)}
    </div>
    </div>
  </Card>;
}
const namaTab = {
  supplier: "Kategori supplier",
  outlet: "Akun transfer karyawan",
  transfer: "Kategori transfer karyawan",
};
const namaTransfer: Record<string, string> = {
  gaji: "Gaji TF 1 / TF 2", freelance: "Freelance", seblak_berkah: "Seblak Berkah", kompensasi: "Kompensasi",
};

function PengaturanTabel({ data, segarkan }: { data: Awaited<ReturnType<typeof muat>>; segarkan: () => void }) {
  const [tab, pilihTab] = useState("supplier");
  const [cari, aturCari] = useState("");
  const [filter, aturFilter] = useState<string[]>([]);
  const [halaman, aturHalaman] = useState(1);
  const [ubahSupplier, aturSupplier] = useState<Record<string, string>>({});
  const [ubahTransfer, aturTransfer] = useState<Record<string, string>>({});
  const [ubahOutlet, aturOutlet] = useState<Record<string, string>>({});
  const [sibuk, aturSibuk] = useState(false);
  const [pesan, aturPesan] = useState<{ teks: string; gagal?: boolean }>();
  const pemetaan = Object.fromEntries(data.outlet.map(({ outlet, akun }) => [outlet, ubahOutlet[outlet] ?? akun ?? ""]));
  const opsiKategori = data.kategori.pilihan.map(({ id, nama }) => ({ value: id, label: nama }));
  const kategoriAktif = (id: string | null) => opsiKategori.find(({ value }) => value === id);
  const kategoriTampil = (r: KategoriTersimpan) => kategoriAktif(r.kategori_id)?.label ?? "Tidak ada di Wallet";

  async function simpanTab() {
    if (sibuk) return;
    aturSibuk(true);
    aturPesan(undefined);
    try {
      if (tab === "outlet") {
        await rpcPembayaran("hrd_m2_wallet_simpan", { aksi: "outlet", outlet: pemetaan });
        aturOutlet({});
      } else {
        await rpcPembayaran("fin_simpan_kategori_wallet", { tab, perubahan: tab === "supplier" ? ubahSupplier : ubahTransfer });
        if (tab === "supplier") aturSupplier({});
        else aturTransfer({});
      }
      segarkan();
      aturPesan({ teks: "Pengaturan Wallet tersimpan." });
    } catch (error) {
      const teks = error instanceof Error ? error.message : "";
      aturPesan({ teks: ["Pilih kategori yang masih tersedia di Wallet.", "Supplier sudah tidak aktif.",
        "Pilih akun outlet yang tersedia dan terpisah dari akun supplier.", "Tiap outlet harus memakai akun Wallet yang berbeda."].includes(teks)
        ? teks : "Pengaturan Wallet belum tersimpan. Coba lagi.", gagal: true });
    } finally { aturSibuk(false); }
  }

  function pilihanKategori(label: string, r: KategoriTersimpan, nilai: string | undefined, ubah: (id: string) => void) {
    const idTersimpan = r.kategori_id ?? "";
    const id = nilai ?? idTersimpan;
    const tersedia = kategoriAktif(id);
    const opsi = kategoriAktif(idTersimpan) ? opsiKategori : [{ value: idTersimpan, label: r.kategori_nama }, ...opsiKategori];
    return <div className={!tersedia ? "text-destructive" : undefined}>
      <Pilihan label={label} value={id} ubah={(pilih) => { if (kategoriAktif(pilih)) ubah(pilih); }} disabled={sibuk} opsi={opsi} />
      {!tersedia && <span className="text-xs">Tidak ada di Wallet</span>}
    </div>;
  }

  const supplier = data.kategori.supplier.filter((r) => r.nama.toLowerCase().includes(cari.trim().toLowerCase())
    && (!filter.length || filter.includes(kategoriTampil(r))));
  const perubahan = tab === "supplier" ? ubahSupplier : tab === "outlet" ? ubahOutlet : ubahTransfer;
  return <Card className={kartuIsian}>
    <Tabs value={tab} onValueChange={(nilai) => { pilihTab(nilai); aturPesan(undefined); }}>
      {tab === "supplier" && <BilahFilter label="Pencarian dan filter Kategori supplier"
        cari={<Input type="search" aria-label="Cari supplier" placeholder="Cari supplier…" value={cari}
          onChange={(e) => { aturCari(e.target.value); aturHalaman(1); }} />}
        filter={<ProductFilter label="Kategori" values={[...new Set(data.kategori.supplier.map(kategoriTampil))].sort()}
          selected={filter} onChange={(nilai) => { aturFilter(nilai); aturHalaman(1); }} />} kolom={null} />}
      <div className="min-w-0 overflow-x-auto pb-2">
        <TabsList aria-label="Tabel Wallet" variant="line">
          {Object.entries(namaTab).map(([id, nama]) => <TabsTrigger key={id} value={id} disabled={sibuk} className="after:bg-primary">{nama}</TabsTrigger>)}
        </TabsList>
      </div>
      <TabsContent value="supplier">
        <TabelCK judul="Kategori per supplier" kolom={["Supplier", "Kategori Wallet"]} toolbar={null}
          kosong={{ judul: "Belum ada supplier", catatan: "Kategori Wallet bisa diatur setelah supplier tercatat.",
            reset: !!(cari.trim() || filter.length) && (() => { aturCari(""); aturFilter([]); aturHalaman(1); }) }}
          page={halaman} setPage={aturHalaman} rows={supplier.map((r) => ({ id: r.id, sel: [
            r.nama, pilihanKategori("Kategori Wallet " + r.nama, r, ubahSupplier[r.id],
              (id) => aturSupplier({ ...ubahSupplier, [r.id]: id })),
          ] }))} />
      </TabsContent>
      <TabsContent value="outlet">
        <TabelCK judul="Akun transfer karyawan" kolom={["Outlet", "Dicatat keluar dari akun Wallet"]}
          kosong={{ judul: "Belum ada Outlet", catatan: "Akun transfer bisa diatur setelah Outlet tercatat." }}
          toolbar={null} page={1} setPage={() => {}} rows={data.outlet.map(({ outlet, nama }) => ({ id: outlet, sel: [
            outlet + " · " + nama,
            <Pilihan key={outlet} label={"Wallet outlet " + outlet} value={pemetaan[outlet]} disabled={sibuk}
              ubah={(akun) => aturOutlet({ ...ubahOutlet, [outlet]: akun })}
              opsi={[{ value: "", label: "Belum dipilih" }, ...data.akun.filter((a) => !a.diizinkan &&
                (!Object.values(pemetaan).includes(a.id) || pemetaan[outlet] === a.id)).map(({ id, nama }) => ({ value: id, label: nama }))]} />,
          ] }))} />
        <p className="text-sm text-muted-foreground">Tiap Outlet memakai akun berbeda yang terpisah dari akun supplier.</p>
      </TabsContent>
      <TabsContent value="transfer">
        <TabelCK judul="Kategori transfer karyawan" kolom={["Jenis transfer", "Kategori · subkategori"]}
          toolbar={null} page={1} setPage={() => {}} rows={[
            ...Object.keys(namaTransfer).flatMap((jenis) => {
              const r = data.kategori.transfer.find((kategori) => kategori.jenis === jenis);
              return r ? [{ id: jenis, sel: [namaTransfer[jenis], pilihanKategori("Kategori " + namaTransfer[jenis], r,
                ubahTransfer[jenis], (id) => aturTransfer({ ...ubahTransfer, [jenis]: id }))] }] : [];
            }),
            { id: "admin", sel: ["Biaya admin", "Sama dengan transaksinya"] },
          ]} />
      </TabsContent>
    </Tabs>
    {pesan && <PesanInduk gagal={pesan.gagal}>{pesan.teks}</PesanInduk>}
    <div className="flex justify-end">
      <TombolAksi aksi="simpan" disabled={sibuk || !Object.keys(perubahan).length} onClick={() => void simpanTab()}>Simpan</TombolAksi>
    </div>
  </Card>;
}

function WalletOwner() {
  const hasil = useMuatDaftar(muat);
  const segarkanStatus = useEffectEvent(() => {
    if (document.visibilityState === "visible") hasil.segarkan();
  });
  useEffect(() => {
    const interval = window.setInterval(() => segarkanStatus(), 15_000);
    return () => window.clearInterval(interval);
  }, []);
  return <section className="grid gap-4">
    <header><h1 className="text-2xl font-bold">Pengaturan Wallet</h1><p className="text-muted-foreground">BudgetBakers · hanya Owner</p></header>
    {hasil.data?.status === "terputus" && hasil.data.terputus_pada && <WalletTerputus sejak={hasil.data.terputus_pada} menunggu={hasil.data.menunggu} />}
    {hasil.galat && <GalatMuat galat="Pengaturan Wallet belum bisa dimuat." coba={hasil.segarkan} ulangGalatBiasa />}
    {hasil.data ? <><FormWallet data={hasil.data} segarkan={hasil.segarkan} />
      <PengaturanTabel data={hasil.data} segarkan={hasil.segarkan} /></> : !hasil.galat && <GarisMemuat />}
  </section>;
}

export default function PengaturanWallet() {
  const akses = useAkses();
  return akses.status !== "aktif" ? <GarisMemuat /> : akses.peran === "owner"
    ? <WalletOwner /> : <h1 className="text-2xl font-bold">Halaman ini bukan untuk peranmu</h1>;
}
