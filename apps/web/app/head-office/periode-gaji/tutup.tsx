import { useState } from "react";
import Link from "next/link";
import { Button } from "@ssn/ui/components/button";
import { formatNamaOrang, formatNumber } from "@ssn/domain";
import { labelTahap, muatPeriode, rupiahGaji, statusPerOrang, type PeriodeGajiTersaji } from "../../_hrd/gaji/data";
import { Status } from "../../central-kitchen/_bersama/status";
import { TabelKartuRingkas } from "../../central-kitchen/_bersama/kartu-ringkas-bertab";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../gaya/b/_ui/dialog";
import { labelBulan } from "../rekap-absen/data";

function ringkasanTransfer(data: PeriodeGajiTersaji, tahap: 1 | 2) {
  const daftar = data.bayar.filter((t) => t.tahap === tahap);
  if (!daftar.length) return "Belum tersedia";
  const dibayar = daftar.filter((t) => t.status === "dibayar").length;
  return formatNumber(dibayar) + " dari " + formatNumber(data.orang.length) + " dibayar";
}

export function TutupPeriode({ data, buka, ubah, segarkan, selesai }: {
  data: PeriodeGajiTersaji; buka: boolean; ubah: (nilai: boolean) => void;
  segarkan: () => void; selesai: () => void;
}) {
  const [sibuk, aturSibuk] = useState(false);
  const [galat, aturGalat] = useState("");
  const [terbaru, aturTerbaru] = useState<PeriodeGajiTersaji>();
  const periode = terbaru ?? data;
  const daftar = periode.orang.map((orang) => ({ orang, ...statusPerOrang(periode, orang.id) }));
  const belum = daftar.filter(({ tf1, tf2 }) => [tf1, tf2].some((t) => t && t.status !== "dibayar"));
  const takTerdata = daftar.filter(({ tf1, tf2 }) => !tf1 || !tf2);
  const kurang = periode.orang.some((o) => !o.riwayatTransfer && o.ringkasanHadir === null);
  const peringatan = Boolean(periode.temuan.perluDicek || belum.length || takTerdata.length);
  function tabelTransfer(judul: string, items: typeof daftar) {
    if (!items.length) return null;
    return <section className="grid min-w-0 gap-2">
      <h3 className="font-semibold">{judul}</h3>
      <TabelKartuRingkas judul={judul} kolom={["Nama", "Status TF 1", "Status TF 2", "TF 1", "TF 2"]}
      kolomAngka={["TF 1", "TF 2"]}
      rows={items.map(({ orang, tf1, tf2 }) => ({ id: orang.id, nama: formatNamaOrang(orang.nama),
        sel: [
          ...[tf1, tf2].map((t, i) => <Status key={i} nilai={labelTahap(t)} rincian={t?.sebab}
            varian={!t ? "Belum diisi" : t.status === "dibayar" ? "Selesai" : "Menunggu"} />),
          rupiahGaji(orang.nominal?.tf1), rupiahGaji(orang.nominal?.tf2),
        ],
      }))} />
    </section>;
  }
  async function tutup() {
    if (!periode.tanda || sibuk) return;
    aturSibuk(true);
    aturGalat("");
    try {
      await muatPeriode(periode.bulan, periode.tanda);
      selesai();
    } catch (e) {
      aturGalat(e instanceof Error ? e.message : "Periode gaji belum bisa ditutup.");
      const baca = await muatPeriode(periode.bulan).catch(() => undefined);
      if (baca) aturTerbaru(baca);
      segarkan();
    } finally { aturSibuk(false); }
  }
  return <Dialog open={buka} onOpenChange={(nilai) => {
    if (sibuk) return;
    if (!nilai) { aturGalat(""); aturTerbaru(undefined); }
    ubah(nilai);
  }}>
    <DialogContent showCloseButton={!sibuk} className="max-h-[90dvh] min-w-0 grid-rows-[auto_minmax(0,1fr)_auto] sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>Tutup periode {labelBulan(periode.bulan.slice(0, 7))}?</DialogTitle>
        <DialogDescription>Angka gaji, absensi, dan pengajuan bulan ini dikunci.</DialogDescription>
      </DialogHeader>
      <div className="grid min-h-0 min-w-0 gap-4 overflow-y-auto">
        <dl className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
          <dt>TF 1</dt><dd>{ringkasanTransfer(periode, 1)}</dd>
          <dt>TF 2</dt><dd>{ringkasanTransfer(periode, 2)}</dd>
          <dt>Seblak Berkah</dt><dd>{periode.seblak?.voucher
            ? formatNumber(periode.seblak.selesai) + " dari " + formatNumber(periode.seblak.voucher) + " voucher selesai"
            : "Belum tersedia"}</dd>
          <dt>Karyawan tanpa absen</dt><dd>{formatNumber(periode.tidakTampil.length)} otomatis Tidak tampil</dd>
          <dt>Retensi foto</dt><dd>3 bulan setelah periode ditutup</dd>
        </dl>
        {peringatan && <div className="grid gap-2 rounded-lg border bg-warning/15 p-3">
          {periode.temuan.perluDicek > 0 && <p>{formatNumber(periode.temuan.perluDicek)} absen belum dihitung.{" "}
            <Link href={"/head-office/rekap-absen/?tab=perlu-dicek&bulan=" + periode.bulan.slice(0, 7)}
              className="font-medium text-primary underline">Buka Perlu dicek</Link>
          </p>}
          {belum.length > 0 && <p>{formatNumber(belum.length)} karyawan belum dibayar. Statusnya masih bisa diperbarui setelah ditutup.</p>}
          {takTerdata.length > 0 && <p>Status transfer belum tersedia lengkap untuk {formatNumber(takTerdata.length)} karyawan.</p>}
        </div>}
        {tabelTransfer("Karyawan belum dibayar", belum)}
        {tabelTransfer("Karyawan dengan status TF belum lengkap", takTerdata)}
        {kurang && <p className="rounded-lg border p-3">Lengkapi data hitung gaji yang belum tersedia di Rekap gaji.</p>}
        {galat && <p role="alert" className="rounded-lg border border-destructive p-3">{galat}</p>}
      </div>
      <DialogFooter className="border-t pt-4 max-sm:grid max-sm:grid-cols-2">
        <Button type="button" variant="outline" disabled={sibuk} onClick={() => ubah(false)}>Batal</Button>
        <Button type="button" disabled={sibuk || kurang || !periode.tanda} onClick={tutup}>
          {sibuk ? "Menutup…" : "Tutup periode"}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}
