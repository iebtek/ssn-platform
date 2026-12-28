"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { formatNumber } from "@ssn/domain";
import { Button } from "@ssn/ui/components/button";
import { Input } from "../../gaya/b/_ui/input";
import { AksiBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { DialogHapus } from "../../central-kitchen/_bersama/dialog-konfirmasi";
import { ProductFilter } from "../../central-kitchen/_bersama/filter";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { Status, TabelCK, judulHalaman } from "../../central-kitchen/_bersama/tabel";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { TombolAksi, ikonAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { useAkses } from "../../masuk/sesi";
import {
  rpcBahan,
  type DataBahanOutlet,
  type MuatanSimpanBahan,
  type PilihanCkItem,
} from "../_bersama/data-bahan";
import { rpcOutlet } from "../_bersama/data-outlet";
import { useOutletAktif } from "../_bersama/pilih-outlet-navbar";
import { SelOutlet } from "../_bersama/sel-outlet";
import { FormBahanOutlet } from "./form";

const penghalangDokumen = {
  "PO Outlet": { nama: "PO Outlet", href: "/outlet/purchase-order/" },
  "Stok Opname": { nama: "Stok Opname", href: "/outlet/stok-opname/" },
} as const;

function dokumenPenghalang(jenis: string) {
  return penghalangDokumen[jenis as keyof typeof penghalangDokumen];
}

const kolomLaptop = ["Nama", "Satuan dasar", "Berlaku di outlet", "Status"] as const;
const kolomHP = ["Nama", "Satuan dasar", "Berlaku di outlet", "Status"] as const;

type PenghalangHapus = { jenis: string; id: string; nomor: string; label?: string; satuan?: string };

function bacaPenghalang(error: unknown): PenghalangHapus[] | null {
  if (!(error instanceof Error) || !error.cause || typeof error.cause !== "object") return null;
  const cause = error.cause as { message?: unknown; details?: unknown };
  if (cause.message !== "MASIH_DIPAKAI") return null;
  if (typeof cause.details !== "string") return [];
  try {
    const parsed: unknown = JSON.parse(cause.details);
    return Array.isArray(parsed) ? parsed as PenghalangHapus[] : [];
  } catch {
    return [];
  }
}

export default function BahanBakuOutletPage() {
  const akses = useAkses();
  const outletAktif = useOutletAktif();
  const peran = akses.status === "aktif" ? akses.peran : undefined;
  const bolehLihat = Boolean(peran && ["owner", "manager", "purchasing", "finance"].includes(peran));
  const bolehUbah = Boolean(peran && ["owner", "manager", "purchasing"].includes(peran));
  const bolehHapus = Boolean(peran && ["owner", "manager"].includes(peran));

  const muatSemua = useCallback(async () => {
    if (!bolehLihat) return { bahan: [] as DataBahanOutlet[], ck: [] as PilihanCkItem[], outlets: [] as { outlet_id: string; outlet_nama: string }[] };
    const [bahan, ck, pilihanOutlet] = await Promise.all([
      rpcBahan("outlet_daftar_bahan"),
      rpcBahan("outlet_pilihan_ck"),
      rpcOutlet("outlet_pilihan"),
    ]);
    return {
      bahan,
      ck,
      outlets: pilihanOutlet.pilihan.map((o) => ({ outlet_id: o.id, outlet_nama: o.nama })),
    };
  }, [bolehLihat]);
  const sumber = useMuatDaftar(muatSemua);

  const [cari, setCari] = useState("");
  const [status, setStatus] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [edit, setEdit] = useState<DataBahanOutlet | null | undefined>(undefined);
  const [targetHapus, setTargetHapus] = useState<DataBahanOutlet | null>(null);
  const [penghalang, setPenghalang] = useState<PenghalangHapus[] | null>(null);
  const [pesan, setPesan] = useState("");
  const [galatSimpan, setGalatSimpan] = useState("");
  const [galatHapus, setGalatHapus] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [hapusSibuk, setHapusSibuk] = useState(false);
  const [hp, setHp] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 767px)");
    const ukur = () => setHp(media.matches);
    ukur();
    media.addEventListener("change", ukur);
    return () => media.removeEventListener("change", ukur);
  }, []);

  const daftarBahan = useMemo(() => sumber.data?.bahan ?? [], [sumber.data]);
  const daftarOutlet = useMemo(() => {
    if (sumber.data?.outlets.length) return sumber.data.outlets;
    return daftarBahan[0]?.outlet.map((o) => ({ outlet_id: o.outlet_id, outlet_nama: o.outlet_nama })) ?? [];
  }, [sumber.data, daftarBahan]);

  if (akses.status !== "aktif") return null;
  if (!bolehLihat) {
    return (
      <section className="space-y-2">
        <h1 className={judulHalaman}>Bahan Baku</h1>
        <PesanInduk gagal>Peranmu belum memiliki akses ke Bahan Baku Outlet.</PesanInduk>
      </section>
    );
  }

  function bukaHapus(bahan: DataBahanOutlet) {
    const stokAda: PenghalangHapus[] = bahan.outlet
      .filter((o) => o.saldo !== 0)
      .map((o) => ({
        jenis: "Saldo",
        id: o.outlet_id,
        nomor: String(o.saldo),
        label: `${o.outlet_id} ${o.outlet_nama}`,
        satuan: bahan.satuan[0]?.satuan ?? "",
      }));
    setPesan("");
    setGalatHapus("");
    setPenghalang(stokAda.length ? stokAda : null);
    setTargetHapus(bahan);
  }

  async function konfirmasiHapus() {
    if (!targetHapus || !bolehHapus || hapusSibuk) return;
    setHapusSibuk(true);
    setGalatHapus("");
    try {
      await rpcBahan("outlet_hapus_bahan", { id: targetHapus.id });
      const nama = targetHapus.nama;
      setTargetHapus(null);
      setPenghalang(null);
      setEdit(undefined);
      setPesan(`${nama} dihapus.`);
      sumber.muat();
    } catch (err) {
      const daftar = bacaPenghalang(err);
      if (daftar) setPenghalang(daftar);
      else setGalatHapus(err instanceof Error ? err.message : "Bahan baku gagal dihapus.");
    } finally {
      setHapusSibuk(false);
    }
  }

  async function simpan(muatan: MuatanSimpanBahan) {
    setSibuk(true);
    setGalatSimpan("");
    try {
      await rpcBahan("outlet_simpan_bahan", muatan);
      setEdit(undefined);
      setPesan("Bahan baku tersimpan.");
      sumber.muat();
    } catch (err) {
      setGalatSimpan(err instanceof Error ? err.message : "Bahan baku gagal disimpan.");
    } finally {
      setSibuk(false);
    }
  }

  const dialogHapus = bolehHapus && targetHapus && (
    <DialogHapus
      open
      nama="bahan baku"
      identitas={[
        { label: "Nama", value: targetHapus.nama },
        { label: "SKU", value: targetHapus.sku },
      ]}
      deskripsi={penghalang?.length
        ? penghalang.every((item) => item.jenis === "Saldo")
          ? "Nolkan stok di semua outlet sebelum menghapus bahan baku ini."
          : "Selesaikan semua pemakaian bahan berikut sebelum menghapusnya."
        : `${targetHapus.nama} akan dihapus dari daftar di semua outlet.`}
      tertolak={penghalang !== null}
      sibuk={hapusSibuk}
      tutup={() => { if (!hapusSibuk) { setTargetHapus(null); setPenghalang(null); } }}
      konfirmasi={() => void konfirmasiHapus()}
      pesanTertolak={penghalang?.length ? (
        <>
          <p className="font-semibold">{penghalang.every((item) => item.jenis === "Saldo") ? "Stok belum nol" : "Masih dipakai"}</p>
          <ul className="mt-2 divide-y divide-border text-sm">
            {penghalang.map((item) => {
              const dokumen = dokumenPenghalang(item.jenis);
              const saldo = item.jenis === "Saldo";
              return <li key={item.jenis + ":" + item.id} className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0">
                <span className="min-w-0 wrap-anywhere">
                  {dokumen ? `${dokumen.nama} Draf ${item.nomor}`
                    : saldo ? <>{item.label ?? item.id} · {formatNumber(Number(item.nomor)).replace(/^-/, "−")} {item.satuan ?? ""}</>
                    : item.label ?? item.jenis}
                </span>
                {dokumen && <a className="shrink-0 underline" href={dokumen.href + "?id=" + encodeURIComponent(item.id)}>
                  Buka {dokumen.nama}
                </a>}
                {saldo && <a className="shrink-0 underline" href={"/outlet/inventori-stok/?" +
                  new URLSearchParams({ stok: targetHapus.id, outlet: item.id })}>Lihat Detail Stok</a>}
              </li>;
            })}
          </ul>
        </>
      ) : undefined}
      jalanKeluar={penghalang?.length === 0 ? `${targetHapus.nama} tidak bisa dihapus karena masih dipakai.` : undefined}
    >
      {galatHapus && <PesanInduk gagal>{galatHapus}</PesanInduk>}
    </DialogHapus>
  );

  const saringOutlet = outletAktif !== "semua" && daftarOutlet.some((o) => o.outlet_id === outletAktif);
  if (edit !== undefined) {
    return (
      <>
        <FormBahanOutlet
          bahan={edit}
          outletAktif={saringOutlet ? outletAktif : "semua"}
          outletList={daftarOutlet}
          daftarCk={sumber.data?.ck ?? []}
          bolehUbah={bolehUbah}
          bolehHapus={bolehHapus}
          sibuk={sibuk}
          hapusSibuk={hapusSibuk}
          galatServer={galatSimpan}
          kembali={() => { setEdit(undefined); setGalatSimpan(""); }}
          simpan={simpan}
          mintaHapus={bolehHapus ? bukaHapus : undefined}
        />
        {dialogHapus}
      </>
    );
  }

  const kolom = [...(hp ? kolomHP : kolomLaptop)];
  const kata = cari.trim().toLowerCase();
  const dasar = daftarBahan.filter((b) => {
    const cocokOutlet = !saringOutlet || b.outlet.some((o) => o.outlet_id === outletAktif && o.berlaku);
    const cocokCari = !kata || `${b.nama} ${b.sku}`.toLowerCase().includes(kata);
    return cocokOutlet && cocokCari;
  });
  const tersaringStatus = dasar.filter(
    (b) => !status.length || status.includes(b.status === "aktif" ? "Aktif" : "Nonaktif"),
  );
  const tersaring = Boolean(kata || status.length);
  function reset() {
    setCari("");
    setStatus([]);
    setPage(1);
  }

  const rows = tersaringStatus.map((b) => {
    const berlaku = b.outlet.filter((o) => o.berlaku);
    const sel: Record<string, React.ReactNode> = {
      Nama: (
        <div key="nama" className="min-w-0 max-w-56">
          <TeksSel className="block truncate">{b.nama}</TeksSel>
          <span className="block text-xs text-muted-foreground">{b.sku}</span>
        </div>
      ),
      "Satuan dasar": b.satuan[0]?.satuan ?? "—",
      "Berlaku di outlet": (
        <SelOutlet
          key="outlet"
          daftar={berlaku}
          semua={b.outlet.length > 0 && berlaku.length === b.outlet.length}
        />
      ),
      Status: <Status key="status" nilai={b.status === "aktif" ? "Aktif" : "Nonaktif"} />,
    };
    return {
      id: b.id,
      sel: kolom.map((k) => sel[k]),
      aksi: (
        <AksiBaris
          nama={b.nama}
          jumlahMaks={2}
          tindakan={bolehUbah ? [
            {
              nama: "Ubah",
              ikon: ikonAksi.ubah,
              jalankan: () => { setPesan(""); setGalatSimpan(""); setEdit(b); },
            },
            ...(bolehHapus ? [{
              nama: "Hapus",
              ikon: ikonAksi.hapus,
              jalankan: () => bukaHapus(b),
            }] : []),
          ] : [
            {
              nama: "Lihat",
              ikon: ikonAksi.lihat,
              jalankan: () => { setPesan(""); setGalatSimpan(""); setEdit(b); },
            },
          ]}
        />
      ),
    };
  });

  return (
    <section className="flex min-h-0 flex-1 flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className={judulHalaman}>Bahan Baku</h1>
          <p className="text-muted-foreground">Satu daftar bahan untuk semua outlet</p>
        </div>
        {bolehUbah && (
          <TombolAksi
            aksi="tambah"
            utama
            disabled={!sumber.data || !!sumber.galat}
            onClick={() => { setPesan(""); setGalatSimpan(""); setEdit(null); }}
          >
            Buat bahan baku
          </TombolAksi>
        )}
      </header>
      {pesan && <PesanInduk>{pesan}</PesanInduk>}
      <TabelCK
        judul="Bahan Baku"
        kolom={kolom}
        rows={rows}
        aksi
        page={page}
        setPage={setPage}
        cari={
          <Input
            value={cari}
            onChange={(e) => { setCari(e.target.value); setPage(1); }}
            placeholder="Cari bahan baku…"
            aria-label="Cari bahan baku"
            type="search"
          />
        }
        toolbar={
          <>
            <ProductFilter
              label="Status"
              statusBaris={dasar.map((b) => (b.status === "aktif" ? "Aktif" : "Nonaktif"))}
              values={["Aktif", "Nonaktif"]}
              selected={status}
              onChange={(v) => { setStatus(v); setPage(1); }}
            />
            {tersaring && (
              <Button variant="ghost" size="sm" onClick={reset}>
                Reset
              </Button>
            )}
          </>
        }
        memuat={!sumber.data && !sumber.galat}
        pesan={sumber.galat ? <GalatMuat galat="Data bahan baku gagal dimuat." coba={sumber.muat} /> : undefined}
        kosong={tersaring
          ? { reset }
          : { judul: "Belum ada bahan baku", catatan: "Tambahkan bahan baku untuk mulai mengatur outlet." }}
      />
      {dialogHapus}
    </section>
  );
}
