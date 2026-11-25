import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { headOffice, menuPath } from "../gaya/workspaces";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "../gaya/b/_ui/card";

const summaries = [
  "3 rekap absen menunggu pemeriksaan",
  "2 pengambilan barang terjadwal",
  "4 permintaan jemput barang",
];
export default function HeadOfficeDashboard() {
  return (
    <div className="flex flex-1 flex-col gap-4">
      <h1 className="text-2xl font-bold tracking-tight">{headOffice.home}</h1>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {headOffice.groups.map((group, index) => (
          <Card key={group.name}>
            <CardHeader>
              <CardTitle>{group.name}</CardTitle>
              <CardDescription>{summaries[index]}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <p className="text-xs text-muted-foreground">di aplikasi lama</p>
              {group.children?.map((name) => (
                <Link
                  key={name}
                  href={menuPath(headOffice, name)}
                  className="flex items-center justify-between gap-2 rounded-md py-1 text-sm font-medium hover:underline"
                >
                  {name}
                  <ArrowUpRight className="size-4 text-muted-foreground" />
                </Link>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
