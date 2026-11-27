const angkaUang = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 });

export function formatUangP3(nilai: number) {
  const nominal = angkaUang.format(Math.abs(nilai));
  return (nilai < 0 && nominal !== "0" ? "−Rp" : "Rp") + nominal;
}
