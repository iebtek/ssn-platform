"use client";

import { Clock } from "lucide-react";
import { ringkasJatuhTempo } from "../../../../packages/domain/src/termin-supplier";
import { formatRupiah } from "../central-kitchen/_bersama/isian";
import { hariIni } from "../central-kitchen/_bersama/tanggal-ck";
import { KartuRingkasHariIni } from "../central-kitchen/_bersama/kartu-ringkas-hari-ini";

export function KartuJatuhTempo({ faktur }: {
  faktur?: readonly { jatuhTempo?: string | null; total: number }[];
}) {
  const { jumlah, total } = ringkasJatuhTempo(faktur ?? [], hariIni());
  return <KartuRingkasHariIni kunci="jatuh-tempo" judul="Jatuh tempo" keterangan="sampai besok"
    ikon={<Clock />} diam memuat={!faktur} nilai={total} formatNilai={formatRupiah} satuan={jumlah.reduce((a, b) => a + b, 0) + " Faktur"}
    segmen={[
      { label: "lewat jatuh tempo", jumlah: jumlah[0], warna: "destructive" },
      { label: "hari ini", jumlah: jumlah[1], warna: "warning" },
      { label: "besok", jumlah: jumlah[2], warna: "muted" },
    ]} />;
}
