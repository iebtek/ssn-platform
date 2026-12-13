"use client";
import { useAkses } from "../masuk/sesi";
import { ArrowUpRight } from "lucide-react";
import { alamatLama, areaPeran, headOffice, menuPath, namaMenuGrup } from "../gaya/workspaces";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "../gaya/b/_ui/card";

export default function HeadOfficeDashboard() {
  const akses = useAkses();
  const area = areaPeran(akses.status === "aktif" ? akses.peran : undefined).find(
    (s) => s.slug === headOffice.slug,
  );
  const grupDasbor = area?.groups.filter(({ name }) => name !== "Komunikasi");
  return (
    <div className="flex flex-1 flex-col gap-4">
      <h1 className="text-2xl font-bold tracking-tight">{headOffice.home}</h1>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {grupDasbor?.map((group) => (
          <Card key={group.name}>
            <CardHeader>
              <CardTitle>{group.name}</CardTitle>
              {group.legacy && (
                <CardDescription>
                  {alamatLama ? "di aplikasi lama" : "Alamat aplikasi lama belum diatur"}
                </CardDescription>
              )}
            </CardHeader>
            <CardContent className="space-y-2">
              {namaMenuGrup(group).map((name) => (
                <a
                  key={name}
                  href={group.legacy ? alamatLama || undefined : menuPath(headOffice, name)}
                  target={group.legacy ? "_blank" : undefined}
                  rel="noopener noreferrer"
                  aria-disabled={(group.legacy && !alamatLama) || undefined}
                  className="flex items-center justify-between gap-2 rounded-md py-1 text-sm font-medium hover:underline"
                >
                  {name}
                  <ArrowUpRight className="size-4 text-muted-foreground" />
                </a>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
