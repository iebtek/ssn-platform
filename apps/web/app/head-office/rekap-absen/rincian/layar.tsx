"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, CalendarCheck, CalendarMinus, CircleAlert, CircleCheck, Clock3, Stethoscope } from "lucide-react";
import { formatNumber } from "@ssn/domain";
import { Tabs, TabsList, TabsTrigger } from "@ssn/ui/components/tabs";
import { Button } from "@ssn/ui/components/button";
import { nilaiHariAbsen, ringkasBulanAbsen } from "../../../../../../packages/domain/src/hrd/rekap-absen";
import { useAkses } from "../../../masuk/sesi";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../../gaya/b/_ui/dialog";
import { AksiBaris } from "../../../central-kitchen/_bersama/aksi-baris";
import { KartuRingkasHariIni } from "../../../central-kitchen/_bersama/kartu-ringkas-hari-ini";
import { GalatMuat, useMuatDaftar } from "../../../central-kitchen/_bersama/muat";
import { RiwayatStatus } from "../../../central-kitchen/_bersama/status";
import { TabelCK, judulHalaman } from "../../../central-kitchen/_bersama/tabel";
import { TeksSel } from "../../../central-kitchen/_bersama/tabel-dasar";
import { hariIni } from "../../../central-kitchen/_bersama/tanggal-ck";
import { ikonAksi } from "../../../central-kitchen/_bersama/tombol-aksi";
import { labelHari, labelMenit, labelOutlet } from "../../periksa-foto/data";
import { bacaRekapAbsen, bulanValid, jamAbsen, labelBulan, labelSebab, menjadiTemuan, rekapPath, type BarisTemuan } from "../data";
import { StatusHariAbsen } from "../status-hari";
import { usePutusanHari } from "../tindakan";

function RingkasanRinci({ total, memuat }: { total: ReturnType<typeof ringkasBulanAbsen>; memuat: boolean }) {
  const metrik = [
    { judul:"Hadir", ikon:CircleCheck, nilai:total.hadir, satuan:"hari", keterangan:formatNumber(total.hadir-total.telat) + " tepat waktu" },
    { judul:"Telat", ikon:Clock3, nilai:total.telat, satuan:"kali", keterangan:formatNumber(total.menitTelat) + " mnt seluruhnya" },
    { judul:"Alpa", ikon:CircleAlert, nilai:total.alpa, satuan:"hari", keterangan:"Belum ada absen" },
    { judul:"Izin", ikon:CalendarCheck, nilai:total.izin, satuan:"hari", keterangan:"Izin disetujui" },
    { judul:"Sakit", ikon:Stethoscope, nilai:total.sakit, satuan:"hari", keterangan:"Izin sakit disetujui" },
    { judul:"Libur", ikon:CalendarMinus, nilai:total.libur, satuan:"hari", keterangan:"Sesuai jadwal" },
    { judul:"Total jam", ikon:Clock3, nilai:total.menit, satuan:"", formatNilai:labelMenit,
      keterangan:total.perluDicek ? formatNumber(total.perluDicek) + " hari menunggu pemeriksaan" : "Jam yang sudah dihitung" },
  ];
  return <div className="grid min-w-0 grid-cols-2 gap-3 lg:grid-cols-4 [&>*:last-child]:col-span-2" aria-label="Ringkasan rekap absen">
    {metrik.map(({ judul, ikon:Ikon, keterangan, ...nilai }) => <KartuRingkasHariIni key={judul} kunci={"rekap-absen:" + judul}
      judul={judul} ikon={<Ikon />} diam memuat={memuat} segmen={[]}
      keteranganBolehTurun keterangan={nilai.nilai ? keterangan : undefined} {...nilai} />)}
  </div>;
}

function DialogJejak({ row, tutup }: { row: BarisTemuan; tutup: () => void }) {
  return <Dialog open onOpenChange={(buka) => { if (!buka) tutup(); }}>
    <DialogContent showCloseButton={false} className="max-h-[85dvh] grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden">
      <DialogHeader className="border-b pb-4 text-left">
        <DialogTitle>Jejak keputusan</DialogTitle>
        <DialogDescription>{row.nama} · {labelHari(row.tanggal)}</DialogDescription>
      </DialogHeader>
      <div className="overflow-y-auto">
        <RiwayatStatus baris={row.jejak.map((j) => ({ id:j.dibuat, waktu:j.dibuat,
          status:j.putusan === "tolak" ? "Ditolak" : "Selesai",
          catatan:[j.peran_pelaku === "owner" ? "Owner" : "HRD", j.jenis === "foto" ? "Foto " + (j.putusan === "ok" ? "OK" : "ditolak")
            : j.putusan === "sah" ? "Hari disahkan" : "Hari ditolak", j.alasan,
            j.atribut.length ? "Atribut: " + j.atribut.join(", ") : "", labelSebab(j.sebab)].filter(Boolean).join(" · ") }))} />
      </div>
      <DialogFooter className="border-t pt-4"><Button variant="outline" onClick={tutup}>Tutup</Button></DialogFooter>
    </DialogContent>
  </Dialog>;
}

export default function Rincian() {
  const query = useSearchParams();
  const bulanan = query.get("bulan");
  const bulan = bulanValid(bulanan) ? bulanan : hariIni().slice(0,7);
  const outlet = query.get("outlet") ?? "";
  const karyawan = query.get("karyawan") ?? "";
  const akses = useAkses();
  const ambil = useCallback(() => karyawan ? bacaRekapAbsen(bulan,outlet,karyawan) : Promise.resolve(undefined), [bulan,outlet,karyawan]);
  const hasil = useMuatDaftar(ambil);
  const data = hasil.data;
  const bolehPutus = akses.status === "aktif" && akses.peran === "hrd" && !data?.tertutup;
  const [page, setPage] = useState(1);
  const [tab, setTab] = useState("semua");
  const [jejak, setJejak] = useState<BarisTemuan>();
  const putus = usePutusanHari(hasil.segarkan, () => {});
  const orang = data?.orang[0];
  const semua = orang?.hari.map((h) => menjadiTemuan(orang,h)) ?? [];
  const cek = semua.filter((h) => h.perlu_dicek);
  const dipilih = tab === "semua" ? semua : cek;
  const total = ringkasBulanAbsen(semua,bulan,data?.sampai ?? hariIni());
  const jumlahAksi = bolehPutus && dipilih.some((r) => r.jejak.length && r.perlu_dicek) ? 3 : 2;
  const kembali = rekapPath + "?" + new URLSearchParams({ bulan,...(outlet ? { outlet } : {}) });
  const tempat = outlet ? semua[0] : orang;
  return <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
    <header className="grid gap-1">
      <Link href={kembali} className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground">
        <ArrowLeft className="size-4" aria-hidden />Kembali ke Rekap absen
      </Link>
      <h1 className={judulHalaman}>Rekap absen{orang && " · " + orang.nama}</h1>
      <p className="text-base text-muted-foreground">{tempat ? labelOutlet(tempat.outlet_id,tempat.outlet) + " · " : ""}
        {labelBulan(bulan)}{data ? " · sampai " + labelHari(data.sampai) : ""}</p>
    </header>
    {hasil.galat && <GalatMuat galat={hasil.galat} coba={hasil.muat} />}
    {putus.pesan}
    {(orang || karyawan && hasil.menyegarkan) && <RingkasanRinci total={total} memuat={!orang} />}
    <Tabs value={tab} onValueChange={(t) => { setTab(t); setPage(1); }} className="min-h-0 flex-1">
      <TabelCK judul="Rincian per hari" kolom={["Tanggal","Status","Masuk","Pulang","Total jam","Catatan"]}
        kolomAngka={["Total jam"]} page={page} setPage={setPage} aksi={bolehPutus || semua.some((r) => r.jejak.length > 0)}
        memuat={!!karyawan && !data && hasil.menyegarkan} menyegarkan={!!data && hasil.menyegarkan} toolbar={null}
        tab={{ aktif:tab, navigasi:<div className="border-b">
          <TabsList variant="line" aria-label="Tampilan rincian absen">
            <TabsTrigger value="semua">Semua {data && formatNumber(semua.length)}</TabsTrigger>
            <TabsTrigger value="cek">Perlu dicek {data && formatNumber(cek.length)}</TabsTrigger>
          </TabsList>
        </div> }}
        rows={dipilih.map((r) => {
          const nilai = nilaiHariAbsen(r);
          const sah = r.jejak.find((d) => d.jenis === "hari")?.putusan === "sah";
          const tindakan = [
            ...(bolehPutus && r.perlu_dicek ? putus.aksi(r) : []),
            ...(r.jejak.length ? [{ nama:"Jejak keputusan", ikon:ikonAksi.lihat, jalankan:() => setJejak(r) }] : []),
          ];
          return { id:r.id, sel:[labelHari(r.tanggal),
            <StatusHariAbsen key="status" hari={r} />,
            jamAbsen(r.masuk),jamAbsen(r.pulang),nilai.hadir ? labelMenit(nilai.menit) : "—",
            <TeksSel key="catatan" bukaSaatDiketuk className="max-w-60">
              {[sah ? "Disahkan HRD" : "",labelSebab(r.sebab)].filter(Boolean).join(" · ") || "—"}
            </TeksSel>],
            aksi:<AksiBaris nama={labelHari(r.tanggal)} jumlahMaks={jumlahAksi} tindakan={tindakan}
              disabled={putus.sibuk || hasil.menyegarkan} /> };
        })} />
    </Tabs>
    {putus.dialog}
    {jejak && <DialogJejak row={jejak} tutup={() => setJejak(undefined)} />}
  </section>;
}
