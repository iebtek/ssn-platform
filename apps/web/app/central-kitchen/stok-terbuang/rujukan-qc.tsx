import Link from "next/link";

export function RujukanQC({ dokumen }: { dokumen?: { otomatis_qc?: boolean; log_rujukan_id?: string | null; log_rujukan_nomor?: string | null } }) {
  if (!dokumen?.otomatis_qc || !dokumen.log_rujukan_id || !dokumen.log_rujukan_nomor) return null;
  return <Link href={"/central-kitchen/log-produksi/?id=" + encodeURIComponent(dokumen.log_rujukan_id)}
    className="text-sm text-muted-foreground underline hover:text-foreground">Log {dokumen.log_rujukan_nomor}</Link>;
}
