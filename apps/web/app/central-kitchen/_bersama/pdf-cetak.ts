import { PageSizes, PDFDocument } from "pdf-lib";

const pikselPerMm = 96 / 25.4;
const tinggiIsi = 267 * pikselPerMm;
const margin = 15 * 72 / 25.4;

function aturanCetak(kelas: string) {
  const ekspor = "." + kelas + "[data-ekspor-pdf]";
  function baca(aturan: CSSRuleList, cetak = false): string {
    return [...aturan].map((rule) => {
      if (rule instanceof CSSStyleRule && cetak) {
        const selector = rule.selectorText.split(/,(?![^()]*\))/).map((s) => s.trim())
          .filter((s) => s === "." + kelas || s.startsWith("." + kelas + " "))
          .map((s) => ekspor + s.slice(kelas.length + 1)).join(",");
        return selector ? selector + "{" + rule.style.cssText + "}" : "";
      }
      if (rule instanceof CSSMediaRule && rule.conditionText === "print") return baca(rule.cssRules, true);
      if (rule instanceof CSSGroupingRule && !(rule instanceof CSSMediaRule)) return baca(rule.cssRules, cetak);
      return "";
    }).join("\n");
  }
  const aturan = [...document.styleSheets].map((sheet) => {
    try { return baca(sheet.cssRules); } catch { return ""; }
  }).join("\n");
  return aturan + ekspor + "{position:fixed;inset:0 auto auto -10000px;width:180mm;}";
}

function teks(ctx: CanvasRenderingContext2D, node: Text, gaya: CSSStyleDeclaration) {
  const nilai = node.data;
  if (!nilai.trim()) return;
  ctx.font = [gaya.fontStyle, gaya.fontWeight, gaya.fontSize, gaya.fontFamily].join(" ");
  ctx.fillStyle = gaya.color;
  const range = document.createRange();
  range.selectNodeContents(node);
  const kotak = range.getClientRects();
  function tulis(isi: string, posisi: DOMRect) {
    const ukur = ctx.measureText(isi);
    const baseline = (ukur.fontBoundingBoxAscent - ukur.fontBoundingBoxDescent) / 2;
    ctx.fillText(isi, posisi.left, posisi.top + posisi.height / 2 + baseline);
  }
  if (kotak.length === 1) {
    tulis(nilai.trim(), kotak[0]);
    return;
  }
  // Kelompokkan teks menurut posisi aktual tiap baris yang ditata browser.
  let awal = 0;
  let batas = 0;
  let atas: number | undefined;
  function tulisBaris() {
    range.setStart(node, awal);
    range.setEnd(node, batas);
    tulis(nilai.slice(awal, batas).trim(), range.getBoundingClientRect());
  }
  for (const bagian of new Intl.Segmenter().segment(nilai)) {
    range.setStart(node, bagian.index);
    range.setEnd(node, bagian.index + bagian.segment.length);
    const y = range.getBoundingClientRect().top;
    if (atas !== undefined && y !== atas && bagian.segment.trim()) {
      tulisBaris();
      awal = bagian.index;
    }
    batas = bagian.index + bagian.segment.length;
    if (bagian.segment.trim()) atas = y;
  }
  tulisBaris();
}

function gambarElemen(ctx: CanvasRenderingContext2D, elemen: HTMLElement) {
  const gaya = getComputedStyle(elemen);
  if (gaya.display === "none" || gaya.visibility === "hidden") return;
  const { left, top, width, height } = elemen.getBoundingClientRect();
  if (!width || !height) return;
  const radius = Number.parseFloat(gaya.borderTopLeftRadius) || 0;
  ctx.beginPath();
  ctx.roundRect(left, top, width, height, radius);
  ctx.fillStyle = gaya.backgroundColor;
  ctx.fill();
  if (gaya.borderTopWidth === gaya.borderBottomWidth && gaya.borderTopWidth === gaya.borderLeftWidth &&
      gaya.borderTopWidth === gaya.borderRightWidth && Number.parseFloat(gaya.borderTopWidth) > 0) {
    ctx.lineWidth = Number.parseFloat(gaya.borderTopWidth);
    ctx.strokeStyle = gaya.borderTopColor;
    ctx.stroke();
  } else {
    for (const [tebal, warna, y] of [
      [gaya.borderTopWidth, gaya.borderTopColor, top],
      [gaya.borderBottomWidth, gaya.borderBottomColor, top + height - Number.parseFloat(gaya.borderBottomWidth)],
    ] as const) {
      ctx.fillStyle = warna;
      ctx.fillRect(left, y, width, Number.parseFloat(tebal));
    }
  }
  if (elemen instanceof HTMLImageElement && elemen.naturalWidth) {
    ctx.save();
    ctx.clip();
    const rasio = Math.min(width / elemen.naturalWidth, height / elemen.naturalHeight);
    const w = elemen.naturalWidth * rasio, h = elemen.naturalHeight * rasio;
    ctx.drawImage(elemen, left + (width - w) / 2, top + (height - h) / 2, w, h);
    ctx.restore();
    return;
  }
  for (const anak of elemen.childNodes) {
    if (anak instanceof HTMLElement) gambarElemen(ctx, anak);
    else if (anak instanceof Text) teks(ctx, anak, gaya);
  }
}

export async function buatPdfCetak(sumber: HTMLElement, nama: string) {
  const salinan = sumber.cloneNode(true) as HTMLElement;
  salinan.setAttribute("data-ekspor-pdf", "");
  salinan.setAttribute("aria-hidden", "true");
  const gaya = document.createElement("style");
  gaya.textContent = aturanCetak(sumber.classList[0]);
  document.head.append(gaya);
  document.body.append(salinan);
  try {
    await Promise.all([...salinan.querySelectorAll("img")].map((img) => img.decode()));
    await document.fonts.ready;
    const { left, top, width, height } = salinan.getBoundingClientRect();
    if (!width || !height) throw new Error("Tampilan cetak kosong.");
    const pdf = await PDFDocument.create();
    const canvas = document.createElement("canvas");
    const skala = 2;
    canvas.width = Math.ceil(width * skala);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Browser tidak mendukung pembuatan PDF.");
    const blok = [...salinan.querySelectorAll("thead, tr, footer, section")].map((el) => el.getBoundingClientRect());
    const kepala = salinan.querySelector("thead")?.getBoundingClientRect();
    const tabel = salinan.querySelector("table")?.getBoundingClientRect();
    for (let awal = 0; awal < height;) {
      const ulang = kepala && tabel && awal >= kepala.bottom - top && awal < tabel.bottom - top ? kepala.height : 0;
      const maksimum = awal + tinggiIsi - ulang;
      const terpotong = blok.find((kotak) => kotak.top - top > awal + 1 && kotak.top - top < maksimum && kotak.bottom - top > maksimum);
      const akhir = Math.min(height, terpotong ? terpotong.top - top : maksimum);
      const tinggi = akhir - awal + ulang;
      canvas.height = Math.ceil(tinggi * skala);
      ctx.setTransform(skala, 0, 0, skala, -left * skala, -(top + awal - ulang) * skala);
      ctx.save();
      ctx.beginPath();
      ctx.rect(left, top + awal, width, akhir - awal);
      ctx.clip();
      gambarElemen(ctx, salinan);
      ctx.restore();
      if (ulang && kepala) {
        ctx.setTransform(skala, 0, 0, skala, -left * skala, -kepala.top * skala);
        ctx.save();
        ctx.beginPath();
        ctx.rect(left, kepala.top, width, ulang);
        ctx.clip();
        gambarElemen(ctx, salinan);
        ctx.restore();
      }
      const img = await pdf.embedPng(canvas.toDataURL());
      const halaman = pdf.addPage(PageSizes.A4);
      halaman.drawImage(img, {
        x: margin, y: halaman.getHeight() - margin - tinggi * 0.75,
        width: width * 0.75, height: tinggi * 0.75,
      });
      awal = akhir;
    }
    return {
      berkas: new File([new Uint8Array(await pdf.save())], nama, { type: "application/pdf" }),
      halaman: pdf.getPageCount(),
    };
  } finally {
    salinan.remove();
    gaya.remove();
  }
}
