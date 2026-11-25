import { SectionCards } from "../gaya/b/section-cards";
import { BarGraph } from "../gaya/b/bar-graph";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "../gaya/b/_ui/card";

const metrics = [
  {
    label: "Hadir hari ini",
    value: "18",
    short: "Tim",
    detail: "Dari 20 orang terjadwal",
    note: "2 orang belum absen",
  },
  {
    label: "Terlambat",
    value: "2",
    short: "Hari ini",
    detail: "Dari 18 orang yang hadir",
    note: "Shift pagi dan siang",
  },
  {
    label: "Pengajuan menunggu",
    value: "3",
    short: "Pengajuan",
    detail: "2 perizinan · 1 banding",
    note: "Menunggu pemeriksaan Manager",
  },
  {
    label: "Kerusakan terbuka",
    value: "1",
    short: "Outlet",
    detail: "Rak persiapan",
    note: "Menunggu perbaikan",
  },
];
const activity = [
  { label: "Perizinan shift siang", time: "10.15", status: "Menunggu" },
  { label: "Rak persiapan", time: "09.20", status: "Dilaporkan" },
  { label: "Absensi shift pagi", time: "08.05", status: "Tercatat" },
];
export default function OutletDashboard() {
  return (
    <div className="flex flex-1 flex-col gap-4">
      <h1 className="text-2xl font-bold tracking-tight">Beranda Outlet</h1>
      <SectionCards items={metrics} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-7">
        <div className="min-w-0 lg:col-span-4">
          <BarGraph attendance />
        </div>
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Aktivitas terakhir</CardTitle>
            <CardDescription>26 November 2026</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-8">
              {activity.map((item) => (
                <li key={item.label} className="flex items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-sm font-medium">{item.label}</p>
                    <p className="text-sm text-muted-foreground">{item.status}</p>
                  </div>
                  <time className="text-sm tabular-nums">{item.time}</time>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
