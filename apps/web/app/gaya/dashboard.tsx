import { CalendarDays, ClipboardList, PackageCheck, ReceiptText, TriangleAlert } from "lucide-react";
import { formatNumber, formatRupiah } from "@ssn/domain";
import { Card } from "@ssn/ui/components/card";
import { AreaChart } from "@ssn/ui/components/area-chart";
import { purchases, stock } from "./demo-data";

const stockValue = stock.reduce((total, item) => total + item.quantity * item.cost, 0);
const lowStock = stock.filter((item) => item.quantity < item.minimum).length;
const purchaseTotal = purchases.reduce((total, day) => total + day.amount, 0);

const metrics = [
  { label: "Nilai Stok", value: formatRupiah(stockValue), note: "Total harga modal", icon: PackageCheck },
  { label: "Di Bawah Minimum", value: formatNumber(lowStock), note: "Bahan perlu dicek", icon: TriangleAlert, warning: true },
  { label: "PO Terbuka", value: "5", note: "Menunggu penerimaan", icon: ClipboardList },
  { label: "Faktur Bulan Ini", value: "32", note: "Faktur final", icon: ReceiptText },
];

function formatPurchaseTick(value: number) {
  return value === 0 ? "Rp0" : `Rp${formatNumber(value / 1000000)} jt`;
}

export function Dashboard() {
  return (
    <section className="screen">
      <div className="screen-header">
        <div>
          <h1>Beranda CK</h1>
          <p>Ringkasan stok dan pembelian Central Kitchen.</p>
        </div>
        <span className="date-chip"><CalendarDays aria-hidden="true" /> 26 November 2026</span>
      </div>

      <div className="metrics">
        {metrics.map(({ label, value, note, icon: Icon, warning }) => (
          <Card key={label} className="metric">
            <span className="metric-icon" data-warning={warning}><Icon aria-hidden="true" /></span>
            <h2>{label}</h2>
            <strong className="metric-value">{value}</strong>
            <p>{note}</p>
          </Card>
        ))}
      </div>

      <Card className="chart-panel">
        <div className="panel-heading">
          <div>
            <h2>Pembelian 30 Hari</h2>
            <p>28 Oktober–26 November 2026</p>
          </div>
          <div className="chart-total">
            <span>Total pembelian</span>
            <strong>{formatRupiah(purchaseTotal)}</strong>
          </div>
        </div>
        <div className="chart-body">
          <AreaChart data={purchases} formatValue={formatRupiah} formatTick={formatPurchaseTick} />
        </div>
        <p className="chart-legend"><span aria-hidden="true" /> Nilai faktur final per hari</p>
      </Card>
    </section>
  );
}
