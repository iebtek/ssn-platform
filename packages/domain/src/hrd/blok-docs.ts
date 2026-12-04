import type { BlokDokumen } from "./komunikasi.ts";

type ElemenDocs = { textRun?: { content?: string }; inlineObjectElement?: { inlineObjectId?: string } };
type IsiDocs = {
  paragraph?: { elements?: ElemenDocs[]; bullet?: { listId?: string }; paragraphStyle?: { namedStyleType?: string } };
  table?: { tableRows?: { tableCells?: { content?: IsiDocs[] }[] }[] };
};
type GambarDocs = { inlineObjectProperties?: { embeddedObject?: { title?: string; description?: string; imageProperties?: { contentUri?: string } } } };
type TabDocs = { body?: { content?: IsiDocs[] }; inlineObjects?: Record<string, GambarDocs> };
type Tab = { documentTab?: TabDocs; childTabs?: Tab[] };

export type DokumenDocs = TabDocs & { tabs?: Tab[] };
type SimpanGambar = (alamat: string) => Promise<string>;

function teksSel(isi: IsiDocs[] = []) {
  return isi.flatMap((e) => e.paragraph?.elements?.map((item) => item.textRun?.content ?? "") ?? []).join("").trim();
}

async function blokTab(tab: TabDocs, simpanGambar: SimpanGambar) {
  const hasil: BlokDokumen[] = [];
  let daftar: { id: string | undefined; blok: Extract<BlokDokumen, { jenis: "daftar" }> } | undefined;
  for (const { paragraph, table } of tab.body?.content ?? []) {
    if (!paragraph?.bullet) daftar = undefined;
    if (table) {
      const baris = table.tableRows?.map(({ tableCells }) => tableCells?.map(({ content }) => teksSel(content)) ?? []) ?? [];
      if (baris.length) hasil.push({ jenis: "tabel", baris });
    }
    if (!paragraph) continue;
    const gaya = paragraph.paragraphStyle?.namedStyleType ?? "";
    const tingkat = gaya === "TITLE" || gaya === "HEADING_1" ? 1 : gaya === "HEADING_2" ? 2 : /^HEADING_[3-6]$/.test(gaya) ? 3 : null;
    let teks = "";
    function flush() {
      const bersih = teks.trim();
      teks = "";
      if (!bersih) return;
      if (paragraph?.bullet) {
        const id = paragraph.bullet.listId;
        if (!daftar || daftar.id !== id) {
          daftar = { id, blok: { jenis: "daftar", butir: [] } };
          hasil.push(daftar.blok);
        }
        daftar.blok.butir.push(bersih);
      } else if (tingkat) hasil.push({ jenis: "judul", tingkat, teks: bersih });
      else hasil.push({ jenis: "paragraf", teks: bersih });
    }
    for (const unsur of paragraph.elements ?? []) {
      if (typeof unsur.textRun?.content === "string") teks += unsur.textRun.content;
      const id = unsur.inlineObjectElement?.inlineObjectId;
      const gambar = id ? tab.inlineObjects?.[id]?.inlineObjectProperties?.embeddedObject : undefined;
      const alamat = gambar?.imageProperties?.contentUri;
      if (!alamat) continue;
      flush();
      daftar = undefined;
      hasil.push({ jenis: "gambar", berkas: await simpanGambar(alamat), alt: gambar.description ?? gambar.title ?? "" });
    }
    flush();
  }
  return hasil;
}

export async function konversiDocs(dokumen: DokumenDocs, simpanGambar: SimpanGambar): Promise<BlokDokumen[]> {
  function urut(tabs: Tab[]): TabDocs[] {
    return tabs.flatMap(({ documentTab, childTabs }) => [...(documentTab ? [documentTab] : []), ...urut(childTabs ?? [])]);
  }
  const hasil: BlokDokumen[] = [];
  for (const tab of dokumen.tabs?.length ? urut(dokumen.tabs) : [dokumen]) hasil.push(...await blokTab(tab, simpanGambar));
  return hasil;
}
