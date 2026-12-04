"use client";
import { useEffect, useState, type FormEvent } from "react";
import { Plus, MoreHorizontal } from "lucide-react";
import { daftarUndangan, undang, ubahUndangan, type Undangan, type Peran } from "@ssn/db";
import { labelPeran, normalisasiAlamat } from "@ssn/domain/peran";
import { Badge } from "@ssn/ui/components/badge";
import { Button } from "@ssn/ui/components/button";
import { Card, CardContent } from "@ssn/ui/components/card";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@ssn/ui/components/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@ssn/ui/components/dropdown-menu";
import { Input } from "@ssn/ui/components/input";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@ssn/ui/components/table";
import { useAkses } from "../../masuk/sesi";

type Edit = { aksi: "Undang" } | { aksi: "Ganti peran" | "Cabut" | "Aktifkan"; row: Undangan };
function pesan(error: unknown) {
  if (error && typeof error === "object") {
    if ("code" in error && error.code === "23505") return "Alamat ini sudah ada di daftar undangan.";
    if ("message" in error && error.message === "OWNER_TERAKHIR") return "Satu Owner aktif harus tetap ada.";
    if ("message" in error && error.message === "UNDANGAN_BERUBAH")
      return "Undangan sudah berubah. Tutup dialog dan muat ulang daftar.";
  }
  return "Perubahan gagal. Periksa koneksi dan aksesmu, lalu coba lagi.";
}
function Daftar() {
  const [rows, setRows] = useState<Undangan[]>([]);
  const [loading, setLoading] = useState(true);
  const [versi, setVersi] = useState(0);
  const [error, setError] = useState("");
  const [edit, setEdit] = useState<Edit | null>(null);
  const [alamat, setAlamat] = useState("");
  const [peran, setPeran] = useState<Peran>("hrd");
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");
  useEffect(() => {
    let current = true;
    daftarUndangan()
      .then((data) => {
        if (current) {
          setRows(data);
          setError("");
        }
      })
      .catch(() => {
        if (current) setError("Daftar undangan gagal dimuat.");
      })
      .finally(() => {
        if (current) setLoading(false);
      });
    return () => {
      current = false;
    };
  }, [versi]);

  function buka(next: Edit) {
    setAlamat(next.aksi === "Undang" ? "" : next.row.alamat);
    setPeran(next.aksi === "Undang" ? "hrd" : next.row.peran);
    setFormError("");
    setEdit(next);
  }
  async function simpan(event: FormEvent) {
    event.preventDefault();
    if (!edit || busy) return;
    setBusy(true);
    try {
      if (edit.aksi === "Undang") await undang(normalisasiAlamat(alamat), peran);
      else
        await ubahUndangan(
          edit.row,
          edit.aksi === "Ganti peran" ? { peran } : { aktif: edit.aksi === "Aktifkan" },
        );
      setEdit(null);
      setVersi((v) => v + 1);
    } catch (err) {
      setFormError(pesan(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-bold tracking-tight">Pengguna</h1>
        <Button onClick={() => buka({ aksi: "Undang" })}>
          <Plus />
          Undang
        </Button>
      </div>
      <Card>
        <CardContent>
          {loading ? (
            <p role="status">Memuat undangan…</p>
          ) : error ? (
            <div role="alert">
              {error}{" "}
              <Button variant="outline" onClick={() => setVersi((v) => v + 1)}>
                Muat ulang
              </Button>
            </div>
          ) : (
            <Table aria-label="Daftar undangan">
              <TableHeader>
                <TableRow>
                  {["Akun Google", "Peran", "Status", "Tanggal", "Aksi"].map((h, i) => (
                    <TableHead key={h} className={i > 0 && i < 4 ? "hidden sm:table-cell" : ""}>
                      {h}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => {
                  const tanggal = new Intl.DateTimeFormat("id-ID", {
                    dateStyle: "medium",
                    timeZone: "Asia/Jakarta",
                  }).format(new Date(row.dibuat_pada));
                  const status = (
                    <Badge variant={row.aktif ? "secondary" : "outline"}>
                      {row.aktif ? "Aktif" : "Dicabut"}
                    </Badge>
                  );
                  return (
                    <TableRow key={row.id}>
                      <TableCell className="max-w-0 whitespace-normal break-all">
                        <span>{row.alamat}</span>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground sm:hidden">
                          {(labelPeran[row.peran] ?? "Team Outlet")} {status} {tanggal}
                        </div>
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">{(labelPeran[row.peran] ?? "Team Outlet")}</TableCell>
                      <TableCell className="hidden sm:table-cell">{status}</TableCell>
                      <TableCell className="hidden sm:table-cell">{tanggal}</TableCell>
                      <TableCell className="w-px">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" aria-label={"Kelola " + row.alamat}>
                              <MoreHorizontal />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onSelect={() => buka({ aksi: "Ganti peran", row })}>
                              Ganti peran
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onSelect={() => buka({ aksi: row.aktif ? "Cabut" : "Aktifkan", row })}
                            >
                              {row.aktif ? "Cabut" : "Aktifkan"}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
      <Dialog
        open={!!edit}
        onOpenChange={(open) => {
          if (!open && !busy) setEdit(null);
        }}
      >
        {edit && (
          <DialogContent>
            <DialogTitle>{edit.aksi} pengguna</DialogTitle>
            <DialogDescription className="break-all">
              {edit.aksi === "Undang" ? "Gunakan alamat akun Google pribadi atau kantor." : alamat}
            </DialogDescription>
            <form onSubmit={simpan} className="grid gap-4">
              {edit.aksi === "Undang" && (
                <label className="grid gap-2 text-sm">
                  Alamat akun Google
                  <Input
                    type="email"
                    autoComplete="off"
                    required
                    value={alamat}
                    onChange={(e) => setAlamat(e.target.value)}
                  />
                </label>
              )}
              {(edit.aksi === "Undang" || edit.aksi === "Ganti peran") && (
                <label className="grid gap-2 text-sm">
                  Peran
                  <select
                    className="rounded-md border border-input bg-background p-2"
                    value={peran}
                    onChange={(e) => setPeran(e.target.value as Peran)}
                  >
                    {Object.entries(labelPeran).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {edit.aksi === "Cabut" && <p>Pengguna akan langsung kehilangan akses.</p>}
              {edit.aksi === "Aktifkan" && (
                <p>Pengguna dapat masuk kembali sebagai {(labelPeran[edit.row.peran] ?? "Team Outlet")}.</p>
              )}
              {formError && <p role="alert">{formError}</p>}
              <DialogFooter>
                <Button type="button" variant="outline" disabled={busy} onClick={() => setEdit(null)}>
                  Batal
                </Button>
                <Button type="submit" disabled={busy}>
                  {edit.aksi === "Ganti peran" ? "Simpan" : edit.aksi}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
export default function Pengguna() {
  const akses = useAkses();
  return akses.status === "aktif" && akses.peran === "owner" ? (
    <Daftar />
  ) : (
    <>
      <h1 className="text-xl font-semibold">Akses terbatas</h1>
      <p>Hanya Owner yang dapat membuka daftar pengguna.</p>
    </>
  );
}
