"use client";

import { useEffect, useEffectEvent, useId, useRef, useState, type CSSProperties } from "react";
import { Switch } from "@ssn/ui/components/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@ssn/ui/components/tabs";
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@ssn/ui/components/alert-dialog";
import { ProductFilter } from "../central-kitchen/_bersama/filter";
import { Status } from "../central-kitchen/_bersama/status";
import { TabelCK } from "../central-kitchen/_bersama/tabel";
import Link from "next/link";
import { alamatLaporanPembayaran } from "./alamat-pembayaran-supplier";
import { BilahAksi } from "../central-kitchen/_bersama/bilah-aksi";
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
const varianSambungan = { belum: "Nonaktif", terputus: "Menipis", tersambung: "Final" } as const;
const tanggalWIB = new Intl.DateTimeFormat("id-ID", { dateStyle: "short", timeZone: "Asia/Jakarta" });
const langkah = [
  "Buka aplikasi Wallet → Pengaturan → REST API → Buat token, lalu salin tokennya.",
  "Tempel token di bawah lalu klik Simpan. Token disimpan terenkripsi di server.",
];

type DataWallet = Awaited<ReturnType<typeof muat>>;
type PesanForm = { teks: string; gagal?: boolean };
type PropertiForm = {
  data: DataWallet;
  sibuk: boolean;
  pesan?: PesanForm;
  aturPesan: (pesan?: PesanForm) => void;
  simpanPengaturan: (aksi: () => Promise<void>) => Promise<void>;
};

function useUkuranBilahWallet() {
  const id = useId();
  const [gaya, aturGaya] = useState<CSSProperties>({ visibility: "hidden" });
  useEffect(() => {
    const elemen = document.getElementById(id);
    const kartu = elemen?.closest<HTMLElement>("[data-slot=card]");
    if (!kartu) return;
    const ukur = () => {
      const batas = kartu.getBoundingClientRect();
      aturGaya({ left: batas.left, right: window.innerWidth - batas.right, visibility: "visible" });
    };
    ukur();
    const pengamat = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(ukur);
    pengamat?.observe(kartu);
    window.addEventListener("resize", ukur);
    return () => {
      pengamat?.disconnect();
      window.removeEventListener("resize", ukur);
    };
  }, [id]);
  return { id, style: gaya };
}

function akunDiizinkan(data: Pengaturan) {
  return data.akun.filter((akun) => akun.diizinkan).map((akun) => akun.id);
}

function FormWallet({ data, sibuk, pesan, aturPesan, simpanPengaturan }: PropertiForm) {
  const [konfirmasiPutus, aturKonfirmasiPutus] = useState(false);
  const bilah = useUkuranBilahWallet();
  async function simpan(aksi: "simpan" | "putuskan", form?: HTMLFormElement) {
    const token = form ? String(new FormData(form).get("token") ?? "").trim() : "";
    if (sibuk || (aksi === "simpan" && !token)) return;
    try {
      await simpanPengaturan(() => rpcPembayaran<void>("hrd_m2_wallet_simpan",
        aksi === "putuskan" ? { aksi } : { aksi: "sambungan", token }));
      form?.reset();
      aturKonfirmasiPutus(false);
      aturPesan({ teks: aksi === "putuskan" ? "Sambungan Wallet diputuskan." : "Token Wallet tersimpan." });
    } catch (e) {
      const pesan = e instanceof Error ? e.message : "";
      aturPesan({ gagal: true, teks: ["Pengaturan Wallet tidak valid.", "Akun Wallet tidak dikenal.", "Token Wallet belum valid.",
        "Pilih akun outlet yang tersedia dan terpisah dari akun supplier.", "Tiap outlet harus memakai akun Wallet yang berbeda."].includes(pesan)
        ? pesan : "Pengaturan Wallet belum tersimpan. Coba lagi." });
    }
  }
  return <div id="sambungan" className="grid min-w-0 gap-4">
    <form aria-label="Sambungan" className="grid min-w-0 gap-4" onSubmit={(e) => {
      e.preventDefault();
      void simpan("simpan", e.currentTarget);
    }}>
        <div role="status" className="flex flex-wrap items-center gap-2 text-sm">
          <Status nilai={status[data.status]} varian={varianSambungan[data.status]} />
          {data.status === "terputus" && data.terputus_pada &&
            <span className="text-muted-foreground">Sejak {tanggalWIB.format(new Date(data.terputus_pada))}</span>}
        </div>
        <h2 className="font-semibold">Cara menyambungkan</h2>
        <ol className="grid list-decimal gap-3 pl-5 marker:font-semibold">
          {langkah.map((teks) => <li key={teks}>{teks}</li>)}
          <li>Pembayaran tertunda dikirim otomatis. Periksa hasilnya di{" "}
            <Link className="text-action-primary underline" href={alamatLaporanPembayaran()}>Laporan Pembayaran Supplier</Link>.
          </li>
        </ol>
        <Isian label="Token Wallet">
          <Input type="password" name="token" autoComplete="off" maxLength={4096} required disabled={sibuk}
            placeholder={data.ada_token ? "••••••••" : "Tempel token dari Wallet di sini"} />
        </Isian>
        <p className="text-sm text-muted-foreground">Token yang sudah disimpan bisa diganti atau diputuskan.</p>
        {pesan && !(pesan.teks === "Sambungan Wallet diputuskan." && data.status === "terputus") &&
          <PesanInduk gagal={pesan.gagal}>{pesan.teks}</PesanInduk>}
        <BilahAksi id={bilah.id} style={bilah.style} jenis="acuan" className="!fixed !bottom-0 !z-20 !mx-0 !mb-0 !px-4 md:!px-6" pisahkanAksi label="Aksi sambungan"
          sekunder={[data.status === "tersambung" && { aksi: "putuskan", label: "Putuskan",
            jalankan: () => aturKonfirmasiPutus(true), disabled: sibuk, merusak: true }]}
          utama={<TombolAksi utama aksi="simpan" type="submit" disabled={sibuk}>Simpan</TombolAksi>} />
    </form>
    <AlertDialog open={konfirmasiPutus} onOpenChange={(buka) => { if (!sibuk) aturKonfirmasiPutus(buka); }}>
      <AlertDialogContent showCloseButton={!sibuk}>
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
  </div>;
}
const namaTransfer: Record<string, string> = {
  gaji: "Gaji TF 1 / TF 2", freelance: "Freelance", seblak_berkah: "Seblak Berkah", kompensasi: "Kompensasi",
};
const tidakAda = "Tidak ada di Wallet";
const keteranganAdmin = "Sama dengan transaksinya";

function PengaturanTabel({ data, sibuk, pesan, aturPesan, simpanPengaturan, tab }: PropertiForm & { tab: string }) {
  const bilah = useUkuranBilahWallet();
  const [jenisAkun, pilihJenisAkun] = useState("supplier");
  const [jenisKategori, pilihJenisKategori] = useState("supplier");
  const [cari, aturCari] = useState("");
  const [filterPerJenis, aturFilterPerJenis] = useState<Record<string, string[]>>({});
  const filterKategori = filterPerJenis[jenisKategori] ?? [];
  const aturKategori = (nilai: string[]) => aturFilterPerJenis((lama) => ({ ...lama, [jenisKategori]: nilai }));
  const [halaman, aturHalaman] = useState(1);
  const [ubahSupplier, aturSupplier] = useState<Record<string, string>>({});
  const [ubahTransfer, aturTransfer] = useState<Record<string, string>>({});
  const [ubahOutlet, aturOutlet] = useState<Record<string, string>>({});
  const [ubahAkun, aturAkun] = useState<string[]>();
  const akun = ubahAkun ?? akunDiizinkan(data);
  const pemetaan = Object.fromEntries(data.outlet.map(({ outlet, akun }) => [outlet, ubahOutlet[outlet] ?? akun ?? ""]));
  const akunOutlet = Object.values(pemetaan);
  const opsiKategori = data.kategori.pilihan.map(({ id, nama }) => ({ value: id, label: nama }));
  const kategoriAktif = (id: string | null) => opsiKategori.find(({ value }) => value === id);
  const adaUbahOutlet = Object.keys(ubahOutlet).length > 0;
  const adaUbahSupplier = Object.keys(ubahSupplier).length > 0;
  const adaUbahTransfer = Object.keys(ubahTransfer).length > 0;
  const tabAkun = tab === "akun";
  const adaPerubahan = tabAkun ? !!ubahAkun || adaUbahOutlet : adaUbahSupplier || adaUbahTransfer;

  async function simpanTab() {
    if (sibuk || !adaPerubahan) return;
    let supplierTersimpan = false;
    try {
      await simpanPengaturan(async () => {
        if (tabAkun) {
          await rpcPembayaran("hrd_m2_wallet_simpan", ubahAkun
            ? { aksi: "simpan", akun, ...(adaUbahOutlet ? { outlet: pemetaan } : {}) }
            : { aksi: "outlet", outlet: pemetaan });
          aturAkun(undefined);
          aturOutlet({});
          return;
        }
        if (adaUbahSupplier) {
          await rpcPembayaran("fin_simpan_kategori_wallet", { tab: "supplier", perubahan: ubahSupplier });
          supplierTersimpan = true;
          aturSupplier({});
        }
        if (adaUbahTransfer) {
          await rpcPembayaran("fin_simpan_kategori_wallet", { tab: "transfer", perubahan: ubahTransfer });
          aturTransfer({});
        }
      });
      aturPesan({ teks: "Pengaturan Wallet tersimpan." });
    } catch (error) {
      const teks = error instanceof Error ? error.message : "";
      const galat = ["Pilih kategori yang masih tersedia di Wallet.", "Supplier sudah tidak aktif.",
        "Pilih akun outlet yang tersedia dan terpisah dari akun supplier.", "Tiap outlet harus memakai akun Wallet yang berbeda.",
        "Pengaturan Wallet tidak valid.", "Akun Wallet tidak dikenal."].includes(teks)
        ? teks : "Pengaturan Wallet belum tersimpan. Coba lagi.";
      aturPesan({ teks: supplierTersimpan ? "Kategori supplier tersimpan. " + galat : galat, gagal: true });
    }
  }

  function pilihanKategori(label: string, r: KategoriTersimpan, nilai: string | undefined, ubah: (id: string) => void) {
    const idTersimpan = r.kategori_id ?? "";
    const id = nilai ?? idTersimpan;
    const tersedia = kategoriAktif(id);
    const opsi = kategoriAktif(idTersimpan) ? opsiKategori : [{ value: idTersimpan, label: r.kategori_nama }, ...opsiKategori];
    return <div className={!tersedia ? "text-destructive" : undefined}>
      <Pilihan cari label={label} value={id} ubah={(pilih) => { if (kategoriAktif(pilih)) ubah(pilih); }} disabled={sibuk} opsi={opsi} />
      {!tersedia && <span className="text-xs">{tidakAda}</span>}
    </div>;
  }

  const kategori = [
    ...data.kategori.supplier.map((r) => ({
      id: "supplier-" + r.id, nama: r.nama, jenis: "Supplier",
      nilai: kategoriAktif(r.kategori_id)?.label ?? tidakAda,
      lama: r.kategori_nama,
      isi: pilihanKategori("Kategori Wallet " + r.nama, r, ubahSupplier[r.id],
        (id) => aturSupplier((lama) => ({ ...lama, [r.id]: id }))),
    })),
    ...Object.entries(namaTransfer).flatMap(([jenis, nama]) => {
      const r = data.kategori.transfer.find((item) => item.jenis === jenis);
      return r ? [{
        id: "transfer-" + jenis, nama, jenis: "Pembayaran karyawan",
        nilai: kategoriAktif(r.kategori_id)?.label ?? tidakAda,
        lama: r.kategori_nama,
        isi: pilihanKategori("Kategori " + nama, r, ubahTransfer[jenis],
          (id) => aturTransfer((lama) => ({ ...lama, [jenis]: id }))),
      }] : [];
    }),
    { id: "transfer-admin", nama: "Biaya admin", jenis: "Pembayaran karyawan", nilai: keteranganAdmin, lama: "", isi: keteranganAdmin },
  ];
  const kata = cari.trim().toLocaleLowerCase("id-ID");
  const hasilKategori = kategori.filter((r) =>
    [r.nama, r.nilai, r.lama].some((teks) => teks.toLocaleLowerCase("id-ID").includes(kata))
    && r.jenis === (jenisKategori === "supplier" ? "Supplier" : "Pembayaran karyawan")
    && (!filterKategori.length || filterKategori.includes(r.nilai)));
  const jenisKategoriAktif = jenisKategori === "supplier" ? "Supplier" : "Pembayaran karyawan";
  const tombol = <BilahAksi id={bilah.id} style={bilah.style} jenis="acuan" className="!fixed !bottom-0 !z-20 !mx-0 !mb-0 !px-4 md:!px-6" label="Aksi pengaturan"
    utama={<TombolAksi utama aksi="simpan" type="button" disabled={sibuk || !adaPerubahan}
      onClick={() => void simpanTab()}>Simpan</TombolAksi>} />;

  return <>
    {tabAkun ? <Tabs value={jenisAkun} onValueChange={pilihJenisAkun}>
      <TabsList aria-label="Jenis akun pembayaran" variant="line" className="max-sm:h-[50px] max-sm:w-full max-sm:gap-1">
        <TabsTrigger value="supplier" disabled={sibuk} className="after:bg-primary max-sm:h-[50px] max-sm:min-w-0 max-sm:px-1 max-sm:text-center max-sm:text-sm max-sm:leading-5 max-sm:whitespace-normal">Pembayaran Supplier</TabsTrigger>
        <TabsTrigger value="karyawan" disabled={sibuk} className="after:bg-primary max-sm:h-[50px] max-sm:min-w-0 max-sm:px-1 max-sm:text-center max-sm:text-sm max-sm:leading-5 max-sm:whitespace-normal">Pembayaran Karyawan</TabsTrigger>
      </TabsList>
      <TabsContent value="supplier" className="grid gap-4">
        <h2 className="font-semibold">Akun yang boleh dipakai untuk pembayaran supplier</h2>
        <div className="grid min-w-0 grid-cols-2 gap-2">
          {data.akun.filter((a) => !akunOutlet.includes(a.id)).map((a) => (
            <label key={a.id} className="inline-flex min-w-0 items-center gap-2 py-1">
              <Switch aria-label={a.nama} checked={akun.includes(a.id)} disabled={sibuk}
                onCheckedChange={(pilih) => aturAkun(pilih ? [...akun, a.id] : akun.filter((id) => id !== a.id))} />
              <span className="min-w-0 wrap-anywhere">{a.nama}</span>
            </label>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">Hanya akun yang aktif di sini muncul di dialog Bayar. Pembayaran dicatat sebagai Pengeluaran dengan label sesuai metode bayar.</p>
      </TabsContent>
      <TabsContent value="karyawan" className="grid gap-4">
        <TabelCK judul="Akun pembayaran karyawan" kolom={["Outlet", "Akun Wallet"]} toolbar={null}
          page={halaman} setPage={aturHalaman} rows={data.outlet.map(({ outlet, nama }) => ({ id: outlet, sel: [
            outlet + " · " + nama,
            <Pilihan cari key={outlet} label={"Wallet outlet " + outlet} value={pemetaan[outlet]} disabled={sibuk}
              ubah={(nilai) => aturOutlet((lama) => ({ ...lama, [outlet]: nilai }))}
              opsi={[{ value: "", label: "Belum dipilih" }, ...data.akun.filter((a) => !akun.includes(a.id)
                && (!akunOutlet.includes(a.id) || pemetaan[outlet] === a.id)).map(({ id, nama }) => ({ value: id, label: nama }))]} />,
          ] }))} />
        <p className="text-sm text-muted-foreground">Tiap Outlet memakai akun berbeda yang terpisah dari akun supplier.</p>
      </TabsContent>
    </Tabs> :
      <Tabs value={jenisKategori} onValueChange={(nilai) => { pilihJenisKategori(nilai); aturHalaman(1); }}>
        <TabelCK judul="Kategori Wallet" kolom={[jenisKategoriAktif, "Kategori Wallet"]}
          tab={{ aktif: jenisKategori, navigasi: <TabsList aria-label="Jenis kategori pembayaran" variant="line">
            <TabsTrigger value="supplier" disabled={sibuk} className="after:bg-primary">Supplier</TabsTrigger>
            <TabsTrigger value="karyawan" disabled={sibuk} className="after:bg-primary">Karyawan</TabsTrigger>
          </TabsList> }}
          cari={<Input type="search" aria-label="Cari supplier atau jenis pembayaran" placeholder="Cari kategori…"
            value={cari} onChange={(e) => { aturCari(e.target.value); aturHalaman(1); }} />}
          toolbar={<ProductFilter label="Kategori" values={[...new Set(kategori.filter((r) => r.jenis === jenisKategoriAktif).map((r) => r.nilai))].sort()}
            selected={filterKategori} onChange={(nilai) => { aturKategori(nilai); aturHalaman(1); }} />}
          page={halaman} setPage={aturHalaman}
          rows={hasilKategori.map((r) => ({ id: r.id, sel: [r.nama, r.isi] }))}
          kosong={{ judul: "Tidak ada kategori yang cocok", reset: !!(cari || filterKategori.length) && (() => {
            aturCari(""); aturKategori([]); aturHalaman(1);
          }) }} />
      </Tabs>}
    {pesan && <PesanInduk gagal={pesan.gagal}>{pesan.teks}</PesanInduk>}
    {adaPerubahan && <p className="text-sm text-muted-foreground">
      {tabAkun
        ? "Simpan menerapkan perubahan akun " + (ubahAkun && adaUbahOutlet ? "Supplier dan Karyawan." : ubahAkun ? "Supplier." : "Karyawan.")
        : "Simpan menerapkan perubahan kategori " + (adaUbahSupplier && adaUbahTransfer ? "Supplier dan Karyawan." : adaUbahSupplier ? "Supplier." : "Karyawan.")}
    </p>}
    {tombol}
  </>;
}

function WalletOwner() {
  const hasil = useMuatDaftar(muat);
  const [tab, pilihTab] = useState("sambungan");
  const judul = useRef<HTMLHeadingElement>(null);
  const [pesan, aturPesan] = useState<(PesanForm & { asal: "sambungan" | "tabel" })>();
  const [tahapSimpan, aturTahapSimpan] = useState<"simpan" | "muat-ulang">();
  const menungguDataSimpan = tahapSimpan === "muat-ulang";
  if (menungguDataSimpan && !hasil.menyegarkan && !hasil.galat) aturTahapSimpan(undefined);
  async function simpanPengaturan(aksi: () => Promise<void>) {
    aturPesan(undefined);
    aturTahapSimpan("simpan");
    try { await aksi(); }
    finally {
      hasil.segarkan();
      aturTahapSimpan("muat-ulang");
    }
  }
  const sibuk = tahapSimpan !== undefined;
  const segarkanStatus = useEffectEvent(() => {
    if (!sibuk && document.visibilityState === "visible") hasil.segarkan();
  });
  useEffect(() => {
    const interval = window.setInterval(() => segarkanStatus(), 15_000);
    return () => window.clearInterval(interval);
  }, []);
  const sambunganSiap = !!hasil.data;
  useEffect(() => {
    if (!sambunganSiap) return;
    let frame = 0;
    function bukaSambungan() {
      if (window.location.hash !== "#sambungan") return;
      pilihTab("sambungan");
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => document.getElementById("sambungan")?.scrollIntoView({ block: "start" }));
    }
    bukaSambungan();
    window.addEventListener("hashchange", bukaSambungan);
    return () => {
      window.removeEventListener("hashchange", bukaSambungan);
      cancelAnimationFrame(frame);
    };
  }, [sambunganSiap]);

  const pesanMuat = menungguDataSimpan && pesan
    ? pesan.teks + " Pengaturan Wallet belum bisa dimuat. Muat ulang sebelum menyimpan lagi."
    : "Pengaturan Wallet belum bisa dimuat.";
  return <section className="grid gap-4">
    <header><h1 ref={judul} tabIndex={-1} className="text-2xl font-bold">Pengaturan Wallet</h1><p className="text-muted-foreground">BudgetBakers · hanya Owner</p></header>
    {hasil.data?.status === "terputus" && hasil.data.terputus_pada && <WalletTerputus sejak={hasil.data.terputus_pada} menunggu={hasil.data.menunggu} />}
    {hasil.galat && <GalatMuat galat={pesanMuat} coba={() => {
      judul.current?.focus();
      hasil.segarkan();
    }} ulangGalatBiasa />}
    {hasil.data ? <Card className={kartuIsian + " pb-[calc(7rem+env(safe-area-inset-bottom))] sm:pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-20"}>
      <Tabs value={tab} onValueChange={(nilai) => { pilihTab(nilai); aturPesan(undefined); }}>
        <TabsList aria-label="Pengaturan Wallet" variant="line">
          <TabsTrigger value="sambungan" disabled={sibuk} className="after:bg-primary">Sambungan</TabsTrigger>
          <TabsTrigger value="akun" disabled={sibuk} className="after:bg-primary">Akun</TabsTrigger>
          <TabsTrigger value="kategori" disabled={sibuk} className="after:bg-primary">Kategori</TabsTrigger>
        </TabsList>
        <TabsContent value="sambungan">
          <FormWallet data={hasil.data} sibuk={sibuk} simpanPengaturan={simpanPengaturan}
            pesan={!menungguDataSimpan && pesan?.asal === "sambungan" ? pesan : undefined}
            aturPesan={(isi) => aturPesan(isi && { ...isi, asal: "sambungan" })} />
        </TabsContent>
        <TabsContent value={tab === "sambungan" ? "akun" : tab} forceMount hidden={tab === "sambungan"}
          className="min-w-0 gap-4 not-hidden:grid">
          <PengaturanTabel tab={tab} data={hasil.data} sibuk={sibuk} simpanPengaturan={simpanPengaturan}
            pesan={!menungguDataSimpan && pesan?.asal === "tabel" ? pesan : undefined}
            aturPesan={(isi) => aturPesan((lama) => isi ? { ...isi, asal: "tabel" }
              : lama?.asal === "tabel" ? undefined : lama)} />
        </TabsContent>
      </Tabs>
    </Card> : !hasil.galat && <GarisMemuat />}
  </section>;
}

export default function PengaturanWallet() {
  const akses = useAkses();
  return akses.status !== "aktif" ? <GarisMemuat /> : akses.peran === "owner"
    ? <WalletOwner /> : <h1 className="text-2xl font-bold">Halaman ini bukan untuk peranmu</h1>;
}
