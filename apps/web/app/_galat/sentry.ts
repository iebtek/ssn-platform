import { captureException, init } from "@sentry/browser";

const email = /[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+/gi;
const telepon = /\+?\d(?:[\s().-]*\d){7,}/g;
const url = /\bhttps?:\/\/[^\s<>"']+/gi;

function bersihkan(teks: string) {
  return teks.replace(email, "[email]").replace(url, "[tautan]").replace(telepon, "[nomor]");
}

function namaChunk(nama: string | undefined) {
  try {
    const alamat = new URL(nama ?? "", location.origin);
    return alamat.origin === location.origin && alamat.pathname.startsWith("/_next/static/")
      ? alamat.origin + alamat.pathname
      : undefined;
  } catch {
    return undefined;
  }
}

export function mulaiSentry(dsn: string, release?: string) {
  const host = location.hostname;
  const environment = host === "stag.snara.id" || host === "stag.sngroup.workers.dev" ? "staging"
    : host === "app.sngroup.workers.dev" ? "production"
    : host.endsWith("-stag.sngroup.workers.dev") ? "pratinjau"
    : "local";

  init({
    dsn,
    environment,
    release,
    sendDefaultPii: false,
    defaultIntegrations: false,
    sendClientReports: false,
    beforeSend(event) {
      // Daftar bidang yang boleh keluar. Request, breadcrumb otomatis, dan konteks browser dibuang.
      return {
        type: event.type,
        event_id: event.event_id,
        timestamp: event.timestamp,
        platform: event.platform,
        environment: event.environment,
        release: event.release,
        level: event.level,
        user: event.user?.id ? { id: event.user.id } : undefined,
        tags: {
          peran: event.tags?.peran,
          asal: event.tags?.asal,
        },
        exception: {
          values: event.exception?.values?.map((nilai) => ({
            type: nilai.type && bersihkan(nilai.type),
            value: nilai.value && bersihkan(nilai.value),
            stacktrace: {
              frames: nilai.stacktrace?.frames?.flatMap((frame) => {
                const filename = namaChunk(frame.filename);
                return filename ? [{
                  filename,
                  lineno: frame.lineno,
                  colno: frame.colno,
                }] : [];
              }),
            },
          })),
        },
      };
    },
  });

  return captureException;
}
