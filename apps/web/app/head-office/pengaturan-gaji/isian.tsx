import { formatRupiah } from "@ssn/domain";
import { InputAngka } from "../../central-kitchen/_bersama/input-angka";
import { latarIsian } from "../../central-kitchen/_bersama/kartu-catatan";

export function NominalGaji({ label, nilai, umum, satuan, bacaSaja, sibuk, ubah }: {
  label: string; nilai: string; umum?: number; satuan?: string;
  bacaSaja: boolean; sibuk: boolean; ubah: (nilai: string) => void;
}) {
  const asal = umum === undefined ? "—" : formatRupiah(umum) + " umum";
  if (bacaSaja) return <span className="tabular-nums">{nilai ? "Rp" + nilai : asal}{nilai && satuan}</span>;
  return <div className="inline-flex items-center gap-1">
    <InputAngka aria-label={label} className={latarIsian + " w-32 px-2 text-right tabular-nums"}
      uang desimal={3} disabled={sibuk} value={nilai ? "Rp" + nilai : ""}
      ubah={ubah} placeholder={asal} />
    {satuan && <span className="text-sm text-muted-foreground">{satuan}</span>}
  </div>;
}
