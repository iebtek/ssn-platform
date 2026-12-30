"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Store } from "lucide-react";
import { labelOutlet } from "@ssn/domain";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../gaya/b/_ui/select";
import { useAkses } from "../../masuk/sesi";
import {
  bacaOutletAktif,
  pantauOutletAktif,
  rpcOutlet,
  simpanOutletAktif,
  bacaKunciOutletNavbar,
  pantauKunciOutletNavbar,
  type HasilPilihanOutlet,
} from "./data-outlet";

const peranPilihanOutlet = new Set(["purchasing", "manager", "finance", "owner", "crew"]);
const nilaiAwalServer = () => "semua";

export function useOutletAktif() {
  return useSyncExternalStore(pantauOutletAktif, bacaOutletAktif, nilaiAwalServer);
}

function useOutletNavbarTerkunci() {
  return useSyncExternalStore(pantauKunciOutletNavbar, bacaKunciOutletNavbar, () => false);
}

export function PilihanOutletNavbar({ tampil }: { tampil: boolean }) {
  const akses = useAkses();
  const tersimpan = useOutletAktif();
  const terkunci = useOutletNavbarTerkunci();
  const peran = akses.status === "aktif" ? String(akses.peran) : "";
  const bolehMuat = tampil && akses.status === "aktif" && peranPilihanOutlet.has(peran);
  const [hasil, setHasil] = useState<{ kunci: string; data: HasilPilihanOutlet | null } | null>(null);
  const kunci = bolehMuat ? `${peran}:${akses.status === "aktif" ? akses.nama : ""}` : "";

  useEffect(() => {
    if (!bolehMuat) return;
    let aktif = true;
    rpcOutlet("outlet_pilihan")
      .then((data) => {
        if (aktif) setHasil({ kunci, data });
      })
      .catch(() => {
        if (aktif) setHasil({ kunci, data: null });
      });
    return () => {
      aktif = false;
    };
  }, [bolehMuat, kunci]);

  if (!bolehMuat || !hasil || hasil.kunci !== kunci || !hasil.data) return null;
  const data = hasil.data;
  if (data.pilihan.length === 0) return null;

  if (data.mode === "terkunci") {
    const milik = data.pilihan.find((item) => item.id === data.outlet_id) ?? data.pilihan[0]!;
    const label = labelOutlet(milik.id, milik.nama);
    return (
      <Select items={[{ value: milik.id, label }]} value={milik.id} disabled>
        <SelectTrigger
          aria-label={`Outlet ${label}, tidak bisa diganti`}
          className="h-8 min-w-0 flex-1 gap-1.5 bg-card px-2 sm:w-[190px] sm:flex-none"
        >
          <Store aria-hidden="true" className="size-4 shrink-0" />
          <SelectValue className="block! min-w-0 overflow-hidden! text-ellipsis! whitespace-nowrap!" />
        </SelectTrigger>
        <SelectContent alignItemWithTrigger={false}>
          <SelectItem value={milik.id}>{label}</SelectItem>
        </SelectContent>
      </Select>
    );
  }

  const opsi = [
    { value: "semua", label: "Semua Outlet" },
    ...data.pilihan.map((item) => ({ value: item.id, label: labelOutlet(item.id, item.nama) })),
  ];
  const nilai = opsi.some((item) => item.value === tersimpan) ? tersimpan : "semua";

  return (
    <Select
      items={opsi}
      value={nilai}
      onValueChange={(baru) => {
        if (baru) simpanOutletAktif(baru);
      }}
    >
      <SelectTrigger
        aria-label="Pilih outlet"
        disabled={terkunci}
        className="h-8 min-w-0 flex-1 gap-1.5 bg-card px-2 sm:w-[190px] sm:flex-none"
      >
        <Store aria-hidden="true" className="size-4 shrink-0" />
        <SelectValue className="block! min-w-0 overflow-hidden! text-ellipsis! whitespace-nowrap!" />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false}>
        {opsi.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
