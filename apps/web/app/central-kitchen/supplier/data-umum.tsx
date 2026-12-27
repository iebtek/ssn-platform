import type { ReactNode } from "react";
import { Input } from "../../gaya/b/_ui/input";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { latarIsian } from "../_bersama/kartu-catatan";
import { identitas, Isian, StatusInduk, type Status } from "../_bersama/induk";

export type DataUmumSupplier = {
  nama: string;
  telepon: string | null;
  kota: string | null;
  alamat: string | null;
  keterangan: string | null;
  status: Status;
};

export function IsianUmumSupplier({ awal, galatTelepon, saatIsiTelepon, ubahStatus, children }: {
  awal: DataUmumSupplier | null;
  galatTelepon: string;
  saatIsiTelepon: () => void;
  ubahStatus: (aktif: boolean) => void;
  children: ReactNode;
}) {
  return <>
    <div className={identitas}>
      <Isian label="Nama supplier">
        <Input name="nama" defaultValue={awal?.nama} required />
      </Isian>
      <div>
        <Isian label="Telepon">
          <Input name="telepon" type="tel" aria-required="true" defaultValue={awal?.telepon ?? ""}
            aria-invalid={!!galatTelepon} aria-describedby={galatTelepon ? "galat-telepon" : undefined}
            onChange={saatIsiTelepon} />
        </Isian>
        {galatTelepon && <p id="galat-telepon" role="alert" className="mt-1.5 text-sm text-[color-mix(in_srgb,var(--destructive)_65%,var(--foreground))]">{galatTelepon}</p>}
      </div>
      <Isian label="Kota *">
        <Input name="kota" defaultValue={awal?.kota ?? ""} />
      </Isian>
      <StatusInduk nilai={awal?.status} onUbah={ubahStatus} />
      {children}
    </div>
    <Isian label="Alamat *">
      <Textarea rows={2} className={latarIsian} name="alamat" placeholder="Contoh: Jalan utama nomor 10…" defaultValue={awal?.alamat ?? ""} />
    </Isian>
    <p className="text-sm text-muted-foreground">* opsional</p>
  </>;
}
