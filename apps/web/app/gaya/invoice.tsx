"use client";

import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { Plus, Trash2 } from "lucide-react";
import { formatNumber, formatRupiah, invoiceSubtotal, parseNonNegativeNumber } from "@ssn/domain";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@ssn/ui/components/alert-dialog";
import { Card } from "./b/_ui/card";
import { Button } from "./b/_ui/button";
import { Input } from "./b/_ui/input";
import { Field, FieldLabel, FieldGroup, FieldSet } from "./b/_ui/field";
import * as ProductSelect from "./b/_ui/select";
import { initialInvoice, suppliers, stock } from "./demo-data";

type ChoiceProps = {
  id: string;
  value: string;
  onChange: (value: string) => void;
  values: { name: string; value: string }[];
  disabled: boolean;
  placeholder: string;
};

function Choice({ id, value, onChange, values, disabled, placeholder }: ChoiceProps) {
  return (
    <ProductSelect.Select
      items={values.map((item) => ({ label: item.name, value: item.value }))}
      value={value || null}
      onValueChange={(v) => onChange(v ?? "")}
      disabled={disabled}
    >
      <ProductSelect.SelectTrigger id={id} className="w-full">
        <ProductSelect.SelectValue placeholder={placeholder} />
      </ProductSelect.SelectTrigger>
      <ProductSelect.SelectContent>
        {values.map((v) => (
          <ProductSelect.SelectItem key={v.value} value={v.value}>
            {v.name}
          </ProductSelect.SelectItem>
        ))}
      </ProductSelect.SelectContent>
    </ProductSelect.Select>
  );
}

export function InvoiceForm() {
  const [supplier, setSupplier] = useState(initialInvoice.supplier);
  const [date, setDate] = useState(initialInvoice.date);
  const [number, setNumber] = useState(initialInvoice.number);
  const [rows, setRows] = useState(initialInvoice.rows);
  const [state, setState] = useState<"editing" | "draft" | "final">("editing");
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);
  const nextId = useRef(3);
  const finalButton = useRef<HTMLButtonElement>(null);
  const summary = useRef<HTMLElement>(null);
  const final = state === "final";
  const total = rows.reduce((sum, row) => sum + invoiceSubtotal(row.quantity, row.price), 0);

  function edited() {
    setState("editing");
    setError("");
  }
  function update(id: number, key: "quantity" | "price" | "material", value: string) {
    setRows((prev) => prev.map((row) => (row.id === id ? { ...row, [key]: value } : row)));
    edited();
  }
  function field(label: string, id: string, control: ReactNode) {
    return (
      <Field className="min-w-0">
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        {control}
      </Field>
    );
  }
  function requestFinal(e: FormEvent) {
    e.preventDefault();
    if (final) return;
    if (!supplier || !date) {
      setError("Pilih supplier dan isi tanggal faktur.");
      return;
    }
    for (const [index, row] of rows.entries()) {
      if (
        !row.material ||
        !(parseNonNegativeNumber(row.quantity) ?? 0) ||
        parseNonNegativeNumber(row.price) === undefined
      ) {
        setError(
          "Periksa baris " +
            (index + 1) +
            ". Pilih bahan, isi jumlah lebih dari nol, dan masukkan harga dengan format Indonesia.",
        );
        return;
      }
    }
    setError("");
    setConfirming(true);
  }
  return (
    <form onSubmit={requestFinal} className="flex flex-1 flex-col gap-4" noValidate>
      <Card className="bg-sidebar p-4 md:p-6">
        <h2 id="invoice-info" className="text-base font-semibold">
          Informasi faktur
        </h2>
        <FieldSet disabled={final} aria-labelledby="invoice-info">
          <FieldGroup className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {field(
              "Supplier",
              "supplier",
              <Choice
                id="supplier"
                value={supplier}
                onChange={(v) => {
                  setSupplier(v);
                  edited();
                }}
                values={suppliers.map((name) => ({ name, value: name }))}
                disabled={final}
                placeholder="Pilih supplier"
              />,
            )}
            {field(
              "Tanggal faktur",
              "date",
              <Input
                id="date"
                type="date"
                className="max-w-full"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  edited();
                }}
              />,
            )}
            {field(
              "Nomor faktur",
              "invoice-number",
              <Input
                id="invoice-number"
                value={number}
                placeholder="Otomatis saat disimpan"
                onChange={(e) => {
                  setNumber(e.target.value);
                  edited();
                }}
              />,
            )}
          </FieldGroup>
        </FieldSet>
      </Card>
      <Card className="bg-sidebar p-4 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold">Barang diterima</h2>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={final}
            onClick={() => {
              const id = nextId.current++;
              setRows((prev) => [...prev, { id, material: "", quantity: "", price: "" }]);
              edited();
              requestAnimationFrame(() => document.getElementById("material-" + id)?.focus());
            }}
          >
            <Plus className="size-4" />
            Tambah barang
          </Button>
        </div>
        {rows.map((row, index) => {
          const item = stock.find((v) => v.id === row.material);
          return (
            <FieldSet
              key={row.id}
              data-testid="baris-barang"
              disabled={final}
              aria-labelledby={"barang-" + row.id}
              className="min-w-0 rounded-lg border bg-background p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 id={"barang-" + row.id} className="font-semibold leading-6">
                  Barang {index + 1}
                </h3>
                <Button
                  variant="destructive"
                  className="invoice-remove"
                  size="sm"
                  type="button"
                  disabled={rows.length === 1 || final}
                  aria-label={"Hapus baris " + (index + 1)}
                  onClick={() => {
                    setRows((prev) => prev.filter((v) => v.id !== row.id));
                    edited();
                  }}
                >
                  <Trash2 className="size-4" />
                  Hapus
                </Button>
              </div>
              <div className="grid min-w-0 grid-cols-2 gap-4 lg:grid-cols-[2fr_repeat(4,minmax(0,1fr))] [&>:first-child]:col-span-2 lg:[&>:first-child]:col-span-1">
                {field(
                  "Bahan",
                  "material-" + row.id,
                  <Choice
                    id={"material-" + row.id}
                    value={row.material}
                    onChange={(v) => update(row.id, "material", v)}
                    values={stock.map((v) => ({ name: v.name, value: v.id }))}
                    disabled={final}
                    placeholder="Pilih bahan"
                  />,
                )}
                {field(
                  "Jumlah",
                  "qty-" + row.id,
                  <Input
                    id={"qty-" + row.id}
                    inputMode="decimal"
                    value={row.quantity}
                    onChange={(e) => update(row.id, "quantity", e.target.value)}
                  />,
                )}
                {field(
                  "Satuan",
                  "unit-" + row.id,
                  <Input id={"unit-" + row.id} value={item?.unit ?? ""} readOnly tabIndex={-1} />,
                )}
                {field(
                  "Harga",
                  "price-" + row.id,
                  <Input
                    id={"price-" + row.id}
                    inputMode="decimal"
                    value={row.price}
                    onChange={(e) => update(row.id, "price", e.target.value)}
                  />,
                )}
                {field(
                  "Subtotal",
                  "subtotal-" + row.id,
                  <output id={"subtotal-" + row.id} className="flex h-8 items-center justify-end tabular-nums">
                    {formatRupiah(invoiceSubtotal(row.quantity, row.price))}
                  </output>,
                )}
              </div>
            </FieldSet>
          );
        })}
      </Card>
      <section
        ref={summary}
        tabIndex={final ? 0 : undefined}
        aria-label="Ringkasan"
        className="sticky bottom-0 z-10 -mx-4 mt-auto grid gap-2 border-t bg-card px-4 pt-3 pb-[calc(--spacing(3)+env(safe-area-inset-bottom))] md:mx-0 md:grid-cols-[1fr_auto] md:items-center md:px-6"
      >
        <p className="flex flex-wrap items-baseline justify-between gap-x-2 md:justify-start">
          <span className="text-sm">Total faktur</span>
          <output data-testid="total" className="font-bold tabular-nums">{formatRupiah(total)}</output>
        </p>
        <div className="grid grid-cols-2 gap-2 md:flex md:justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={final}
            onClick={() => {
              if (!number.trim()) setNumber(initialInvoice.number);
              setError("");
              setState("draft");
            }}
          >
            Simpan draf
          </Button>
          <Button ref={finalButton} type="submit" size="sm" disabled={final}>
            Simpan final
          </Button>
        </div>
        {error && (
          <p role="alert" className="text-sm font-medium md:col-span-2">
            {error}
          </p>
        )}
        <p role="status" className="empty:hidden text-sm md:col-span-2">
          {state === "draft"
            ? "Draf disimpan di pratinjau."
            : final
              ? "Faktur final disimpan di pratinjau."
              : ""}
        </p>
      </section>
      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            if (finalButton.current?.disabled) summary.current?.focus();
            else finalButton.current?.focus();
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>Simpan faktur final?</AlertDialogTitle>
            <AlertDialogDescription>
              {supplier} · {formatNumber(rows.length)} baris barang · {formatRupiah(total)}. Faktur final
              terkunci di pratinjau ini.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (!number.trim()) setNumber(initialInvoice.number);
                setState("final");
              }}
            >
              Ya, simpan final
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </form>
  );
}
