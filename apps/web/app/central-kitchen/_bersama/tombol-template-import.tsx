import { Button } from "@ssn/ui/components/button";
import type { JenisTemplateImport } from "./template-import";

export function TombolTemplateImport({ jenis, disabled, gagal }: {
  jenis: JenisTemplateImport; disabled: boolean; gagal: (pesan: string) => void;
}) {
  async function unduh() {
    gagal("");
    try {
      const { buatTemplateImport } = await import("./template-import");
      const isi = buatTemplateImport(jenis);
      const url = URL.createObjectURL(new Blob([isi], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      }));
      const tautan = document.createElement("a");
      tautan.href = url;
      tautan.download = "template-import-" + jenis + ".xlsx";
      tautan.hidden = true;
      document.body.append(tautan);
      try {
        tautan.click();
      } finally {
        tautan.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
      }
    } catch {
      gagal("Template tidak bisa diunduh. Coba lagi.");
    }
  }
  return <Button variant="outline" type="button" disabled={disabled} onClick={unduh}>
    Unduh template (.xlsx)
  </Button>;
}
