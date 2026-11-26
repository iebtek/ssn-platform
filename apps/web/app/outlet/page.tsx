import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription } from "../gaya/b/_ui/card";
import { alamatLama, menuItems, outlet } from "../gaya/workspaces";

export default function OutletDashboard() {
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-bold tracking-tight">{outlet.home}</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {menuItems(outlet).map(({ name }) => (
          <a
            key={name}
            href={alamatLama || undefined}
            target="_blank"
            rel="noopener noreferrer"
            aria-disabled={!alamatLama || undefined}
            className="rounded-xl focus-visible:outline-2"
          >
            <Card className="h-full">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  {name}
                  <ArrowUpRight aria-hidden />
                </CardTitle>
                <CardDescription>di aplikasi lama</CardDescription>
                <p className="text-sm">
                  {alamatLama
                    ? "Buka aplikasi lama, lalu pilih " + name + "."
                    : "Alamat aplikasi lama belum diatur"}
                </p>
              </CardHeader>
            </Card>
          </a>
        ))}
      </div>
      <Link href="/privasi/" className="inline-block text-sm text-muted-foreground underline">
        Kebijakan Privasi
      </Link>
    </section>
  );
}
