import { FolderOpen } from "lucide-react";
import { notFound } from "next/navigation";
import { menuItems, slug, workspaces } from "../../gaya/workspaces";
import { Empty, EmptyHeader, EmptyMedia, EmptyDescription } from "../../gaya/b/_ui/empty";

export function generateStaticParams() {
  return workspaces.flatMap((space) =>
    menuItems(space)
      .filter((item) => item.path.startsWith("/" + space.slug + "/"))
      .map((item) => ({ workspace: space.slug, menu: slug(item.name) })),
  );
}
export default async function Upcoming({ params }: { params: Promise<{ workspace: string; menu: string }> }) {
  const { workspace, menu } = await params;
  const space = workspaces.find((item) => item.slug === workspace);
  const item = space && menuItems(space).find((item) => slug(item.name) === menu);
  if (!item) notFound();
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <FolderOpen />
        </EmptyMedia>
        <h1 className="text-sm font-medium tracking-tight">{item.name}</h1>
        <EmptyDescription>Segera hadir</EmptyDescription>
        {item.group.legacy && (
          <EmptyDescription>Menu ini masih berjalan di SSN Apps Script.</EmptyDescription>
        )}
      </EmptyHeader>
    </Empty>
  );
}
