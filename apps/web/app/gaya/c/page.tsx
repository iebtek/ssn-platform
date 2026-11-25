// shadcn-ui/ui · apps/v4/registry/new-york-v4/blocks/dashboard-01/page.tsx
import { SectionCards } from "./section-cards";
import { ChartAreaInteractive } from "./chart";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@ssn/ui/components/table";
import { formatRupiah } from "@ssn/domain";
import { recent } from "../demo-data";

export default function Dashboard() {
  return (
    <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
      <h1 className="sr-only">Beranda CK</h1>
      <SectionCards />
      <div className="px-4 lg:px-6">
        <ChartAreaInteractive />
      </div>
      <section className="flex flex-col gap-4 px-4 lg:px-6">
        <h2 className="text-base font-semibold">Faktur terakhir</h2>
        <div className="overflow-hidden rounded-lg border">
          <Table>
            <TableHeader className="bg-muted">
              <TableRow>
                {["Nomor faktur", "Supplier", "Tanggal", "Total"].map((text) => (
                  <TableHead key={text}>{text}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {recent.map((item) => (
                <TableRow key={item.number}>
                  <TableCell className="font-medium">{item.number}</TableCell>
                  <TableCell>{item.supplier}</TableCell>
                  <TableCell>{item.label}</TableCell>
                  <TableCell>{formatRupiah(item.amount)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </section>
    </div>
  );
}
