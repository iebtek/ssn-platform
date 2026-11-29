export function KopCetak({ judul }: { judul: string }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 border-b-2 pb-4">
      <div className="flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/logo-snara-food.png" alt="Logo Snara Food" className="size-16 rounded-md object-contain" />
        <div>
          <p className="m-0! text-lg font-bold tracking-wide">SNARA FOOD</p>
          <p className="m-0! text-xs">Central Kitchen</p>
        </div>
      </div>
      <h1>{judul}</h1>
    </header>
  );
}
