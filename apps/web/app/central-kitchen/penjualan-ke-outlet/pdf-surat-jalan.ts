import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { logoSuratJalan } from "./cetak-surat-jalan";
import { lebarSJ, logoTinggi, type LembarSJ } from "./surat-jalan";

export async function pdfSuratJalan(lembar: LembarSJ[], nama: string) {
  const pdf = await PDFDocument.create();
  const [biasa, tebal, respons] = await Promise.all([
    pdf.embedFont(StandardFonts.Helvetica),
    pdf.embedFont(StandardFonts.HelveticaBold),
    fetch(logoSuratJalan),
  ]);
  if (!respons.ok) throw new Error("Logo Surat Jalan tidak tersedia.");
  const logo = await pdf.embedPng(await respons.arrayBuffer());
  for (const { isi, tinggi } of lembar) {
    const halaman = pdf.addPage([lebarSJ, tinggi]);
    for (const item of isi) {
      if (item.jenis === "garis") {
        halaman.drawLine({ start: { x: item.x, y: tinggi - item.y }, end: { x: item.sampai, y: tinggi - item.y },
          thickness: item.tebal, dashArray: item.putus ? [3, 2] : undefined });
      } else if (item.jenis === "logo") {
        const height = logoTinggi(item.lebar);
        halaman.drawImage(logo, { x: item.x, y: tinggi - item.y - height, width: item.lebar, height });
      } else {
        const font = item.tebal ? tebal : biasa;
        const y = tinggi - item.y;
        try {
          const x = item.kanan ? item.x - font.widthOfTextAtSize(item.nilai, item.ukuran) : item.x;
          halaman.drawText(item.nilai, { x, y, font, size: item.ukuran, color: rgb(0, 0, 0) });
        } catch {
          // Helvetica PDF tidak mencakup semua aksara. Gambar hanya baris yang memerlukan font perangkat.
          const canvas = document.createElement("canvas");
          const ctx = canvas.getContext("2d");
          if (!ctx) throw new Error("Browser tidak bisa merender teks Surat Jalan.");
          const skala = 3;
          const ukuran = item.ukuran * skala;
          const gaya = `${item.tebal ? "bold " : ""}${ukuran}px Arial, sans-serif`;
          ctx.font = gaya;
          const { width, actualBoundingBoxAscent, actualBoundingBoxDescent } = ctx.measureText(item.nilai);
          canvas.width = Math.ceil(width) + 4;
          canvas.height = Math.ceil(actualBoundingBoxAscent + actualBoundingBoxDescent) + 4;
          ctx.font = gaya;
          ctx.fillStyle = "black";
          ctx.fillText(item.nilai, 2, actualBoundingBoxAscent + 2);
          const gambar = await pdf.embedPng(canvas.toDataURL("image/png"));
          halaman.drawImage(gambar, { x: (item.kanan ? item.x - width / skala : item.x) - 2 / skala,
            y: y - (actualBoundingBoxDescent + 2) / skala, width: canvas.width / skala, height: canvas.height / skala });
        }
      }
    }
  }
  return { berkas: new File([new Uint8Array(await pdf.save())], nama, { type: "application/pdf" }), halaman: lembar.length };
}
