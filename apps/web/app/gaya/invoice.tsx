// Formulir CK memakai pola profile-form (shadcn-admin), product-form (Kiranism), dan field-demo (shadcn/ui).
"use client";

import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { Plus, Trash2 } from "lucide-react";
import { formatNumber, formatRupiah, invoiceSubtotal, parseNonNegativeNumber } from "@ssn/domain";
import { Button as TaskButton } from "@ssn/ui/components/button";
import { Input as TaskInput } from "@ssn/ui/components/input";
import * as TaskField from "@ssn/ui/components/field";
import * as TaskSelect from "@ssn/ui/components/select";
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
import { Button as ProductButton } from "./b/_ui/button";
import { Input as ProductInput } from "./b/_ui/input";
import * as ProductField from "./b/_ui/field";
import * as ProductSelect from "./b/_ui/select";
import { initialInvoice, suppliers, stock } from "./demo-data";
import type { Option } from "./navigation";

type ChoiceProps = {
  option: Option;
  id: string;
  value: string;
  onChange: (value: string) => void;
  values: { name: string; value: string }[];
  disabled: boolean;
  placeholder: string;
};

function Choice({ option, id, value, onChange, values, disabled, placeholder }: ChoiceProps) {
  if (option === "b")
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
  return (
    <TaskSelect.Select value={value} onValueChange={onChange} disabled={disabled}>
      <TaskSelect.SelectTrigger id={id} className="w-full">
        <TaskSelect.SelectValue placeholder={placeholder} />
      </TaskSelect.SelectTrigger>
      <TaskSelect.SelectContent>
        {values.map((v) => (
          <TaskSelect.SelectItem key={v.value} value={v.value}>
            {v.name}
          </TaskSelect.SelectItem>
        ))}
      </TaskSelect.SelectContent>
    </TaskSelect.Select>
  );
}

export function InvoiceForm({ option }: { option: Option }) {
  const [supplier, setSupplier] = useState(initialInvoice.supplier);
  const [date, setDate] = useState(initialInvoice.date);
  const [number, setNumber] = useState(initialInvoice.number);
  const [rows, setRows] = useState(initialInvoice.rows);
  const [state, setState] = useState<"editing" | "draft" | "final">("editing");
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);
  const nextId = useRef(3);
  const finalButton = useRef<HTMLButtonElement>(null);
  const final = state === "final";
  const total = rows.reduce((sum, row) => sum + invoiceSubtotal(row.quantity, row.price), 0);
  const { Field, FieldLabel, FieldGroup, FieldSet, FieldLegend, FieldSeparator } =
    option === "b" ? ProductField : TaskField;
  const Input = option === "b" ? ProductInput : TaskInput;
  const Button = option === "b" ? ProductButton : TaskButton;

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
    <form onSubmit={requestFinal} className={option === "c" ? "w-full max-w-md" : "space-y-8"} noValidate>
      <FieldGroup>
        <FieldSet disabled={final}>
          <FieldLegend>Informasi faktur</FieldLegend>
          <FieldGroup className={option === "b" ? "grid grid-cols-1 gap-6 md:grid-cols-2" : undefined}>
            {field(
              "Supplier",
              "supplier",
              <Choice
                id="supplier"
                option={option}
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
        <FieldSeparator />
        <FieldSet disabled={final}>
          <FieldLegend>Barang diterima</FieldLegend>
          <FieldGroup>
            {rows.map((row, index) => {
              const item = stock.find((v) => v.id === row.material);
              return (
                <FieldSet key={row.id} data-testid="baris-barang" className="min-w-0">
                  <FieldLegend variant="label">Barang {index + 1}</FieldLegend>
                  {field(
                    "Bahan",
                    "material-" + row.id,
                    <Choice
                      option={option}
                      id={"material-" + row.id}
                      value={row.material}
                      onChange={(v) => update(row.id, "material", v)}
                      values={stock.map((v) => ({ name: v.name, value: v.id }))}
                      disabled={final}
                      placeholder="Pilih bahan"
                    />,
                  )}
                  <div className="grid min-w-0 grid-cols-2 gap-4">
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
                      <output id={"subtotal-" + row.id}>
                        {formatRupiah(invoiceSubtotal(row.quantity, row.price))}
                      </output>,
                    )}
                  </div>
                  <div>
                    <Button
                      variant="ghost"
                      size="sm"
                      type="button"
                      disabled={rows.length === 1 || final}
                      aria-label={"Hapus baris " + (index + 1)}
                      onClick={() => {
                        setRows((prev) => prev.filter((v) => v.id !== row.id));
                        edited();
                      }}
                    >
                      <Trash2 />
                      Hapus
                    </Button>
                  </div>
                </FieldSet>
              );
            })}
          </FieldGroup>
          <div>
            <Button
              type="button"
              variant="outline"
              disabled={final}
              onClick={() => {
                const id = nextId.current++;
                setRows((prev) => [...prev, { id, material: "", quantity: "", price: "" }]);
                edited();
                requestAnimationFrame(() => document.getElementById("material-" + id)?.focus());
              }}
            >
              <Plus />
              Tambah barang
            </Button>
          </div>
        </FieldSet>
        <FieldSeparator />
        <p className="flex items-center justify-between font-medium">
          Total faktur <output data-testid="total">{formatRupiah(total)}</output>
        </p>
        {error && (
          <p role="alert" className="text-sm font-medium">
            {error}
          </p>
        )}
        <p role="status" className="empty:hidden text-sm">
          {state === "draft"
            ? "Draf disimpan di pratinjau."
            : final
              ? "Faktur final disimpan di pratinjau."
              : ""}
        </p>
        <div className="flex flex-wrap justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={final}
            onClick={() => {
              if (!number.trim()) setNumber(initialInvoice.number);
              setError("");
              setState("draft");
            }}
          >
            Simpan draf
          </Button>
          <Button ref={finalButton} type="submit" disabled={final}>
            Simpan final
          </Button>
        </div>
      </FieldGroup>
      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            finalButton.current?.focus();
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
