"use client";
import { useState } from "react";
import { Button } from "@ssn/ui/components/button";
import { Input } from "@ssn/ui/components/input";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@ssn/ui/components/dialog";
import { Isian, pilihan } from "../_bersama/induk";

const hari = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];
const urutan = ["pertama", "kedua", "ketiga", "keempat", "kelima", "terakhir"];
type Jadwal = {
  setiap: number;
  periode: string;
  hari: string[];
  urutan: string;
  tanggal: number;
  bulanan: string;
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
  return "Setiap " + j.setiap + " " + j.periode + (pada ? " pada " + pada : "") + ".";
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
  const sah =
    Number.isInteger(draft.setiap) &&
    draft.setiap > 0 &&
    (draft.periode !== "minggu" || draft.hari.length > 0) &&
    (draft.periode !== "bulan" ||
      draft.bulanan !== "tanggal" ||
      (Number.isInteger(draft.tanggal) && draft.tanggal >= 1 && draft.tanggal <= 31));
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
        <DialogTrigger asChild>
          <Button variant="outline" type="button">
            Atur frekuensi
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogTitle>Frekuensi opname</DialogTitle>
          <DialogDescription>Atur pengulangan jadwal hitung stok.</DialogDescription>
          <div className="grid grid-cols-2 gap-3">
            <Isian label="Ulangi setiap">
              <Input
                type="number"
                min={1}
                value={draft.setiap || ""}
                onChange={(e) => field("setiap", Number(e.target.value))}
              />
            </Isian>
            <Isian label="Periode">
              <select
                className={pilihan}
                value={draft.periode}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    periode: e.target.value,
                    hari: draft.hari.length ? draft.hari : [hari[0]],
                  })
                }
              >
                {["hari", "minggu", "bulan"].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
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
                <select
                  className={pilihan}
                  value={draft.bulanan}
                  onChange={(e) => field("bulanan", e.target.value)}
                >
                  <option value="hari">Hari dalam bulan</option>
                  <option value="tanggal">Tanggal</option>
                </select>
              </Isian>
              {draft.bulanan === "tanggal" ? (
                <Isian label="Tanggal">
                  <Input
                    type="number"
                    min={1}
                    max={31}
                    value={draft.tanggal || ""}
                    onChange={(e) => field("tanggal", Number(e.target.value))}
                  />
                </Isian>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <Isian label="Hari">
                    <select
                      className={pilihan}
                      value={draft.hari[0] ?? hari[0]}
                      onChange={(e) => field("hari", [e.target.value])}
                    >
                      {hari.map((h) => (
                        <option key={h}>{h}</option>
                      ))}
                    </select>
                  </Isian>
                  <Isian label="Urutan">
                    <select
                      className={pilihan}
                      value={draft.urutan}
                      onChange={(e) => field("urutan", e.target.value)}
                    >
                      {urutan.map((u) => (
                        <option key={u}>{u}</option>
                      ))}
                    </select>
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
                setNilai(draft);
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
