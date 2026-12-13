"use client";

import { Suspense, useCallback, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@ssn/ui/components/button";
import { Input } from "@ssn/ui/components/input";
import { Tabs, TabsList, TabsTrigger } from "@ssn/ui/components/tabs";
import { formatNamaOrang, formatNumber } from "@ssn/domain";
import { ringkasBulanAbsen } from "../../../../../packages/domain/src/hrd/rekap-absen";
import { AksesKomunikasi } from "../../_hrd/komunikasi-ui";
import { useAkses } from "../../masuk/sesi";
import { AksiBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { PilihBulan } from "../../central-kitchen/_bersama/pilih-bulan";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { TabelCK, judulHalaman } from "../../central-kitchen/_bersama/tabel";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { hariIni } from "../../central-kitchen/_bersama/tanggal-ck";
import { ikonAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { labelHari, labelMenit, labelOutlet } from "../periksa-foto/data";
import { bacaRekapAbsen, bulanRekap, jamAbsen, labelBulan, labelSebab, menjadiTemuan, opsiBulanRekap, rekapPath, type BarisTemuan, type RekapAbsen } from "./data";
import { StatusHariAbsen } from "./status-hari";
import { usePutusanHari } from "./tindakan";
import Rincian from "./rincian/layar";

const judul = "Rekap absen";
const kolomAngka = ["Hadir","Telat","Alpa","Izin","Sakit","Libur","Total jam","Perlu dicek"];

function Rekap() {
  const akses = useAkses();
  const query = useSearchParams();
  const router = useRouter();
  const hari = hariIni();
  const sekarang = hari.slice(0, 7);
  const belum = query.get("belum") === hari;
  const bulanUrl = bulanRekap(query.get("bulan"), sekarang);
  const outletUrl = query.get("outlet") ?? "";
  const [bulan, setBulan] = useState(bulanUrl);
  const [outlet, setOutlet] = useState(outletUrl);
  const [tab, setTab] = useState(query.get("tab") === "perlu-dicek" ? "cek" : "orang");
  const [cari, setCari] = useState("");
  const [page, setPage] = useState(1);
  const [ids, setIds] = useState<string[]>([]);
  const ambil = useCallback(() => bacaRekapAbsen(bulan, outlet), [bulan, outlet]);
  const hasil = useMuatDaftar(ambil);
  const data = hasil.data;
  const [opsiOutlet, setOpsiOutlet] = useState<RekapAbsen["outlet"]>([]);
  if (data?.outlet && data.outlet !== opsiOutlet) setOpsiOutlet(data.outlet);
  const bolehPutus = akses.status === "aktif" && akses.peran === "hrd" && !data?.tertutup;
  const putusan = usePutusanHari(hasil.segarkan, () => setIds([]));
  const cek = tab === "cek";
  const kata = cari.trim().toLocaleLowerCase("id");
  const orang = (data?.orang ?? []).filter((o) => o.nama.toLocaleLowerCase("id").includes(kata));
  const ringkasan = belum ? orang.filter((o) => o.hari.some((h) => h.tanggal === data?.sampai && h.belum_absen)) : orang;
  const temuan = orang.flatMap((o) => o.hari.filter((h) => h.perlu_dicek).map((h) => menjadiTemuan(o,h)))
    .sort((a,b) => b.tanggal.localeCompare(a.tanggal) || a.nama.localeCompare(b.nama,"id"));
  function reset() { setPage(1); setIds([]); }
  function ubahFilter(perubahan: Record<string, string>, simpanRiwayat = false) {
    const params = new URLSearchParams(query);
    for (const [kunci, nilai] of Object.entries(perubahan)) {
      if (nilai) params.set(kunci, nilai);
      else params.delete(kunci);
    }
    if (perubahan.bulan) setBulan(perubahan.bulan);
    if ("outlet" in perubahan) setOutlet(perubahan.outlet);
    reset();
    const tujuan = rekapPath + (params.size ? "?" + params : "");
    if (simpanRiwayat) router.push(tujuan, { scroll: false });
    else router.replace(tujuan, { scroll: false });
  }
  const url = new URLSearchParams({ bulan, ...(outlet ? { outlet } : {}) });
  const bukaRinci = (id: string) => rekapPath + "?" + new URLSearchParams({ ...Object.fromEntries(url), karyawan:id });
  const barisTemuan = (r: BarisTemuan) => ({
    id: r.id, pilihan: { label: r.nama + " " + labelHari(r.tanggal) },
    sel: [
      <div key="nama" className="min-w-0">
        <TeksSel bukaSaatDiketuk className="block max-w-24 sm:max-w-52">{formatNamaOrang(r.nama)}</TeksSel>
        <TeksSel bukaSaatDiketuk className="block max-w-24 text-xs text-muted-foreground sm:max-w-52">{labelSebab(r.sebab)}</TeksSel>
      </div>,
      <StatusHariAbsen key="status" hari={r} />,
      labelHari(r.tanggal),labelOutlet(r.outlet_id,r.outlet),jamAbsen(r.masuk),jamAbsen(r.pulang),
    ],
    aksi: bolehPutus && <AksiBaris nama={r.nama + " " + labelHari(r.tanggal)} jumlahMaks={2}
      disabled={putusan.sibuk || hasil.menyegarkan} tindakan={putusan.aksi(r)} />,
  });
  const galatMuat = hasil.galat && <GalatMuat galat={hasil.galat} coba={hasil.muat} />;
  return <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
    <header>
      <h1 className={judulHalaman}>{judul}</h1>
      {data && <p className="text-sm text-muted-foreground">{labelBulan(bulan)} · sampai {labelHari(data.sampai)}</p>}
    </header>
    {(cek ? temuan.length : ringkasan.length) > 0 && galatMuat}
    {putusan.pesan}
    <Tabs value={tab} onValueChange={(t) => { setTab(t); reset(); }} className="min-h-0 flex-1">
      <TabelCK judul={cek ? "Perlu dicek" : "Rekap per orang"}
        kolom={cek ? ["Nama","Status","Tanggal","Outlet","Masuk","Pulang"] : ["Nama","Outlet",...kolomAngka]}
        kolomAngka={cek ? [] : kolomAngka} page={page} setPage={setPage} aksi={!cek || bolehPutus}
        kosong={{
          judul: cek ? "Tidak ada absen yang perlu dicek" : "Belum ada rekap absen",
          catatan: cek ? "Absen yang perlu diperiksa akan muncul di sini." : "Rekap absen pada bulan ini akan muncul di sini.",
          reset: !!(kata || outlet || bulan !== sekarang || (belum && !cek)) && (() => {
            setCari(""); ubahFilter({ bulan: sekarang, outlet: "", belum: "" });
          }),
        }}
        pesan={galatMuat}
        memuat={!data && hasil.menyegarkan} menyegarkan={!!data && hasil.menyegarkan}
        cari={<Input aria-label="Cari nama" placeholder="Cari nama" value={cari}
          onChange={(e) => { setCari(e.target.value); reset(); }} />}
        toolbar={<>
          <PilihBulan label="Bulan Rekap absen" nilai={bulan + "-01"} opsi={opsiBulanRekap(sekarang)}
            ubah={(nilai) => ubahFilter({ bulan: nilai.slice(0, 7), belum: "" }, true)} />
          <Pilihan label="Outlet" className="w-auto" value={outlet} ubah={(nilai) => ubahFilter({ outlet: nilai })}
            opsi={[{ value:"", label:"Semua Outlet" },...opsiOutlet.map((o) => ({ value:o.id, label:labelOutlet(o.id,o.nama) }))]} />
          {belum && !cek && <Button type="button" size="sm" variant="outline" onClick={() => ubahFilter({ belum: "" })}>Belum absen · Hapus filter</Button>}
        </>}
        tab={{ aktif:tab, navigasi:<div className="border-b">
          <TabsList variant="line" aria-label="Tampilan rekap absen">
            <TabsTrigger value="orang">Rekap per orang {data && formatNumber(ringkasan.length)}</TabsTrigger>
            <TabsTrigger value="cek">Perlu dicek {data && formatNumber(temuan.length)}</TabsTrigger>
          </TabsList>
        </div> }}
        pilihan={cek && bolehPutus ? { ids, onChange:setIds, syarat:"perlu dicek", aksi: (terpilih) =>
          putusan.massal(temuan.filter((r) => terpilih.includes(r.id)),hasil.menyegarkan) } : undefined}
        rows={cek ? temuan.map(barisTemuan) : ringkasan.map((o) => {
          const r = ringkasBulanAbsen(o.hari,bulan,data?.sampai ?? hariIni());
          const tempat = outlet ? o.hari[0] : o;
          return { id:o.id, sel:[formatNamaOrang(o.nama),labelOutlet(tempat.outlet_id,tempat.outlet),formatNumber(r.hadir),formatNumber(r.telat),
            formatNumber(r.alpa),formatNumber(r.izin),formatNumber(r.sakit),formatNumber(r.libur),labelMenit(r.menit),
            formatNumber(r.perluDicek)], aksi:<AksiBaris nama={o.nama} jumlahMaks={1}
            tindakan={[{ nama:"Lihat rincian", ikon:ikonAksi.lihat, href:bukaRinci(o.id) }]} /> };
        })} />
    </Tabs>
    {putusan.dialog}
  </section>;
}

function HalamanRekap() {
  return useSearchParams().has("karyawan") ? <Rincian /> : <Rekap />;
}

function HalamanRekapBerubah() {
  const query = useSearchParams();
  return <HalamanRekap key={query.toString()} />;
}

export default function Page() {
  return <AksesKomunikasi peran={["hrd","owner","manager"]}><Suspense><HalamanRekapBerubah /></Suspense></AksesKomunikasi>;
}
