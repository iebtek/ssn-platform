// Base UI mengarahkan VoiceOver melalui dua penjaga fokus di sisi popup.
// Di WebKit keduanya menjadi tombol. Beri nama sesuai arah fokus aslinya.
export function namaiPenjagaFokus(popup: HTMLElement | null) {
  if (!popup) return;
  const guards = popup
    .closest("[data-base-ui-portal]")
    ?.querySelectorAll('[data-base-ui-focus-guard][data-type="inside"]');
  if (guards?.length === 2) {
    guards[0].setAttribute("aria-label", "Ke pilihan terakhir");
    guards[1].setAttribute("aria-label", "Ke pilihan pertama");
  }
}
