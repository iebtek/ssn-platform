import { useRef, useState, type FormEvent } from "react";
import { CheckCircle2, Plus, Trash2 } from "lucide-react";
import { formatNumber, formatRupiah, invoiceSubtotal, parseNonNegativeNumber } from "@ssn/domain";
import { Button } from "@ssn/ui/components/button";
import { Card } from "@ssn/ui/components/card";
import { ConfirmDialog } from "@ssn/ui/components/confirm-dialog";
import { Input } from "@ssn/ui/components/input";
import { demoDate, stock, suppliers } from "./demo-data";

type LineItem = { id: number; material: string; quantity: string; price: string };
type SaveState = "draft" | "final" | null;

const firstRows: LineItem[] = [
  { id: 1, material: "BB-004", quantity: "12,5", price: "61.000" },
  { id: 2, material: "BB-013", quantity: "25", price: "13.500" },
];

export function InvoiceForm({ theme }: { theme: string }) {
  const [supplier, setSupplier] = useState(suppliers[0]);
  const [date, setDate] = useState(demoDate);
  const [invoiceNumber, setInvoiceNumber] = useState("INV-CONTOH-026");
  const [rows, setRows] = useState(firstRows);
  const [saveState, setSaveState] = useState<SaveState>(null);
  const [confirmation, setConfirmation] = useState(false);
  const nextRow = useRef(3);
  const nextInvoice = useRef(1);
  const form = useRef<HTMLFormElement>(null);
  const finalButton = useRef<HTMLButtonElement>(null);
  const newButton = useRef<HTMLButtonElement>(null);
  const isFinal = saveState === "final";
  const total = rows.reduce((sum, item) => sum + invoiceSubtotal(item.quantity, item.price), 0);

  function updateRow(id: number, field: "material" | "quantity" | "price", value: string) {
    setRows((current) => current.map((item) => item.id === id ? { ...item, [field]: value } : item));
    setSaveState(null);
  }

  function addRow() {
    const row = { id: nextRow.current++, material: "", quantity: "", price: "" };
    setRows((current) => [...current, row]);
    setSaveState(null);
    requestAnimationFrame(() => document.getElementById(`material-${row.id}`)?.focus());
  }

  function removeRow(id: number) {
    const index = rows.findIndex((item) => item.id === id);
    const next = rows[index + 1] ?? rows[index - 1];
    setRows((current) => current.filter((item) => item.id !== id));
    setSaveState(null);
    if (next) requestAnimationFrame(() => document.getElementById(`material-${next.id}`)?.focus());
  }

  function validateFinal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isFinal) return;

    const formData = event.currentTarget;
    rows.forEach((item) => {
      const quantity = formData.elements.namedItem(`quantity-${item.id}`) as HTMLInputElement;
      const price = formData.elements.namedItem(`price-${item.id}`) as HTMLInputElement;
      const parsedQuantity = parseNonNegativeNumber(item.quantity);
      quantity.setCustomValidity(parsedQuantity && parsedQuantity > 0 ? "" : "Isi jumlah lebih dari 0. Gunakan koma untuk pecahan.");
      price.setCustomValidity(parseNonNegativeNumber(item.price) === undefined ? "Isi harga dengan angka, misalnya 15.000." : "");
    });
    if (formData.reportValidity()) setConfirmation(true);
  }

  function resetForm() {
    setSupplier("");
    setDate(demoDate);
    setInvoiceNumber("");
    setRows([{ id: nextRow.current++, material: "", quantity: "", price: "" }]);
    setSaveState(null);
    requestAnimationFrame(() => form.current?.querySelector("select")?.focus());
  }

  return (
    <section className="screen">
      <div className="screen-header">
        <div><h1>Faktur Pembelian</h1><p>Catat bahan yang diterima dari supplier.</p></div>
        <span className="invoice-status" data-state={saveState ?? "editing"}>
          {isFinal ? "Final" : saveState === "draft" ? "Draf" : "Sedang Diisi"}
        </span>
      </div>

      <form ref={form} onSubmit={validateFinal} noValidate>
        <fieldset disabled={isFinal} className="invoice-fields">
          <Card className="invoice-panel">
            <div className="panel-heading"><h2>Informasi Faktur</h2></div>
            <div className="invoice-header-fields">
              <label className="field">
                <span>Supplier</span>
                <select className="select-control" value={supplier} required onChange={(event) => { setSupplier(event.target.value); setSaveState(null); }}>
                  <option value="">Pilih Supplier</option>
                  {suppliers.map((name) => <option key={name}>{name}</option>)}
                </select>
              </label>
              <label className="field">
                <span>Tanggal Faktur</span>
                <Input type="date" value={date} required onChange={(event) => { setDate(event.target.value); setSaveState(null); }} />
              </label>
              <label className="field">
                <span>Nomor Faktur <small>(opsional)</small></span>
                <Input value={invoiceNumber} placeholder="Nomor dari supplier" maxLength={48} onChange={(event) => { setInvoiceNumber(event.target.value); setSaveState(null); }} />
              </label>
            </div>
          </Card>

          <Card className="invoice-panel">
            <div className="panel-heading">
              <div><h2>Barang Diterima</h2><p>{rows.length} baris barang</p></div>
              <Button type="button" variant="outline" onClick={addRow}><Plus aria-hidden="true" />Tambah Baris</Button>
            </div>

            <div className="invoice-row invoice-columns" aria-hidden="true">
              <span>Bahan</span><span>Jumlah</span><span>Satuan</span><span>Harga</span><span>Subtotal</span><span />
            </div>

            {rows.map((item, index) => {
              const line = index + 1;
              const material = stock.find((entry) => entry.id === item.material);
              return (
                <div className="invoice-row invoice-item" role="group" aria-label={`Barang ${line}`} key={item.id}>
                  <label className="field item-material">
                    <span aria-hidden="true">Bahan</span>
                    <select
                      className="select-control"
                      id={`material-${item.id}`}
                      aria-label={`Bahan baris ${line}`}
                      required
                      value={item.material}
                      onChange={(event) => updateRow(item.id, "material", event.target.value)}
                    >
                      <option value="">Pilih Bahan</option>
                      {stock.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
                    </select>
                  </label>
                  <label className="field item-quantity">
                    <span aria-hidden="true">Jumlah</span>
                    <Input
                      aria-label={`Jumlah baris ${line}`}
                      name={`quantity-${item.id}`}
                      inputMode="decimal"
                      value={item.quantity}
                      maxLength={14}
                      onChange={(event) => { event.target.setCustomValidity(""); updateRow(item.id, "quantity", event.target.value); }}
                      onBlur={(event) => {
                        const value = parseNonNegativeNumber(event.target.value);
                        if (value !== undefined && formatNumber(value) !== item.quantity) {
                          updateRow(item.id, "quantity", formatNumber(value));
                        }
                      }}
                    />
                  </label>
                  <div className="field item-unit"><span>Satuan</span><p>{material?.unit ?? "—"}</p></div>
                  <label className="field item-price">
                    <span aria-hidden="true">Harga</span>
                    <Input
                      aria-label={`Harga baris ${line}`}
                      name={`price-${item.id}`}
                      inputMode="decimal"
                      value={item.price}
                      maxLength={14}
                      onChange={(event) => { event.target.setCustomValidity(""); updateRow(item.id, "price", event.target.value); }}
                      onBlur={(event) => {
                        const value = parseNonNegativeNumber(event.target.value);
                        if (value !== undefined && formatNumber(value) !== item.price) {
                          updateRow(item.id, "price", formatNumber(value));
                        }
                      }}
                    />
                  </label>
                  <div className="field item-subtotal"><span>Subtotal</span><p>{formatRupiah(invoiceSubtotal(item.quantity, item.price))}</p></div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="remove-row"
                    aria-label={`Hapus baris ${line}`}
                    disabled={rows.length === 1}
                    onClick={() => removeRow(item.id)}
                  >
                    <Trash2 aria-hidden="true" />
                  </Button>
                </div>
              );
            })}

            <div className="invoice-total"><span>Total Faktur</span><strong>{formatRupiah(total)}</strong></div>
          </Card>
        </fieldset>

        <Card className="invoice-actions">
          <div role="status" className="save-note">
            {saveState && (
              <><CheckCircle2 aria-hidden="true" />{isFinal ? "Faktur final disimpan di pratinjau." : "Draf disimpan di pratinjau."}</>
            )}
          </div>
          {isFinal ? (
            <Button type="button" ref={newButton} onClick={resetForm}><Plus aria-hidden="true" />Buat Faktur Baru</Button>
          ) : (
            <div className="save-buttons">
              <Button type="button" variant="outline" onClick={() => setSaveState("draft")}>Simpan Draf</Button>
              <Button type="submit" ref={finalButton}>Simpan Final</Button>
            </div>
          )}
        </Card>
      </form>

      <ConfirmDialog
        theme={theme}
        open={confirmation}
        onOpenChange={setConfirmation}
        title="Simpan Faktur Final?"
        confirmLabel="Simpan Final"
        onConfirm={() => {
          if (!invoiceNumber.trim()) {
            setInvoiceNumber(`INV-DEMO-${String(nextInvoice.current++).padStart(3, "0")}`);
          }
          setSaveState("final");
        }}
        restoreFocus={() => (newButton.current ?? finalButton.current)?.focus()}
      >
        Total faktur {formatRupiah(total)} akan difinalkan untuk {supplier}. Simulasi ini hanya berlaku di pratinjau.
      </ConfirmDialog>
    </section>
  );
}
