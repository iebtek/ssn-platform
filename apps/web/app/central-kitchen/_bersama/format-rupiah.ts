const biasa = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });
const perDasar = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 });

export function formatRupiah(nilai: number, dasar = false) {
  const angka = (dasar ? perDasar : biasa).format(Math.abs(nilai));
  return (nilai < 0 && angka !== "0" ? "−Rp" : "Rp") + angka;
}
