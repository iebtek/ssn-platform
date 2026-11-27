export function SegeraHadir({ judul }: { judul: string }) {
  return (
    <section className="space-y-2">
      <h1 className="text-2xl font-semibold">{judul}</h1>
      <p className="text-muted-foreground">Segera hadir</p>
    </section>
  );
}
