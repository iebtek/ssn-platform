"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { Eye, Package } from "lucide-react";
import { labelOutlet } from "@ssn/domain";
import { Button } from "@ssn/ui/components/button";
import { Card } from "../../gaya/b/_ui/card";
import { Input } from "../../gaya/b/_ui/input";
import { BilahFilter } from "../../central-kitchen/_bersama/bilah-filter";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { KartuRingkasHariIni } from "../../central-kitchen/_bersama/kartu-ringkas-hari-ini";
import { KepalaDetail } from "../../central-kitchen/_bersama/kepala-detail";
import { GalatMuat, GarisMemuat, KerangkaMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { RentangTanggal } from "../../central-kitchen/_bersama/rentang-tanggal";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import {
  Kembali, StokSekarang, Tabel, angka, daftarLayout, formLayout, judul, kartu, tanggalTabel,
  type BarisStok,
} from "../../central-kitchen/inventori-stok/tampilan";
import { useJejakDetail } from "../../_kerangka/workspace-shell";
import { useAkses } from "../../masuk/sesi";
import {
  formatRupiahOutlet,
  periodeBulanIni,
  rpcBahan,
  type BarisRekapStokOutlet,
  type StatusStokOutlet,
} from "../_bersama/data-bahan";
import { rpcOutlet } from "../_bersama/data-outlet";
import { useOutletAktif } from "../_bersama/pilih-outlet-navbar";
import { alamatOpname } from "../stok-opname/data";
import { BadgeStatusStok, FilterStatusStok, MenuKolomOutlet, grupKolom, kolomBiasa, namaGrup } from "./kolom";

type NamaKolom =
  | "Nama Barang"
  | "Outlet"
  | "Satuan"
  | "Min"
  | "Awal"
  | "Masuk"
  | "Faktur"
  | "Terima Mutasi"
  | "Keluar"
  | "Terbuang"
  | "Kirim Mutasi"
  | "Selisih Opname"
  | "Selisih Hitung"
  | "Telat Input"
  | "Akhir"
  | "Status"
  | "Aksi";

const semuaKolom: NamaKolom[] = [
  "Nama Barang", "Outlet", "Satuan", "Min", "Awal",
  "Masuk", "Faktur", "Terima Mutasi", "Keluar", "Terbuang", "Kirim Mutasi",
  "Selisih Opname", "Selisih Hitung", "Telat Input", "Akhir", "Status", "Aksi",
];
const kolomAngka = [
  "Min", "Awal", "Masuk", "Faktur", "Terima Mutasi", "Keluar", "Terbuang",
  "Kirim Mutasi", "Selisih Opname", "Selisih Hitung", "Telat Input", "Akhir",
];
const statusValues: StatusStokOutlet[] = ["Normal", "Di bawah Min", "Minus"];
const peranStok = new Set(["owner", "manager", "purchasing", "finance", "crew"]);
const peranUbahBahan = new Set(["owner", "manager", "purchasing"]);

function tanggalSah(teks: string | null): teks is string {
  if (!teks || !/^(?!0000)\d{4}-\d{2}-\d{2}$/.test(teks)) return false;
  const waktu = Date.parse(teks + "T00:00:00Z");
  return Number.isFinite(waktu) && new Date(waktu).toISOString().slice(0, 10) === teks;
}

function DetailStok({
  outletId,
  bahanId,
  pratinjau,
  periode,
  kembali,
}: {
  outletId: string;
  bahanId: string;
  pratinjau?: BarisRekapStokOutlet;
  periode: [string,string];
  kembali: () => void;
}) {
  const muatDetail = useCallback(
    () => rpcBahan("outlet_detail_stok", { outlet_id: outletId, bahan_id: bahanId }),
    [outletId, bahanId],
  );
  const { data, galat, muat } = useMuatDaftar(muatDetail);
  const jejakKembali = useCallback(() => kembali(), [kembali]);
  const ringkas = data ?? pratinjau;
  useJejakDetail("Detail Stok", jejakKembali, ringkas?.nama);

  const konversi = data ? data.satuan.filter((s) => s.urutan > 1) : [];
  const hargaModal = data?.harga_modal ?? 0;
  return (
    <section className={formLayout}>
      <KepalaDetail
        judul="Detail Stok"
        statusTambahan={ringkas && <BadgeStatusStok nilai={ringkas.status_stok} />}
        identitas={ringkas && `${ringkas.nama} · ${ringkas.sku} · ${labelOutlet(ringkas.outlet_id, ringkas.outlet_nama)}`}
        kembali={<Kembali href="/outlet/inventori-stok/" asal="Inventori Stok" buka={kembali} />}
      />
      <Card className={kartu} role="region" aria-label="Informasi stok">
        <h2 className="text-base font-semibold">Informasi stok</h2>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm md:grid-cols-3">
          {data ? <StokSekarang saldo={data.saldo} dasar={data.satuan_dasar} min={data.min_stok} /> : (
            <div className="min-w-0">
              <dt className="text-muted-foreground">Stok sekarang</dt>
              <dd className="text-3xl leading-tight font-bold tracking-tight">—</dd>
            </div>
          )}
          <div className="min-w-0">
            <dt className="text-muted-foreground">Harga modal rata-rata</dt>
            <dd className="wrap-anywhere font-semibold tabular-nums">
              {data ? `${formatRupiahOutlet(hargaModal)} / ${data.satuan_dasar}` : "—"}
            </dd>
            {konversi.map((s) => (
              <dd key={s.satuan} className="wrap-anywhere font-medium text-muted-foreground tabular-nums">
                {formatRupiahOutlet(hargaModal * s.konversi_ke_dasar)} / {s.satuan}
              </dd>
            ))}
          </div>
        </dl>
        <hr className="border-border" />
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm md:grid-cols-3">
          {[
            ["SKU", ringkas?.sku],
            ["Satuan dasar", ringkas?.satuan_dasar],
            ["Sumber", ringkas?.sumber],
          ].map(([label, nilai]) => (
            <div key={label} className="min-w-0">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="wrap-anywhere font-semibold">{nilai ?? "—"}</dd>
            </div>
          ))}
          <div className="col-span-2 min-w-0">
            <dt className="text-muted-foreground">Konversi satuan</dt>
            <dd className="mt-1 flex flex-wrap gap-1.5">
              {konversi.length ? konversi.map((s) => (
                <span key={s.satuan} className="max-w-full wrap-anywhere rounded-md bg-muted px-2 py-0.5 text-xs font-medium">
                  1 {s.satuan} = {angka(s.konversi_ke_dasar)} {data?.satuan_dasar}
                </span>
              )) : "—"}
            </dd>
          </div>
        </dl>
      </Card>
      {galat ? (
        <GalatMuat galat={galat} coba={muat} ulangGalatBiasa />
      ) : !data ? (
        <KerangkaMuat kolom={["Tanggal", "Gerakan", "Perubahan", "Stok Setelah", "Dokumen"]} />
      ) : (
        <>
          <Card className={kartu}>
            <h2 className="font-semibold">Pergerakan Stok</h2>
            <Tabel
              pagerAktif={false}
              kolomAngka={["Perubahan", "Stok Setelah"]}
              kolom={["Tanggal", "Gerakan", "Perubahan", "Stok Setelah", "Dokumen"]}
              kosong={{ judul: "Belum ada pergerakan stok", catatan: "Pergerakan stok barang ini akan muncul di sini." }}
              baris={data.kartu_stok.map((k) => ({
                id: String(k.urutan_simpan),
                sel: [
                  tanggalTabel(k.tanggal),
                  (k.jenis_mutasi === "void" || k.jenis_mutasi === "Void Opname" ? "Void · " : "") + k.kolom_daftar,
                  angka(k.perubahan),
                  angka(k.stok_setelah),
                  k.jenis_dokumen === "Opname" && k.nomor_dokumen
                    ? <Link key="opname" className="text-primary underline" href={alamatOpname + "?" + new URLSearchParams({
                        id: k.dokumen_id, stok: bahanId, outlet: outletId, dari: periode[0], sampai: periode[1],
                      })}>{k.nomor_dokumen}</Link> : k.jenis_dokumen,
                ],
              }))}
            />
          </Card>
          <Card className={kartu}>
            <h2 className="font-semibold">Riwayat Harga Beli</h2>
            <Tabel
              pagerAktif={false}
              kolomAngka={["Harga faktur", "Modal sesudah"]}
              kolom={["Tanggal", "Harga faktur", "Modal sesudah", "Dokumen", "Status"]}
              kosong={{ judul: "Belum ada pembelian", catatan: "Harga dari Faktur Pembelian barang ini akan tampil di sini." }}
              baris={data.riwayat_harga.map((r) => ({
                id: String(r.id),
                sel: [
                  tanggalTabel(r.tanggal),
                  formatRupiahOutlet(r.harga_faktur),
                  formatRupiahOutlet(r.modal_sesudah),
                  r.nomor_dokumen,
                  <BadgeStatusStok key="status" nilai={r.status} />,
                ],
              }))}
            />
          </Card>
        </>
      )}
    </section>
  );
}

export default function InventoriStokOutletPage() {
  const akses = useAkses();
  const outletNavbar = useOutletAktif();
  const peran = akses.status === "aktif" ? String(akses.peran) : "";
  const bolehLihat = akses.status === "aktif" && peranStok.has(peran);
  const bolehBukaBahan = akses.status === "aktif" && peranUbahBahan.has(peran);
  const adalahCrew = peran === "crew";

  const [[mulai, akhir], setPeriode] = useState<[string, string]>(() => [...periodeBulanIni()]);
  const [cari, setCari] = useState("");
  const [status, setStatus] = useState<string[]>([]);
  const [balik, setBalik] = useState(false);
  const [pilih, setPilih] = useState<string[]>(["Outlet", ...kolomBiasa]);
  const [rincian, setRincian] = useState<string[]>([]);
  const [detail, setDetail] = useState<{ outlet: string; stok: string } | null>(null);

  useEffect(() => {
    const sync = () => {
      const qs = new URLSearchParams(window.location.search);
      const dari = qs.get("dari");
      const sampai = qs.get("sampai");
      if (tanggalSah(dari) && tanggalSah(sampai) && dari <= sampai) setPeriode([dari, sampai]);
      const stok = qs.get("stok");
      const outlet = qs.get("outlet");
      setDetail(stok && outlet ? { stok, outlet } : null);
    };
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);

  const muatPilihan = useCallback(
    () => (bolehLihat ? rpcOutlet("outlet_pilihan") : Promise.resolve(null)),
    [bolehLihat],
  );
  const pilihanOutlet = useMuatDaftar(muatPilihan);
  const outletTersedia = pilihanOutlet.data?.pilihan;
  const outletEfektif = adalahCrew
    ? (pilihanOutlet.data?.outlet_id ?? "")
    : outletNavbar !== "semua" && (!outletTersedia || outletTersedia.some((o) => o.id === outletNavbar))
      ? outletNavbar
      : "semua";
  const modeSemua = !adalahCrew && outletEfektif === "semua";

  const muatRekap = useCallback(
    () => {
      if (!bolehLihat || !pilihanOutlet.data) return Promise.resolve({ siap: false, rows: [] as BarisRekapStokOutlet[] });
      return rpcBahan("outlet_rekap_stok", {
        outlet_id: modeSemua ? null : outletEfektif,
        mulai,
        akhir,
      }).then((rows) => ({ siap: true, rows }));
    },
    [bolehLihat, pilihanOutlet.data, modeSemua, outletEfektif, mulai, akhir],
  );
  const rekap = useMuatDaftar(muatRekap);

  const buka = useCallback((outlet: string, stok: string) => {
    const url = outlet && stok
      ? `${window.location.pathname}?stok=${encodeURIComponent(stok)}&outlet=${encodeURIComponent(outlet)}&dari=${encodeURIComponent(mulai)}&sampai=${encodeURIComponent(akhir)}`
      : window.location.pathname;
    window.history.pushState(null, "", url);
    setDetail(outlet && stok ? { outlet, stok } : null);
  }, [mulai, akhir]);

  const hasil = useMemo(() => {
    const kata = cari.trim().toLocaleLowerCase("id-ID");
    const daftar = (rekap.data?.rows ?? []).filter((item) => {
      const label = labelOutlet(item.outlet_id, item.outlet_nama);
      const cocokCari = !kata || `${item.nama} ${item.sku} ${label}`.toLocaleLowerCase("id-ID").includes(kata);
      const cocokStatus = !status.length || status.includes(item.status_stok);
      return cocokCari && cocokStatus;
    });
    return daftar.sort((a, b) => {
      const arah = balik ? -1 : 1;
      return arah * (a.nama.localeCompare(b.nama, "id") || a.outlet_id.localeCompare(b.outlet_id));
    });
  }, [rekap.data, cari, status, balik]);

  const counts = useMemo(() => {
    const hasilCounts = { Normal: 0, "Di bawah Min": 0, Minus: 0 };
    for (const item of hasil) hasilCounts[item.status_stok] = (hasilCounts[item.status_stok] ?? 0) + 1;
    return hasilCounts;
  }, [hasil]);

  const segmen = useMemo(() => [
    { label: "Normal", jumlah: counts.Normal, warna: "success" as const },
    { label: "Di bawah Min", jumlah: counts["Di bawah Min"], warna: "warning" as const },
    { label: "Minus", jumlah: counts.Minus, warna: "destructive" as const },
  ], [counts]);

  if (akses.status !== "aktif") return null;
  if (!bolehLihat) {
    return (
      <section className="space-y-2">
        <h1 className={judul}>Inventori Stok</h1>
        <PesanInduk gagal>Peranmu belum memiliki akses ke Inventori Stok Outlet.</PesanInduk>
      </section>
    );
  }

  if (detail) {
    const pratinjau = (rekap.data?.rows ?? []).find(
      (item) => item.outlet_id === detail.outlet && item.bahan_id === detail.stok,
    );
    return <DetailStok key={JSON.stringify([detail.outlet, detail.stok])} outletId={detail.outlet} bahanId={detail.stok} pratinjau={pratinjau} periode={[mulai,akhir]} kembali={() => buka("", "")} />;
  }

  const daftarKolomMenu = modeSemua ? ["Outlet", ...kolomBiasa] : kolomBiasa;
  const kolomTersedia = modeSemua ? semuaKolom : semuaKolom.filter((k) => k !== "Outlet");
  const kolomTampil = kolomTersedia.filter((k) =>
    k === "Nama Barang" || k === "Aksi" || (k === "Outlet" && modeSemua) || namaGrup.includes(k)
    || pilih.includes(k) || rincian.includes(grupKolom[k]) || (grupKolom[k] && grupKolom[k] !== k),
  );

  const adaFilter = Boolean(cari.trim() || status.length);
  const reset = () => {
    setCari("");
    setStatus([]);
  };

  const jumlahOutlet = pilihanOutlet.data?.pilihan.length ?? 0;
  const satuanRingkas = modeSemua
    ? (jumlahOutlet > 0 ? `stok barang di ${jumlahOutlet} outlet` : "stok barang di semua outlet")
    : "barang aktif";

  const baris: BarisStok[] = hasil.map((item) => {
    const outletText = labelOutlet(item.outlet_id, item.outlet_nama);
    const nilai: Record<NamaKolom, ReactNode> = {
      "Nama Barang": <TeksSel key="nama" className="block w-36 md:w-auto md:min-w-36 md:max-w-48">{item.nama}</TeksSel>,
      Outlet: <span className="whitespace-nowrap">{outletText}</span>,
      Satuan: item.satuan_dasar,
      Min: item.min_stok == null ? "—" : angka(item.min_stok),
      Awal: angka(item.awal),
      Masuk: angka(item.masuk),
      Faktur: angka(item.faktur),
      "Terima Mutasi": angka(item.terima_mutasi),
      Keluar: angka(item.keluar),
      Terbuang: angka(item.terbuang),
      "Kirim Mutasi": angka(item.kirim_mutasi),
      "Selisih Opname": angka(item.selisih_opname),
      "Selisih Hitung": angka(item.selisih_hitung),
      "Telat Input": angka(item.telat_input),
      Akhir: angka(item.saldo_akhir),
      Status: <BadgeStatusStok key="status" nilai={item.status_stok} />,
      Aksi: (
        <Button
          variant="ghost"
          size="icon"
          className="size-8"
          aria-label={`Lihat stok ${item.nama} ${outletText}`}
          title="Lihat stok"
          onClick={() => buka(item.outlet_id, item.bahan_id)}
        >
          <Eye />
        </Button>
      ),
    };
    return { id: item.id, sel: kolomTampil.map((k) => nilai[k]) };
  });

  const galatMuat = pilihanOutlet.galat ?? rekap.galat;
  const sedangMemuat = !galatMuat && (!pilihanOutlet.data || !rekap.data?.siap);
  const cobaMuat = () => {
    if (pilihanOutlet.galat) pilihanOutlet.muat();
    else rekap.muat();
  };
  return (
    <section className={"relative " + daftarLayout}>
      <header>
        <h1 className={judul}>Inventori Stok</h1>
      </header>
      <BilahFilter
        label="Pencarian dan filter stok"
        cari={
          <Input
            aria-label="Cari barang"
            placeholder="Cari barang…"
            value={cari}
            onChange={(e) => setCari(e.target.value)}
          />
        }
        filter={
          <>
            <RentangTanggal
              nilai={[mulai, akhir]}
              ubah={(baruMulai, baruAkhir) => setPeriode([baruMulai, baruAkhir])}
            />
            <FilterStatusStok
              values={statusValues}
              selected={status}
              onChange={setStatus}
            />
            {adaFilter && (
              <Button size="sm" variant="ghost" onClick={reset}>Reset</Button>
            )}
          </>
        }
        kolom={
          <MenuKolomOutlet
            daftarKolom={daftarKolomMenu}
            kolom={pilih}
            rincian={rincian}
            ubahKolom={setPilih}
            ubahRincian={setRincian}
          />
        }
      />
      {!galatMuat && (
        <KartuRingkasHariIni
          kunci={`outlet-stok:${mulai}/${akhir}/${outletEfektif}`}
          judul="Jumlah barang"
          ikon={<Package />}
          nilai={hasil.length}
          formatNilai={angka}
          satuan={satuanRingkas}
          total={hasil.length}
          segmen={segmen}
          memuat={sedangMemuat}
          selaluTerbuka
        />
      )}
      {rekap.data && rekap.menyegarkan && <GarisMemuat />}
      {galatMuat ? (
        <GalatMuat galat={galatMuat} coba={cobaMuat} ulangGalatBiasa />
      ) : sedangMemuat ? (
        <KerangkaMuat kolom={kolomTampil.filter((k) => !grupKolom[k] || grupKolom[k] === k)} />
      ) : (
        <Tabel
          periode={`${mulai}/${akhir}/${outletEfektif}`}
          key={`${cari}|${status.join(",")}|${mulai}|${akhir}|${outletEfektif}|${balik}`}
          nama="Inventori Stok"
          urut={() => setBalik((lama) => !lama)}
          rapat
          grup={grupKolom}
          rincianAktif={rincian}
          toggleGrup={(nama) => setRincian((lama) => (lama.includes(nama) ? lama.filter((k) => k !== nama) : [...lama, nama]))}
          kolomAngka={kolomAngka}
          kolom={kolomTampil}
          baris={baris}
          kosong={adaFilter
            ? { reset }
            : {
                judul: "Belum ada barang",
                catatan: "Barang yang berlaku di outlet ini akan tampil di sini.",
                aksi: bolehBukaBahan
                  ? <Button asChild size="sm"><Link href="/outlet/bahan-baku/">Buka Bahan Baku</Link></Button>
                  : undefined,
              }}
        />
      )}
    </section>
  );
}
