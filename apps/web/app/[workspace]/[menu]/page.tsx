import AlihkanCheckpoint from "../../head-office/checkpoint/alihkan";
import { SegeraHadir } from "../../central-kitchen/_bersama/segera-hadir";
import { FolderOpen } from "lucide-react";
import { notFound } from "next/navigation";
import { alamatCheckPointLama, alamatLama, menuItems, slug, workspaces } from "../../gaya/workspaces";
import { Empty, EmptyHeader, EmptyMedia, EmptyDescription } from "../../gaya/b/_ui/empty";

const tujuanLama: Record<string, string> = {
  "pengajuan-saya": "Pengajuan", perizinan: "Perizinan", banding: "Banding",
  kompensasi: "Kompensasi", "lapor-kerusakan": "Lapor kerusakan",
  "verifikasi-pengajuan": "Verifikasi pengajuan", maintenance: "Maintenance",
  "tugas-maintenance": "Maintenance", "checkpoint-logistik": "CheckPoint logistik",
  "ambil-barang": "Ambil barang", "laporan-checkpoint": "CheckPoint logistik", "atur-rute": "CheckPoint logistik",
};

export function generateStaticParams() {
  const params = workspaces.flatMap((space) =>
    menuItems(space)
      .filter((item) => item.path.startsWith("/" + space.slug + "/"))
      .filter((item) => space.slug !== "central-kitchen" || item.group.name === "Produksi" || item.name === "Penjualan ke Outlet")
      .map((item) => ({ workspace: space.slug, menu: item.path.split("/").filter(Boolean).at(-1) ?? slug(item.name) })),
  );
  const [, workspace, menu] = alamatCheckPointLama.split("/");
  return [...params, { workspace, menu }];
}
export default async function Upcoming({ params }: { params: Promise<{ workspace: string; menu: string }> }) {
  const { workspace, menu } = await params;
  const space = workspaces.find((item) => item.slug === workspace);
  const path = "/" + workspace + "/" + menu + "/";
  if (path === alamatCheckPointLama) return <AlihkanCheckpoint />;
  const item = space && menuItems(space).find((item) => item.path === path);
  if (!item) notFound();
  const tujuan = tujuanLama[slug(item.name)];
  if (tujuan && workspace !== "central-kitchen") return <div className="space-y-2">
    <SegeraHadir judul={item.name} />
    {alamatLama && <a href={alamatLama} target="_blank" rel="noopener noreferrer" className="underline">
      Buka di aplikasi lama, lalu pilih {tujuan}
    </a>}
  </div>;
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <FolderOpen />
        </EmptyMedia>
        <h1 className="text-sm font-medium tracking-tight">{item.name}</h1>
        {item.group.legacy ? (
          <EmptyDescription>
            {alamatLama ? (
              <a href={alamatLama} target="_blank" rel="noopener noreferrer" className="underline">
                Buka di aplikasi lama, lalu pilih {item.name}
              </a>
            ) : (
              "Alamat aplikasi lama belum diatur"
            )}
          </EmptyDescription>
        ) : (
          <EmptyDescription>Segera hadir</EmptyDescription>
        )}
      </EmptyHeader>
    </Empty>
  );
}
