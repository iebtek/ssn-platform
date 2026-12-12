import { useState } from "react";
import Link from "next/link";
import { Button } from "@ssn/ui/components/button";
import { formatNumber } from "@ssn/domain";
import { muatPeriode, rupiahGaji, statusPerOrang, type PeriodeGajiTersaji } from "../../_hrd/gaji/data";
import { StatusRekapGaji } from "../../_hrd/gaji/bagian";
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
  const { belum, takTerdata } = periode.orang.reduce<{ belum: typeof periode.orang; takTerdata: number }>((r, o) => {
    const { tf1, tf2 } = statusPerOrang(periode, o.id);
    if ([tf1, tf2].some((t) => t && t.status !== "dibayar")) r.belum.push(o);
    if (!tf1 || !tf2) r.takTerdata++;
    return r;
  }, { belum: [], takTerdata: 0 });
  const kurang = periode.orang.some((o) => o.nominal === null);
  const peringatan = !!(periode.temuan.perluDicek || belum.length || takTerdata);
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
    <DialogContent showCloseButton={false} className="max-h-[90dvh] min-w-0 overflow-y-auto sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>Tutup periode {labelBulan(periode.bulan.slice(0, 7))}?</DialogTitle>
        <DialogDescription>Angka gaji, absensi, dan pengajuan bulan ini dikunci.</DialogDescription>
      </DialogHeader>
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
        {takTerdata > 0 && <p>Status transfer belum tersedia lengkap untuk {formatNumber(takTerdata)} karyawan.</p>}
      </div>}
      {!!belum.length && <TabelKartuRingkas judul="Karyawan belum dibayar" kolom={["Nama", "Status", "TF 1", "TF 2"]}
        kolomAngka={["TF 1", "TF 2"]} kolomStatusHP="Status"
        rows={belum.map((o) => ({ id: o.id, nama: o.nama,
          sel: [<StatusRekapGaji key="status" data={periode} id={o.id} />, rupiahGaji(o.nominal?.tf1), rupiahGaji(o.nominal?.tf2)] }))} />}
      {kurang && <p className="rounded-lg border p-3">Lengkapi data hitung gaji yang belum tersedia di Rekap gaji.</p>}
      {galat && <p role="alert" className="rounded-lg border border-destructive p-3">{galat}</p>}
      <DialogFooter className="border-t pt-4 max-sm:grid max-sm:grid-cols-2">
        <Button type="button" variant="outline" disabled={sibuk} onClick={() => ubah(false)}>Batal</Button>
        <Button type="button" disabled={sibuk || kurang || !periode.tanda} onClick={tutup}>
          {sibuk ? "Menutup…" : "Tutup periode"}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}
