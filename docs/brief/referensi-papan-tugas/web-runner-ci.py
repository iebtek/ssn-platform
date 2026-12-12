#!/usr/bin/env python3
"""Panel Runner CI lokal untuk PM."""
import argparse
from datetime import datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import sys

ALAMAT = "127.0.0.1"
PORT = 6868
ASET = Path(__file__).resolve().parent / "runner-ci"
PROGRES = Path("/tmp/ssn-pantau")
WIB = timezone(timedelta(hours=7))
JENDELA = timedelta(hours=24)
SLOT = 20


def waktu(nilai):
    if isinstance(nilai, str):
        try:
            hasil = datetime.fromisoformat(nilai.replace("Z", "+00:00"))
            return hasil.astimezone(timezone.utc) if hasil.tzinfo else None
        except ValueError:
            return None
    return None


def waktu_json(nilai):
    return nilai.isoformat(timespec="seconds") if nilai else None


class Panel(BaseHTTPRequestHandler):
    def log_message(self, *_args):
        # URL dan isi permintaan tidak masuk log.
        pass

    def do_GET(self):
        port = self.server.server_port
        if self.headers.get("Host") not in (ALAMAT, f"{ALAMAT}:{port}"):
            self.kirim(403, "text/plain; charset=utf-8", b"Akses hanya dari alamat panel lokal.")
            return
        rute = self.path.partition("?")[0]
        if rute == "/api/data":
            data = json.dumps(self.server.snapshot(), ensure_ascii=False).encode()
            self.kirim(200, "application/json; charset=utf-8", data)
        elif rute == "/status":
            self.kirim(200, "text/plain; charset=utf-8", f"ssn-web-runner-ci {os.getpid()}".encode())
        elif rute in ("/", "/panel.js"):
            nama, tipe = ("panel.html", "text/html") if rute == "/" else ("panel.js", "text/javascript")
            try:
                isi = (ASET / nama).read_bytes()
            except OSError:
                self.kirim(503, "text/plain; charset=utf-8", b"Aset panel belum tersedia.")
                return
            self.kirim(200, tipe + "; charset=utf-8", isi)
        else:
            self.kirim(404, "text/plain; charset=utf-8", b"Halaman tidak ditemukan.")

    def kirim(self, status, tipe, isi):
        try:
            self.send_response(status)
            self.send_header("Content-Type", tipe)
            self.send_header("Content-Length", str(len(isi)))
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header("Content-Security-Policy",
                             "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
                             "connect-src 'self'; frame-ancestors 'none'")
            self.end_headers()
            self.wfile.write(isi)
        except (BrokenPipeError, ConnectionResetError):
            pass


class ServerPanel(ThreadingHTTPServer):
    def handle_error(self, _request, _client_address):
        # Rincian permintaan dan data sumber tetap lokal di memori.
        pass


def server_panel(port, snapshot):
    server = ServerPanel((ALAMAT, port), Panel)
    server.snapshot = snapshot
    return server


def snapshot_awal():
    return {"asOf": waktu_json(datetime.now(timezone.utc)), "updatedAt": None, "example": False,
            "error": "", "slotCount": SLOT, "tasks": [], "agents": [], "jobs": [],
            "stats": {"peak": 0, "occupied": 0, "minutes": 0, "failed": 0},
            "attention": {"tasks": [], "staging": [], "main": [], "questions": 0}}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=PORT)
    args = parser.parse_args()
    try:
        with server_panel(args.port, snapshot_awal) as server:
            print(f"http://{ALAMAT}:{server.server_port}", flush=True)
            server.serve_forever()
    except KeyboardInterrupt:
        pass
    except (OSError, OverflowError):
        parser.exit(1, "Server panel tidak bisa dimulai. Periksa port lokal.\n")


if __name__ == "__main__":
    sys.exit(main())
