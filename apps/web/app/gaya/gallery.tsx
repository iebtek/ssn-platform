// Galeri SSN P0b · shadcn-ui/ui, apps/v4/registry/new-york-v4/ui/card.tsx.
import Image from "next/image";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@ssn/ui/components/card";

const templates = [
  ["a", "Shadcn Admin"],
  ["b", "Next Shadcn Dashboard Starter"],
  ["c", "shadcn/ui · Dashboard dan Tasks"],
];

export function PreviewGallery() {
  return (
    <main className="mx-auto max-w-7xl space-y-6 p-4 md:p-8">
      <h1 className="text-2xl font-bold tracking-tight">Pilih tampilan Central Kitchen</h1>
      <div className="grid gap-4 md:grid-cols-3">
        {templates.map(([id, title]) => (
          <Link key={id} href={"/gaya/" + id + "/"} className="rounded-xl focus-visible:ring-2">
            <Card>
              <CardHeader>
                <CardTitle>
                  {id.toUpperCase()} · {title}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Image
                  unoptimized
                  src={"/pratinjau/" + id + ".png"}
                  alt=""
                  width={640}
                  height={450}
                  className="w-full rounded-md border"
                />
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </main>
  );
}
