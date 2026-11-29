"use client";
import { Pilihan } from "../_bersama/pilihan";
import { namaiPenjagaFokus } from "../_bersama/fokus";
import { useState } from "react";
import { Angka } from "./angka";
import { formatNumber } from "@ssn/domain";
import { Button } from "@ssn/ui/components/button";
import { InputAngka } from "../_bersama/input-angka";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "../../gaya/b/_ui/dialog";
import { hariIni } from "../_bersama/tanggal-ck";
import { Isian } from "../_bersama/induk";

const hari = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];
const urutan = ["pertama", "kedua", "ketiga", "keempat", "kelima", "terakhir"];
type Jadwal = {
  setiap: number;
  periode: string;
  hari: string[];
  urutan: string;
  tanggal: number;
  bulanan: string;
  mulai?: string;
};
const awal: Jadwal = {
  setiap: 1,
  periode: "minggu",
  hari: ["Senin"],
  urutan: "pertama",
  tanggal: 1,
  bulanan: "hari",
};
function ringkas(j: Jadwal) {
  const pada =
    j.periode === "minggu"
      ? j.hari.join(", ")
      : j.periode === "bulan"
        ? j.bulanan === "tanggal"
          ? "tanggal " + j.tanggal
          : j.hari[0] + " " + j.urutan
        : "";
  return "Setiap " + formatNumber(j.setiap) + " " + j.periode + (pada ? " pada " + pada : "") + ".";
}
export function Frekuensi({ tersimpan }: { tersimpan: unknown }) {
  const lama =
    tersimpan &&
    typeof tersimpan === "object" &&
    "periode" in tersimpan &&
    "hari" in tersimpan &&
    Array.isArray(tersimpan.hari) &&
    tersimpan.hari.every((h) => typeof h === "string")
      ? ({ ...awal, ...tersimpan } as Jadwal)
      : null;
  const [nilai, setNilai] = useState(lama),
    [ubah, setUbah] = useState(false),
    [draft, setDraft] = useState<Jadwal>(awal);
  const [diganti, setDiganti] = useState(false);
  function field<K extends keyof Jadwal>(k: K, v: Jadwal[K]) {
    setDraft((prev) => ({ ...prev, [k]: v }));
  }
  const tanggalSah = Number.isInteger(draft.tanggal) && draft.tanggal >= 1 && draft.tanggal <= 31;
  const sah =
    Number.isInteger(draft.setiap) &&
    draft.setiap > 0 &&
    (draft.periode !== "minggu" || draft.hari.length > 0) &&
    (draft.periode !== "bulan" ||
      draft.bulanan !== "tanggal" ||
      tanggalSah);
  return (
    <div className="space-y-2">
      <h3 className="font-medium">Frekuensi opname</h3>
      <input type="hidden" name="jadwal" value={JSON.stringify(diganti ? nilai : (tersimpan ?? null))} />
      <p>{nilai ? ringkas(nilai) : tersimpan && !diganti ? "Jadwal tersimpan" : "Belum dijadwalkan"}</p>
      <Dialog
        open={ubah}
        onOpenChange={(open) => {
          if (open) setDraft(nilai ?? awal);
          setUbah(open);
        }}
      >
        <DialogTrigger render={<Button variant="outline" type="button" />}>Atur frekuensi</DialogTrigger>
        <DialogContent ref={namaiPenjagaFokus}>
          <DialogTitle>Frekuensi opname</DialogTitle>
          <DialogDescription>Atur pengulangan jadwal hitung stok.</DialogDescription>
          <div className="grid grid-cols-2 gap-3">
            <Isian label="Ulangi setiap">
              <Angka
                value={String(draft.setiap || "")}
                ubah={(v) => {
                  if (/^\d*$/.test(v)) field("setiap", Number(v));
                }}
                positif
                desimal={0}
              />
            </Isian>
            <Isian label="Periode">
              <Pilihan
                value={draft.periode}
                ubah={(periode) =>
                  setDraft({ ...draft, periode, hari: draft.hari.length ? draft.hari : [hari[0]] })
                }
                opsi={["hari", "minggu", "bulan"].map((v) => ({ label: v, value: v }))}
              />
            </Isian>
          </div>
          {draft.periode === "minggu" && (
            <fieldset>
              <legend>Hari</legend>
              <div className="flex flex-wrap gap-3">
                {hari.map((h) => (
                  <label key={h}>
                    <input
                      type="checkbox"
                      checked={draft.hari.includes(h)}
                      onChange={(e) =>
                        field(
                          "hari",
                          e.target.checked ? [...draft.hari, h] : draft.hari.filter((v) => v !== h),
                        )
                      }
                    />{" "}
                    {h}
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          {draft.periode === "bulan" && (
            <>
              <Isian label="Ulangi berdasarkan">
                <Pilihan
                  value={draft.bulanan}
                  ubah={(v) => field("bulanan", v)}
                  opsi={[
                    { label: "Hari dalam bulan", value: "hari" },
                    { label: "Tanggal", value: "tanggal" },
                  ]}
                />
              </Isian>
              {draft.bulanan === "tanggal" ? (
                <Isian label="Tanggal">
                  <InputAngka
                    aria-label="Tanggal"
                    value={draft.tanggal ? formatNumber(draft.tanggal) : ""}
                    ubah={(v) => {
                      if (!v.includes(",")) field("tanggal", Number(v.replaceAll(".", "")));
                    }}
                    ketat nonNegatif desimal={0}
                    aria-invalid={!tanggalSah}
                  />
                </Isian>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <Isian label="Hari">
                    <Pilihan
                      value={draft.hari[0] ?? hari[0]}
                      ubah={(v) => field("hari", [v])}
                      opsi={hari.map((v) => ({ value: v, label: v }))}
                    />
                  </Isian>
                  <Isian label="Urutan">
                    <Pilihan
                      value={draft.urutan}
                      ubah={(v) => field("urutan", v)}
                      opsi={urutan.map((v) => ({ value: v, label: v }))}
                    />
                  </Isian>
                </div>
              )}
              <p className="text-sm text-muted-foreground">Bulan tanpa hari atau tanggal pilihan dilewati.</p>
            </>
          )}
          <p className="rounded-md bg-muted p-3">{ringkas(draft)}</p>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setNilai(null);
                setDiganti(true);
                setUbah(false);
              }}
            >
              Hapus jadwal
            </Button>
            <Button type="button" variant="outline" onClick={() => setUbah(false)}>
              Batal
            </Button>
            <Button
              type="button"
              disabled={!sah}
              onClick={() => {
                const sama = nilai && nilai.setiap === draft.setiap && nilai.periode === draft.periode &&
                  (draft.periode === "hari" ||
                    (draft.periode === "minggu" && [...nilai.hari].sort().join() === [...draft.hari].sort().join()) ||
                    (draft.periode === "bulan" && nilai.bulanan === draft.bulanan &&
                      (draft.bulanan === "tanggal" ? nilai.tanggal === draft.tanggal
                        : nilai.hari[0] === draft.hari[0] && nilai.urutan === draft.urutan)));
                setNilai(sama ? nilai : { ...draft, mulai: hariIni() });
                setDiganti(true);
                setUbah(false);
              }}
            >
              Terapkan
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
