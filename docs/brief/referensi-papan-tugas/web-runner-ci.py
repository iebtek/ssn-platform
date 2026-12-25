#!/usr/bin/env python3
"""Panel Runner CI lokal untuk PM."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
import fcntl
from functools import lru_cache
from http.client import HTTPConnection
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import importlib.util
import json
import math
import os
from pathlib import Path
import re
import signal
from statistics import median
import subprocess
import sys
import threading
import time

import status_model as model_orchestrator
import pantau_agent
from pantau_agent import (EFFORT_LAMA, MODEL_AGEN, PILIHAN_EFFORT, agen_terdaftar,
                          hasil_bertanya, nama_model, nama_slot_panel, penjawab_agen,
                          model_diminta, nama_penjawab, luar_rantai)

ALAMAT = "127.0.0.1"
PORT = 6868
ASET = Path(__file__).resolve().parent / "runner-ci"
PROGRES = Path("/tmp/ssn-pantau")
WIB = timezone(timedelta(hours=7))
JENDELA = timedelta(hours=24)
SLOT = 20


spec = importlib.util.spec_from_file_location("pantau_codex", ASET.parent / "pantau-codex.py")
terminal = importlib.util.module_from_spec(spec)
spec.loader.exec_module(terminal)

TAHAP = {"Agent": "agent", "Push": "push", "CI": "ci", "Main": "main",
         "Stg": "staging", "OK": "owner", "Prod": "production"}
SIMBOL = {"✓": "pass", "✗": "fail", "◐": "running", "⏸": "running", "○": "pending"}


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


def checkpoint(progres, kini):
    try:
        diubah = datetime.fromtimestamp((progres / "pm-cek.txt").stat().st_mtime, WIB)
    except OSError:
        return None
    detik = max(0, (kini - diubah).total_seconds())
    status = "sangat-lama" if detik > 3600 else "lama" if detik > 2100 else "segar"
    return {"time": diubah.strftime("%H.%M"), "minutes": math.ceil(detik / 60), "status": status}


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
        elif rute in ("/", "/panel.js", "/geist.woff2"):
            nama, tipe = {
                "/": ("panel.html", "text/html; charset=utf-8"),
                "/panel.js": ("panel.js", "text/javascript; charset=utf-8"),
                "/geist.woff2": ("geist.woff2", "font/woff2"),
            }[rute]
            try:
                isi = (ASET / nama).read_bytes()
            except OSError:
                self.kirim(503, "text/plain; charset=utf-8", b"Aset panel belum tersedia.")
                return
            self.kirim(200, tipe, isi)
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
                             "font-src 'self'; connect-src 'self'; frame-ancestors 'none'")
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


KODE = re.compile(r"(?<![\w/-])(?:P\d+[A-Za-z0-9]*(?:-[0-9]+)?|BUG-\d+)(?![\w/-])", re.I)
KODE_PAPAN = re.compile(r"(?:P[0-9][A-Za-z0-9]*|BUG)(?:-[A-Za-z0-9]+)*", re.I)
CABANG = re.compile(r"[A-Za-z0-9][A-Za-z0-9._/-]{0,179}")
PERAN = {"owner": "Owner", "pm": "Orchestrator", "orchestrator": "Orchestrator", "agent": "Agent", "ci": "Tes CI"}
URUTAN = ("active", "urgent", "pm", "owner", "todo", "waiting", "held", "backlog", "blocked", "done")
SUREL = re.compile(r"[\w.!#$%&'*+/=?^`{|}~-]+@[\w.-]+\.[a-z]{2,}", re.I)
PRIBADI = re.compile(
    r"https?://\S+|(?<!\w)@[\w-]+|(?<!\w)\+?\d(?:[ .()-]*\d){7,}(?!\w)"
    r"|\b(?:gh[pousr]_|github_pat_|sk-)[\w-]+"
    r"|\b(?:email|surel|(?:nomor|no\.?)\s*(?:hp|telepon|rekening)|rekening|password|"
    r"alamat(?:\s+rumah)?|nama (?:lengkap|akun|pemilik)|kode akses|token|api key|sisa jatah)"
    r"\s*[:=]\s*[^·;\n]+", re.I,
)
PESAN_GH = {
    "login": "GitHub CLI belum login. Buka terminal untuk menghubungkan GitHub CLI.",
    "limit": "Batas permintaan API GitHub tercapai. Panel akan mencoba lagi.",
    "gagal": "Data GitHub belum bisa diambil. Panel akan mencoba lagi.",
    "hilang": "GitHub CLI (gh) belum tersedia di laptop ini.",
    "remote": "Remote origin GitHub belum ditemukan.",
}


def teks(nilai, cadangan=""):
    if not isinstance(nilai, str):
        return cadangan
    nilai = PRIBADI.sub("[disamarkan]", SUREL.sub("[disamarkan]", nilai))
    nilai = re.sub(r"\borchestrator#\d+\b|\bPM\b", "Orchestrator", nilai, flags=re.I)
    return " ".join(nilai.split())[:360] or cadangan


def tertahan_kartu(nilai):
    if not isinstance(nilai, dict):
        return None
    alasan, sejak = teks(nilai.get("alasan")), nilai.get("sejak")
    if not alasan or not isinstance(sejak, str) or not re.fullmatch(r"\d{4}-\d{2}-\d{2} \d{2}:\d{2}", sejak):
        return None
    try:
        jam = datetime.fromisoformat(sejak).replace(tzinfo=WIB)
    except ValueError:
        return None
    return {"reason": alasan, "since": waktu_json(jam)}


def cabang_aman(nilai):
    cabang = teks(nilai)
    return cabang if CABANG.fullmatch(cabang) else "–"


def entri(nilai):
    return [item for item in nilai if isinstance(item, dict)] if isinstance(nilai, list) else []


def json_lokal(path, default):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return default


def baca_backlog(path, sumber_hilang):
    try:
        baris = path.read_text(encoding="utf-8").splitlines()
    except (OSError, ValueError):
        sumber_hilang.append(path.name)
        return []

    hasil = []
    tabel = False
    rusak = False
    for baris_tabel in baris:
        baris_tabel = baris_tabel.strip()
        if not baris_tabel.startswith("|"):
            continue
        sel = [kolom.strip().replace(r"\|", "|")
               for kolom in re.split(r"(?<!\\)\|", baris_tabel[1:-1])]
        if not tabel:
            tabel = sel == ["Judul", "Modul", "Jenis", "Tanggal", "Catatan"]
            continue
        if all(re.fullmatch(r":?-+:?", kolom) for kolom in sel):
            continue
        if not baris_tabel.endswith("|") or len(sel) != 5 or not sel[0] or sel[2].lower() not in ("ide", "bug", "tugas"):
            rusak = True
            continue
        judul, modul, _, _, catatan = sel
        hasil.append({"code": None, "title": teks(judul), "status": "backlog", "wait": None,
                      "modul": teks(modul), "note": teks(catatan)})
    if not tabel or rusak:
        sumber_hilang.append(path.name)
    return hasil


def kode_tugas(nilai, dikenal):
    if not isinstance(nilai, str):
        return None
    kandidat = Path(nilai).name.split(".", 1)[0]
    if kandidat.lower() in dikenal:
        return dikenal[kandidat.lower()]
    # Nama berkas brief memakai kode sebagai awalan, diikuti slug.
    awalan = re.match(r"^(P\d+[a-z0-9]*(?:-\d+)?|BUG-\d+)(?:-|$)", kandidat, re.I)
    return (dikenal.get(awalan[1].lower(), awalan[1].upper()) if awalan else None)


def dependensi_tugas(nilai):
    if isinstance(nilai, str):
        nilai = [nilai]
    if not isinstance(nilai, list):
        return ()
    return tuple(dict.fromkeys(kode for item in nilai if (kode := teks(item).upper())))


def cabang_dependensi(dikenal, alat_agen, agents):
    riwayat = {}
    for a in alat_agen.values():
        peta = a.get("sesi_cabang")
        if isinstance(peta, dict):
            for cabang in peta:
                if CABANG.fullmatch(cabang) and (kode := kode_tugas(cabang, dikenal)):
                    riwayat.setdefault(kode.lower(), set()).add(cabang)
    aktif = {a["task"].lower(): a["branch"] for a in agents if a["task"] and CABANG.fullmatch(a["branch"])}
    return aktif, riwayat


def dependensi_tergabung(repo, diperlukan, dikenal, prod, alat_agen, agents, sumber_hilang):
    # Saat ini status tugas done juga berasal dari kartu prod yang sudah dites.
    gabung = diperlukan.intersection(prod)
    cek_git = {kode for kode in diperlukan - gabung if KODE_PAPAN.fullmatch(kode)}
    if not cek_git:
        return gabung

    def git(*args):
        return subprocess.run(["git", "-C", str(repo), *args], capture_output=True, text=True, timeout=3,
                              stdin=subprocess.DEVNULL)

    nama_sumber = "referensi Git dependensi tugas"
    try:
        hasil = git("for-each-ref", "--format=%(refname) %(objectname)", "refs/heads/", "refs/remotes/origin/")
        hasil.check_returncode()
        refs = dict(baris.split() for baris in hasil.stdout.splitlines())
        main = refs["refs/remotes/origin/main"]
        garis_main = git("rev-list", "--first-parent", main)
        garis_main.check_returncode()
        komit_main = set(garis_main.stdout.splitlines())
    except (KeyError, OSError, ValueError, subprocess.SubprocessError):
        sumber_hilang.append(nama_sumber)
        return gabung

    aktif, riwayat = cabang_dependensi(dikenal, alat_agen, agents)
    galat = False
    for kode in sorted(cek_git):
        baku = f"codex/{kode}"
        pilihan = riwayat.get(kode, ())
        cabang = aktif.get(kode) or (next(iter(pilihan)) if len(pilihan) == 1 else baku)
        kepala = refs.get(f"refs/heads/{cabang}") or refs.get(f"refs/remotes/origin/{cabang}")
        if not kepala:
            if kode in dikenal or kode in aktif or kode in riwayat:
                galat = True
            continue
        # Cabang baru dipotong dari main. Merge --no-ff membawa kepala cabang lewat parent kedua.
        if kepala in komit_main:
            continue
        try:
            hasil = git("merge-base", "--is-ancestor", kepala, main)
            if hasil.returncode == 0:
                gabung.add(kode)
            elif hasil.returncode != 1:
                galat = True
        except (OSError, ValueError, subprocess.SubprocessError):
            galat = True
    if galat:
        sumber_hilang.append(nama_sumber)
    return gabung


def pesan_dependensi(kode):
    daftar = ", ".join(kode[:3])
    if len(kode) > 3:
        daftar += f" +{len(kode) - 3}"
    return f"Menunggu {daftar} digabung"



@lru_cache(maxsize=16)
def menunggu_utama(repo, dikenal, ok, staging, utama_sha):
    """Pilih bukti gabung dan deploy untuk giliran Owner, seperti papan terminal."""
    if not utama_sha:
        return {}
    try:
        log = subprocess.check_output(["git", "-C", str(repo), "log", "--first-parent", "-n", "200",
                                       "--format=%H %s", "origin/main"], text=True,
                                      stderr=subprocess.DEVNULL, timeout=3)
    except (OSError, subprocess.SubprocessError):
        return {}
    hasil = {}
    for line in log.splitlines():
        sha, _, judul = line.partition(" ")
        if not judul.startswith("Gabung ") or not (m := KODE.search(judul)):
            continue
        kode = m[0].lower()
        if kode not in dikenal or kode in ok or kode in hasil:
            continue
        try:
            berkas = subprocess.check_output(["git", "-C", str(repo), "diff", "--name-only", sha + "^1", sha],
                                              text=True, stderr=subprocess.DEVNULL, timeout=3)
            if not any(p.startswith("apps/") for p in berkas.splitlines()):
                continue
            for kepala in staging:
                cocok = subprocess.run(["git", "-C", str(repo), "merge-base", "--is-ancestor", sha, kepala],
                                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=3)
                if cocok.returncode == 0:
                    hasil[kode] = "staging"
                    break
            if kode not in hasil and sha in utama_sha:
                hasil[kode] = "main"
        except (OSError, subprocess.SubprocessError):
            continue
    return hasil


def metadata_epic(papan):
    daftar = papan.get("epic")
    hasil = {}
    if isinstance(daftar, dict):
        for nama, anggota in daftar.items():
            if isinstance(anggota, list):
                for kode in anggota:
                    if isinstance(kode, str):
                        hasil.setdefault(kode.lower(), teks(nama))
    return hasil


def model_agent(a, pemakaian=None):
    label = (nama_model(teks(a.get("model"), MODEL_AGEN)) if pemakaian is None
             else teks(penjawab_agen(a, pemakaian)))
    effort = a.get("effort")
    if effort in PILIHAN_EFFORT or not effort:
        ponytail = pantau_agent.label_ponytail(a)
        suffix = ponytail.replace("·PT", " · PT") if ponytail else ""
        return f"{label} · {(effort or EFFORT_LAMA).capitalize()}" + suffix
    return label


def riwayat_model(a, pemakaian):
    riwayat = pemakaian.get(a.get("sesi"), {}).get("riwayat", {})
    return [{"name": nama_penjawab(model, model_diminta(a)), "requests": jumlah, "outputTokens": token,
             "outside": luar_rantai(model, model_diminta(a))}
            for model, (jumlah, token) in riwayat.items()]


def bukti_kartu(repo, utama, browser):
    def git(*args):
        try:
            p = subprocess.run(["git", "-C", str(repo), *args], capture_output=True,
                               text=True, timeout=3)
            return p.stdout.strip() if p.returncode == 0 else ""
        except (OSError, subprocess.SubprocessError):
            return ""

    def kepala_cabang(cabang, _worktree):
        return (git("rev-parse", "-q", "--verify", "refs/heads/" + cabang)
                or git("rev-parse", "-q", "--verify", "refs/remotes/origin/" + cabang))

    @lru_cache(maxsize=128)
    def termasuk(sha, kepala):
        return bool(kepala) and git("rev-list", "--count", f"{kepala}..{sha}") == "0"

    def pilih_main(gabung, riwayat):
        return terminal.ci_main_gabungan(
            gabung, riwayat, termasuk=termasuk, browser=browser,
            perubahan=lambda sha: git("diff", "--name-only", "-z", "--no-renames", sha + "^1", sha, "--"),
        )

    log = [baris.split(" ", 1) for baris in git(
        "log", "--first-parent", "-n", "400", "--format=%H %s", "origin/main").splitlines() if " " in baris]
    return dict(git=git, log=log, kepala_cabang=kepala_cabang, leluhur=termasuk, pilih_main=pilih_main,
                main=[r for r in utama if r.get("workflowName") == "CI"],
                migrasi=[r for r in utama if r.get("workflowName") == "Migrasi ssn-staging"])


def tahap_kartu(kode, penugasan, agent, bukti, ci, ok, prod):
    status = {"working": "kerja", "asking": "tanya", "waitingCI": "selesai", "stopped": "diam"}[agent["status"]]

    def ci_cabang(_cabang, sha):
        if ci and ci.get("headSha") == sha:
            return ci["simbol"], None
        return "–", None

    lokal = bukti | dict(agent=(status, penugasan.get("mulai")), ci=ci_cabang)
    _, _, _, detail = terminal.status_tugas({"kode": kode}, {kode: penugasan}, {}, 0,
                                            ok=ok, prod=prod, lokal=lokal)
    tahap = {TAHAP[nama]: SIMBOL[simbol] for nama, (simbol, _) in detail["tahap"].items()}
    return tahap, detail["pemberitahuan"]


def perkiraan_agent(agent, mulai, kini, ci):
    if agent["status"] == "waitingCI" and ci and agent["stages"].get("ci") == "running" and ci["status"] == "running":
        selesai = waktu(ci.get("estimateAt"))
        if selesai and selesai > kini:
            return {"kind": "ci", "at": waktu_json(selesai)}
    progress = agent["progress"]
    if agent["status"] != "working" or not progress or type(mulai) not in (int, float):
        return None
    dicatat = waktu(progress.get("updatedAt"))
    if not dicatat or not timedelta(0) <= kini - dicatat <= timedelta(minutes=15):
        return None
    detik = dicatat.timestamp() - mulai
    persen = progress.get("percent")
    if detik < 600 or type(persen) is not int or not 20 <= persen <= 90:
        return None
    selesai = dicatat + timedelta(seconds=detik * (100 - persen) / persen)
    if selesai > kini:
        return {"kind": "agent", "at": waktu_json(selesai)}
    return None


def lokal(repo, alat, progres, kini, runs, utama=(), *, browser=None, pemakaian=None):
    papan = json_lokal(alat / "papan.json", None)
    agen = json_lokal(alat / "agents.json", None)
    sumber_hilang = [nama for nama, tersedia in (
        ("papan.json", isinstance(papan, dict)), ("agents.json", isinstance(agen, list))
    ) if not tersedia]
    papan = papan if isinstance(papan, dict) else {}
    cards = {}
    for jenis in ("todo", "blocked", "prod"):
        for item in entri(papan.get(jenis)):
            kode = item.get("kode")
            if isinstance(kode, str) and KODE_PAPAN.fullmatch(kode):
                cards[kode.lower()] = (jenis, item)
    dikenal = {k: v["kode"] for k, (_, v) in cards.items()}
    brief_dir = repo / "docs/brief"
    for path in [*brief_dir.glob("P*.md"), *brief_dir.glob("bug/BUG-*.md")]:
        if kode := kode_tugas(path.name, dikenal):
            dikenal.setdefault(kode.lower(), kode)

    alat_agen = agen_terdaftar(entri(agen))
    try:
        proses = subprocess.run(["ps", "-ww", "-ax", "-o", "command="], capture_output=True,
                                text=True, check=True, timeout=2).stdout
    except (OSError, subprocess.SubprocessError):
        proses = ""
    ok = json_lokal(alat / "tugas-ok.json", [])
    ok = {k.lower() for k in ok if isinstance(k, str)} if isinstance(ok, list) else set()
    prod = {k: item for k, (jenis, item) in cards.items() if jenis == "prod"}
    epics = metadata_epic(papan)
    bukti = bukti_kartu(repo, utama, browser or (lambda r: r.get("browser"))) if alat_agen else None
    agents = []
    for id_agen in nama_slot_panel(alat_agen, 6):
        n = id_agen[2:]
        a = alat_agen.get(id_agen, {})
        cabang = cabang_aman(a.get("cabang"))
        kode = None if a.get("judul") == "Siaga" else (
            kode_tugas(a.get("brief"), dikenal) or kode_tugas(cabang, dikenal)
        )
        ci = runs.get(cabang) if kode else None
        status = "idle"
        laporan_at = None
        if kode:
            status = "stopped"
            sesi = a.get("sesi")
            if isinstance(sesi, str) and re.fullmatch(r"[a-f\d-]{20,64}", sesi, re.I) and pantau_agent.berjalan(a, proses):
                status = "working"
            else:
                laporan = progres / f"laporan-C{n}.txt"
                try:
                    mulai = a.get("mulai")
                    if type(mulai) in (int, float):
                        with laporan.open(encoding="utf-8", errors="replace") as berkas:
                            diubah = os.fstat(berkas.fileno()).st_mtime
                            if 0 < mulai <= diubah:
                                laporan_at = diubah
                                if hasil_bertanya(berkas.read(8192)):
                                    status = "asking"
                except OSError:
                    pass
                if status == "stopped" and ci and ci["status"] in ("running", "queued"):
                    status = "waitingCI"
        agent = {"code": id_agen, "task": kode, "title": teks(a.get("judul")) if kode else None,
                 "branch": cabang if kode else None, "status": status,
                 "progress": None, "stale": False,
                 "ci": {k: ci[k] for k in ("status", "run", "duration")} if ci else None}
        if a:
            agent["model"] = model_agent(a, pemakaian if kode else None)
        if kode and pemakaian:
            agent["modelHistory"] = riwayat_model(a, pemakaian)
        if a.get("prioritas") == "Alat PM":
            agent["priority"] = "Alat PM"
        if kode:
            item = cards.get(kode.lower(), (None, {}))[1]
            tahap, pesan = tahap_kartu(kode, a, agent, bukti, ci, ok, prod)
            agent.update(modul=teks(item.get("modul")),
                         epic=epics.get(kode.lower(), ""), stages=tahap, notice=pesan)
            if tahap["agent"] == "pass" and status == "stopped":
                agent["status"] = status = "done"
            if status == "done" and tahap["main"] == "pending":
                tahan = tertahan_kartu(item.get("tertahan"))
                if tahan:
                    agent["held"] = tahan
            p, dicatat = terminal.baca_progres(progres / f"C{n}.json", a.get("mulai"))
            if p is not None:
                update = datetime.fromtimestamp(dicatat, timezone.utc)
                persen = p.get("persen")
                langkah = p.get("langkah")
                agent["progress"] = {
                    "percent": max(0, min(100, persen)) if type(persen) is int else None,
                    "step": langkah if isinstance(langkah, str) and re.fullmatch(r"\d{1,3}/\d{1,3}", langkah) else None,
                    "now": teks(p.get("sekarang")),
                    "updatedAt": waktu_json(update),
                }
                agent["stale"] = status not in ("working", "done") and kini - update > timedelta(minutes=30)
            if status == "done" and pesan in ("review", "ci_start"):
                mulai = a.get("mulai")
                selesai_ci = waktu(ci.get("completedAt")) if ci else None
                batas = kini.timestamp()
                awal = mulai if type(mulai) in (int, float) and 0 < mulai <= batas else None
                gerakan = [t for t in (dicatat, laporan_at, selesai_ci.timestamp() if selesai_ci else None)
                           if t is not None and (awal or 0) <= t <= batas]
                terakhir = max(gerakan, default=awal)
                if terakhir is not None:
                    agent["quietMinutes"] = math.ceil((batas - terakhir) / 60)
            agent["estimate"] = perkiraan_agent(agent, a.get("mulai"), kini, ci)
        agents.append(agent)

    # Kartu yang sudah digabung dapat menunggu Owner walau penugasannya sudah dilepas.
    # Papan mencatat persetujuan Staging di berkas terpisah, seperti panel terminal.
    staging = tuple(sorted({r["headSha"] for r in utama if r.get("conclusion") == "success"
                             and r.get("workflowName") == "Migrasi ssn-staging"
                             and isinstance(r.get("headSha"), str) and re.fullmatch(r"[0-9a-f]{40}", r["headSha"])}))
    utama_sha = frozenset(r["headSha"] for r in utama if isinstance(r.get("headSha"), str))
    status_utama = menunggu_utama(repo, frozenset(cards), frozenset(ok), staging, utama_sha)

    agent_tugas = {a["task"].lower(): a for a in agents if a["task"]}
    dependensi = {key: dependensi_tugas(item.get("menunggu_tugas")) for key, (_, item) in cards.items()}
    diperlukan = {kode.lower() for daftar in dependensi.values() for kode in daftar}
    gabung = dependensi_tergabung(repo, diperlukan, dikenal, prod, alat_agen, agents, sumber_hilang)
    belum_gabung = {key: [kode for kode in daftar if kode.lower() not in gabung]
                    for key, daftar in dependensi.items()}
    siap = (item for key, (jenis, item) in cards.items() if jenis == "todo" and not belum_gabung[key]
            and item.get("tunggu_aba") is not True and item.get("tahan_public") is not True
            and not teks(item.get("judul")).startswith("⏸"))
    nomor_antre = {item["kode"].lower(): (n, waktu_json(datetime.fromtimestamp(sejak, WIB)))
                   for n, (item, sejak) in enumerate(terminal.antrean_agent(siap, set(agent_tugas), ok), 1)}
    tugas = []
    for key, (jenis, item) in cards.items():
        kode = item["kode"]
        a = agent_tugas.get(key)
        judul = teks(item.get("judul"), kode)
        giliran = PERAN.get(str(item.get("giliran", "")).lower())
        ditahan = judul.startswith("⏸") or item.get("tunggu_aba") is True or item.get("tahan_public") is True
        perhatian = None
        bug_backlog = item.get("jenis") == "bug" and not a and not item.get("antre_sejak") and item.get("urgent") is not True
        if jenis == "prod":
            status = "done" if item.get("dites") is True else "owner"
            tunggu = "Owner · Uji Prod" if status == "owner" else None
        elif jenis == "blocked":
            status, tunggu = "blocked", giliran or "Orchestrator"
        elif ditahan:
            status, tunggu = "held", "Menunggu LOCK Owner"
        elif a and a["status"] in ("working", "waitingCI"):
            status = "active"
            tunggu = "CI cabang" if a["status"] == "waitingCI" else giliran or "Agent"
        elif a and a.get("notice") == "review":
            status, tunggu = "pm", "Orchestrator · Tinjau dan gabungkan"
        elif belum_gabung[key] and not bug_backlog:
            status, tunggu = "waiting", pesan_dependensi(belum_gabung[key])
        elif item.get("urgent") is True:
            status, tunggu = "urgent", giliran or "Orchestrator"
        elif key in nomor_antre:
            status, tunggu = "todo", None
        elif perhatian_ci := status_utama.get(key):
            status, perhatian = "owner", perhatian_ci
            tunggu = "Owner · Uji Staging" if perhatian == "staging" else "CI · main hijau"
        elif giliran == "Owner":
            status, tunggu, perhatian = "owner", "Owner · Uji Staging", "staging"
        elif bug_backlog:
            status, tunggu = "backlog", None
        else:
            status = "todo"
            tunggu = "Orchestrator · Jawab pertanyaan" if a and a["status"] == "asking" else giliran or "Orchestrator"
        antre = {}
        if jenis == "todo" and not a and key not in ok and status in STATUS_ANTRE:
            sejak = tanggal_antre(item.get("antre_sejak"))
            lock = tanggal_antre(item.get("lock_sejak")) or sejak
            antre = {"queueStatus": STATUS_ANTRE[status], "queueSince": waktu_json(sejak),
                     "lockedSince": waktu_json(lock) if status != "held" else None}
        tanggal = item.get("tanggal")
        tugas.append({**antre, "code": kode, "title": judul.removeprefix("⏸").strip(), "status": status,
                      "wait": tunggu, "attention": perhatian,
                      "modul": teks(item.get("modul")), "epic": epics.get(key, ""),
                      "urgent": item.get("urgent") is True,
                      "queueRank": nomor_antre[key][0] if key in nomor_antre else None,
                      "queuedSince": nomor_antre[key][1] if key in nomor_antre else None,
                      "doneAt": tanggal if isinstance(tanggal, str) and re.fullmatch(r"\d{4}-\d{2}-\d{2}", tanggal) else ""})

    tugas = urut_tugas(tugas + baca_backlog(repo / "docs/backlog.md", sumber_hilang))
    judul_tugas = {k: teks(card.get("judul"), card["kode"]).removeprefix("⏸").strip()
                   for k, (_, card) in cards.items()}
    for a in agents:
        if a["task"] and a["title"]:
            judul_tugas.setdefault(a["task"].lower(), a["title"])
    return tugas, agents, sumber_hilang, judul_tugas


def urut_tugas(tugas):
    belum = sorted((t for t in tugas if t["status"] != "done"),
                   key=lambda t: (URUTAN.index(t["status"]), t.get("queueRank") or math.inf))
    done = sorted((t for t in tugas if t["status"] == "done"), key=lambda t: t.get("doneAt", ""), reverse=True)
    return belum + done[:5]


STATUS_ANTRE = {"todo": "ready", "urgent": "ready", "waiting": "waiting", "held": "draft"}
URUTAN_ANTRE = ("ready", "waiting", "draft")


def tanggal_antre(nilai):
    if not isinstance(nilai, str):
        return None
    try:
        hasil = terminal.waktu(nilai)
    except ValueError:
        return None
    return hasil if hasil.tzinfo else hasil.replace(tzinfo=WIB)


def antrean(tugas):
    return sorted((t for t in tugas if t.get("queueStatus")), key=lambda t: (
        URUTAN_ANTRE.index(t["queueStatus"]), not t.get("urgent"),
        (waktu(t.get("queueSince")) or datetime.max.replace(tzinfo=timezone.utc)),
    ))


def perhatikan(tugas, agents):
    return {"tasks": [t["code"] for t in tugas if t["status"] == "owner"],
            "staging": [t["code"] for t in tugas if t.get("attention") == "staging"],
            "main": [t["code"] for t in tugas if t.get("attention") == "main"],
            "review": [t["code"] for t in tugas if t["status"] == "pm"],
            "questions": sum(a["status"] == "asking" for a in agents)}


class GitHubGagal(Exception):
    pass


def github(*args):
    try:
        hasil = subprocess.run(["gh", *args], capture_output=True, text=True, timeout=12,
                               env={**os.environ, "GH_PROMPT_DISABLED": "1"})
    except FileNotFoundError:
        raise GitHubGagal("hilang") from None
    except (OSError, subprocess.SubprocessError):
        raise GitHubGagal("gagal") from None
    if hasil.returncode:
        galat = hasil.stderr.lower()
        if "rate limit" in galat or "http 429" in galat:
            raise GitHubGagal("limit")
        if "gh auth login" in galat or "http 401" in galat or "bad credentials" in galat:
            raise GitHubGagal("login")
        raise GitHubGagal("gagal")
    try:
        return json.loads(hasil.stdout)
    except ValueError:
        raise GitHubGagal("gagal") from None


def repo_github(repo):
    try:
        remote = subprocess.run(["git", "-C", str(repo), "remote", "get-url", "origin"],
                                capture_output=True, text=True, check=True, timeout=3).stdout.strip()
    except (OSError, subprocess.SubprocessError):
        raise GitHubGagal("remote") from None
    m = re.fullmatch(r"(?:https://(?:[^/@]+@)?github\.com/|(?:ssh://)?git@github\.com[:/])"
                     r"([\w.-]+/[\w.-]+?)(?:\.git)?/?", remote)
    if not m:
        raise GitHubGagal("remote")
    return m[1]


def hasil_ci(status, kesimpulan):
    if status == "in_progress":
        return "running"
    if status != "completed":
        return "queued"
    if kesimpulan == "success":
        return "pass"
    if kesimpulan in ("cancelled", "skipped"):
        return kesimpulan
    return "fail" if kesimpulan in ("failure", "timed_out", "action_required", "startup_failure") else "neutral"


def perkiraan_ci(run, runs, kini):
    mulai = waktu(run.get("startedAt"))
    if run.get("status") != "in_progress" or run.get("attempt") != 1 or not mulai or mulai > kini:
        return None
    durasi = []
    for lama in runs:
        cabang = lama.get("headBranch") or ""
        if (lama.get("workflowName") != "CI" or not cabang.startswith("codex/") or
                lama.get("conclusion") != "success" or lama.get("attempt") != 1):
            continue
        awal, akhir = waktu(lama.get("startedAt")), waktu(lama.get("updatedAt"))
        if awal and akhir and kini - JENDELA <= akhir < mulai and awal < akhir:
            durasi.append(akhir - awal)
        if len(durasi) == 15:
            break
    if len(durasi) >= 5:
        selesai = mulai + median(durasi)
        if selesai > kini:
            return waktu_json(selesai)
    return None


def info_run(run, kini, sejarah=()):
    mulai = waktu(run.get("startedAt"))
    status = hasil_ci(run.get("status"), run.get("conclusion"))
    akhir = waktu(run.get("updatedAt")) if status not in ("running", "queued") else kini
    return {"status": status, "run": run["databaseId"],
            "duration": menit(akhir - mulai) if mulai and akhir and status != "queued" else None,
            "headSha": run.get("headSha"), "simbol": terminal.simbol_run(run),
            "estimateAt": perkiraan_ci(run, sejarah, kini),
            "completedAt": waktu_json(akhir) if run.get("status") == "completed" else None}


def menit(selisih):
    return max(0, selisih.total_seconds() / 60)


class SumberGitHub:
    kolom = "attempt,conclusion,createdAt,databaseId,displayTitle,headBranch,headSha,startedAt,status,updatedAt,workflowName"

    def __init__(self, repo):
        self.repo = repo
        self.selesai = {}

    def ambil(self, kini, cabang_agent):
        repo = repo_github(self.repo)
        cutoff = kini - JENDELA
        perintah = ("run", "list", "-R", repo, "--json", self.kolom)
        baru = github(*perintah, "--limit", "1000", "--created", ">=" + waktu_json(cutoff))
        # Tambahkan run lama yang masih berjalan atau diulang dalam jendela.
        terbaru = github(*perintah, "--limit", "40")
        if not isinstance(baru, list) or not isinstance(terbaru, list):
            raise GitHubGagal("gagal")
        runs = {}
        for r in entri(terbaru + baru):
            if type(r.get("databaseId")) is int:
                runs[r["databaseId"]] = r
        selesai, jobs, ci = {}, [], {}
        selesai_ci = {}
        hilang = []
        urut = sorted(runs.items(), key=lambda item: item[1].get("createdAt") or "", reverse=True)
        sejarah = [r for _, r in urut]
        for rid, r in urut:
            cabang = cabang_aman(r.get("headBranch"))
            if r.get("workflowName") == "CI":
                if cabang not in ci:
                    ci[cabang] = info_run(r, kini, sejarah)
                if r.get("status") == "completed" and (akhir := waktu(r.get("updatedAt"))):
                    selesai_ci[cabang] = max(akhir, selesai_ci.get(cabang, akhir))
            if r.get("status") == "completed" and (waktu(r.get("updatedAt")) or cutoff) < cutoff:
                continue
            kunci = rid, r.get("attempt"), r.get("updatedAt")
            items = self.selesai.get(kunci)
            if items is None:
                hilang.append((kunci, r, cabang))
            else:
                selesai[kunci] = items
                job_rows, browser = items
                if r.get("attempt") == 1:
                    r["browser"] = browser
                jobs.extend(job_rows)
        if hilang:
            with ThreadPoolExecutor(max_workers=4) as pelaksana:
                permintaan = [pelaksana.submit(ambil_job, repo, run, cabang) for _, run, cabang in hilang]
                try:
                    for (kunci, run, _), hasil in zip(hilang, permintaan):
                        items = hasil.result()
                        job_rows, browser = items
                        if run.get("attempt") == 1:
                            run["browser"] = browser
                        if run.get("status") == "completed":
                            selesai[kunci] = items
                        jobs.extend(job_rows)
                except GitHubGagal:
                    for hasil in permintaan:
                        hasil.cancel()
                    raise
        for nama in sorted(set(cabang_agent) - ci.keys() - {"–"}):
            cadangan = github(*perintah, "--limit", "1", "--branch", nama, "--workflow", "CI")
            for run in entri(cadangan):
                if type(run.get("databaseId")) is int:
                    ci[nama] = info_run(run, kini, sejarah)
        for cabang, akhir in selesai_ci.items():
            ci[cabang]["completedAt"] = waktu_json(akhir)
        self.selesai = selesai
        return jobs, ci, [r for r in sorted(runs.values(), key=lambda r: r.get("createdAt") or "", reverse=True)
                          if r.get("headBranch") == "main"]



    def bukti_browser(self, run):
        if "browser" in run:
            return run["browser"]
        rid, percobaan = run.get("databaseId"), run.get("attempt")
        if type(rid) is not int or type(percobaan) is not int or run.get("status") != "completed":
            return None
        try:
            return self.browser_per_percobaan(rid, percobaan)
        except GitHubGagal:
            return None

    @lru_cache(maxsize=128)
    def browser_per_percobaan(self, run, percobaan):
        data = github("run", "view", str(run), "-R", repo_github(self.repo),
                      "--attempt", str(percobaan), "--json", "jobs")
        jobs = entri(data.get("jobs")) if isinstance(data, dict) else []
        return terminal.browser_dijalankan(jobs) if jobs else None


def ambil_job(repo, run, cabang):
    rid = run["databaseId"]
    halaman = github("api", f"repos/{repo}/actions/runs/{rid}/jobs?filter=all&per_page=100",
                     "--paginate", "--slurp")
    if not isinstance(halaman, list) or not halaman or any(
        not isinstance(h, dict) or not isinstance(h.get("jobs"), list) for h in halaman
    ):
        raise GitHubGagal("gagal")
    jobs = [j for h in halaman for j in entri(h["jobs"])]
    return [job for j in jobs if (job := info_job(j, run, cabang))], terminal.browser_dijalankan(jobs)

def info_job(job, run, cabang):
    labels = job.get("labels")
    if isinstance(labels, list) and any(isinstance(label, str) and (
        label.lower() == "self-hosted" or label.lower().startswith(("macos", "windows"))
    ) for label in labels):
        return None
    mulai = waktu(job.get("started_at"))
    status = hasil_ci(job.get("status"), job.get("conclusion"))
    akhir = waktu(job.get("completed_at"))
    if not mulai or status == "queued" or (status != "running" and not akhir):
        return None
    antre = waktu(job.get("created_at")) or waktu(run.get("createdAt"))
    kode = KODE.search(run.get("displayTitle") or "") if isinstance(run.get("displayTitle"), str) else None
    return {"id": job.get("id", 0), "start": mulai, "end": akhir, "status": status,
            "name": teks(job.get("name"), "Job GitHub"), "branch": cabang, "run": run["databaseId"],
            "task": kode[0] if kode else None, "wait": menit(mulai - antre) if antre else None}


def lajur(jobs, kini, tugas, agents):
    cutoff = kini - JENDELA
    slots = [None] * SLOT
    hasil = []
    akhir_event = []
    for job in sorted(jobs, key=lambda j: (j["start"], str(j["id"]))):
        mulai = job["start"]
        akhir = job["end"] or kini
        if akhir <= cutoff or mulai > kini or akhir < mulai:
            continue
        index = next((i for i, selesai in enumerate(slots) if selesai is None or selesai <= mulai), None)
        if index is not None:
            slots[index] = (datetime.max.replace(tzinfo=timezone.utc) if job["status"] == "running" else akhir)
        awal_jendela = max(cutoff, mulai)
        akhir_jendela = min(kini, akhir)
        if akhir_jendela > awal_jendela:
            akhir_event.extend(((awal_jendela, 1), (akhir_jendela, -1)))
        kode = next((a["task"] for a in agents if a["task"] and a["branch"] == job["branch"]), None)
        if not kode:
            kode = kode_tugas(job["branch"], {}) or job["task"]
        judul = tugas.get((kode or "").lower())
        identitas = f"{kode} {judul}" if kode and judul else kode or (
            "Cabang utama" if job["branch"] == "main" else "Tugas belum terhubung"
        )
        hasil.append({k: job[k] for k in ("name", "status", "run", "branch", "wait")} | {
            "taskTitle": identitas, "slot": f"{index + 1:02}" if index is not None else "–",
            "start": waktu_json(mulai), "end": waktu_json(akhir),
            "duration": menit(akhir - mulai), "startMinute": menit(awal_jendela - cutoff),
            "windowDuration": menit(akhir_jendela - awal_jendela),
        })
    peak = aktif = 0
    for _, perubahan in sorted(akhir_event):
        aktif += perubahan
        peak = max(peak, aktif)
    dipakai = sum(j["status"] == "running" and j["slot"] != "–" for j in hasil)
    ringkasan = {"peak": max(peak, dipakai), "occupied": dipakai,
                 "minutes": sum(j["windowDuration"] for j in hasil),
                 "failed": sum(j["status"] == "fail" for j in hasil)}
    return hasil, ringkasan


DOKUMEN_GITHUB = "https://github.com/iebtek/ssn-platform/blob/"
BRIEF_BERSAMA = {
    "P35": "docs/brief/P35-P38-aturan-bersama.md",
    "P37": "docs/brief/P35-P38-aturan-bersama.md",
    "P38": "docs/brief/P35-P38-aturan-bersama.md",
    "P46": "docs/brief/P46-P60-aturan-bersama.md",
}


def indeks_dokumen(revisi, pohon):
    hasil = {}
    for entri_git in pohon.split("\0"):
        metadata, _, path = entri_git.partition("\t")
        if not metadata.startswith(("100644 blob ", "100755 blob ")):
            continue
        laporan = re.fullmatch(r"docs/modul/[a-z0-9-]+/(DEV|QA)-((?:P[0-9][a-z0-9]*(?:-\d+)?|BUG-\d+))\.md", path, re.I)
        if laporan:
            jenis, kode = laporan.groups()
            hasil.setdefault(kode.upper(), {}).setdefault(jenis.lower(), []).append(path)
            continue
        if not re.fullmatch(r"docs/brief/(?:P[0-9][A-Za-z0-9-]+|bug/BUG-[0-9][A-Za-z0-9-]*)\.md", path):
            continue
        kode = kode_tugas(path, {})
        if kode and kode not in BRIEF_BERSAMA:
            hasil.setdefault(kode, {}).setdefault("brief", []).append(path)
        for kode, brief in BRIEF_BERSAMA.items():
            if path == brief:
                hasil.setdefault(kode, {})["brief"] = [path]
    return {kode.lower(): {jenis: DOKUMEN_GITHUB + revisi + "/" + path[0]
                           for jenis, path in doks.items() if len(path) == 1}
            for kode, doks in hasil.items()}


def dokumen_terverifikasi(repo):
    def git(*args):
        return subprocess.run(["git", "-C", str(repo), *args], capture_output=True,
                              check=True, text=True, timeout=3, stdin=subprocess.DEVNULL).stdout
    try:
        revisi = git("rev-parse", "--verify", "refs/remotes/origin/main^{commit}").strip()
        if re.fullmatch(r"[0-9a-f]{40}", revisi):
            pohon = git("ls-tree", "-rz", revisi, "--", "docs/brief", "docs/modul")
            return indeks_dokumen(revisi, pohon)
    except (OSError, subprocess.SubprocessError, UnicodeError):
        pass
    return {}


def ringkasan_model(status):
    judul, isi = model_orchestrator.pesan(status)
    return {"state": status["state"], "title": judul, "body": isi}


def simulasi_model(kini):
    fallback = (kini - timedelta(minutes=12)).isoformat()
    pulih = (kini + timedelta(minutes=32)).isoformat()
    kembali = (kini - timedelta(minutes=2)).isoformat()
    return {state: ringkasan_model({"state": state, **waktu_model})
            for state, waktu_model in (
                ("backup", {"confirmedAt": fallback, "quotaResetAt": pulih, "fallbackModel": "sol"}),
                ("pending", {"confirmedAt": fallback, "fallbackModel": "sol"}),
                ("recovered", {"confirmedAt": kembali}),
            )}


class Sumber:
    def __init__(self, repo, alat, progres):
        self.repo = repo
        self.alat = alat
        self.progres = progres
        self.gh = SumberGitHub(repo)
        self.lock = threading.Lock()
        self.kedaluwarsa = 0
        self.jobs, self.ci, self.utama = [], {}, []
        self.pembaruan = None
        self.galat = None
        self.model = ringkasan_model({"state": "unknown"})
        self.documents = {}
        self.pemakaian = {}

    def snapshot(self):
        with self.lock:
            kini = datetime.now(timezone.utc)
            if time.monotonic() >= self.kedaluwarsa:
                agents = entri(json_lokal(self.alat / "agents.json", []))
                cabang = [cabang_aman(a.get("cabang")) for a in agents if a.get("judul") != "Siaga"]
                try:
                    self.jobs, self.ci, self.utama = self.gh.ambil(kini, cabang)
                    kini = datetime.now(timezone.utc)
                    self.pembaruan, self.galat = kini, None
                except GitHubGagal as exc:
                    self.galat = PESAN_GH[exc.args[0]]
                self.model = ringkasan_model(model_orchestrator.status_model(self.alat))
                self.pemakaian = model_orchestrator.status_worker(agents)
                self.documents = dokumen_terverifikasi(self.repo)
                self.kedaluwarsa = time.monotonic() + 45
            tugas, agents, hilang, judul_tugas = lokal(
                self.repo, self.alat, self.progres, kini, self.ci, self.utama, browser=self.gh.bukti_browser,
                pemakaian=self.pemakaian,
            )
            if self.galat:
                for agent in agents:
                    if (agent.get("estimate") or {}).get("kind") == "ci":
                        agent["estimate"] = None
            akhir_ci = self.pembaruan if self.galat and self.pembaruan else kini
            jobs, stats = lajur(self.jobs, akhir_ci, judul_tugas, agents)
            pesan = [self.galat] if self.galat else []
            if hilang:
                pesan.append("Berkas lokal belum tersedia atau tidak bisa dibaca: " + ", ".join(hilang) + ".")
            return {"asOf": waktu_json(akhir_ci), "updatedAt": waktu_json(self.pembaruan),
                    "checkpoint": checkpoint(self.progres, kini),
                    "example": False, "error": " ".join(pesan), "slotCount": SLOT,
                    "tasks": tugas, "queue": antrean(tugas), "agents": agents, "jobs": jobs, "stats": stats,
                    "attention": perhatikan(tugas, agents), "model": self.model,
                    "documents": {t["code"].lower(): self.documents[t["code"].lower()]
                                  for t in tugas if t["code"] and t["code"].lower() in self.documents}}



def snapshot_contoh():
    data = json.loads((ASET / "contoh.json").read_text(encoding="utf-8"))
    kini = waktu(data["asOf"])
    tasks = urut_tugas(data["tasks"])
    agents = data["agents"]
    mentah = [j | {"start": waktu(j["start"]), "end": waktu(j["end"])} for j in data["jobs"]]
    jobs, stats = lajur(mentah, kini, {t["code"].lower(): t["title"] for t in tasks if t["code"]}, agents)
    return {"asOf": data["asOf"], "updatedAt": None, "checkpoint": data["checkpoint"],
            "example": True, "error": "", "slotCount": SLOT,
            "tasks": tasks, "queue": antrean(tasks), "agents": agents, "jobs": jobs, "stats": stats, "attention": perhatikan(tasks, agents),
            "modelExamples": simulasi_model(kini), "documents": dokumen_terverifikasi(lokasi_bawaan()[0])}


def lokasi_bawaan():
    folder = ASET.parent
    if folder.name == "referensi-papan-tugas" and folder.parent.name == "brief":
        repo = folder.parents[2]
        utama = repo.parents[1] if repo.parent.name == ".worktrees" else repo
        return repo, utama.parent / "alat-pm"
    return folder.parent / "ssn-platform", folder



def pid_panel(port):
    try:
        conn = HTTPConnection(ALAMAT, port, timeout=.2)
        conn.request("GET", "/status")
        with conn.getresponse() as respons:
            m = re.fullmatch(rb"ssn-web-runner-ci ([0-9]+)", respons.read(64))
            return int(m[1]) if respons.status == 200 and m else None
    except OSError:
        return None
    finally:
        conn.close()


def kelola(args):
    args.progres.mkdir(parents=True, exist_ok=True)
    catatan = args.progres / "web-runner-ci.json"
    with (args.progres / "web-runner-ci.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        data = json_lokal(catatan, {})
        port = data.get("port") if isinstance(data, dict) else None
        pid = data.get("pid") if isinstance(data, dict) else None
        hidup = type(port) is int and type(pid) is int and pid_panel(port) == pid
        if hidup:
            alamat = f"http://{ALAMAT}:{port}"
            if args.aksi == "berhenti":
                try:
                    os.killpg(pid, signal.SIGTERM)
                except ProcessLookupError:
                    pass
                for _ in range(50):
                    if pid_panel(port) != pid:
                        break
                    time.sleep(.1)
                else:
                    print(f"Panel masih berjalan di {alamat}.")
                    return 1
                catatan.unlink(missing_ok=True)
                print(f"Panel berhenti di {alamat}.")
            else:
                print(alamat)
            return 0
        if args.aksi != "mulai":
            catatan.unlink(missing_ok=True)
            print("Panel lokal sedang berhenti.")
            return int(args.aksi == "status")
        anak = subprocess.Popen(
            [sys.executable, "-B", str(Path(__file__).resolve()), "serve",
             "--port", str(args.port), "--repo", str(args.repo.resolve()),
             "--alat", str(args.alat.resolve()), "--progres", str(args.progres.resolve())]
            + (["--contoh"] if args.contoh else []),
            stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
            start_new_session=True,
        )
        for _ in range(50):
            if pid_panel(args.port) == anak.pid:
                sementara = catatan.with_suffix(".tmp")
                sementara.write_text(json.dumps({"port": args.port, "pid": anak.pid}), encoding="utf-8")
                sementara.replace(catatan)
                print(f"http://{ALAMAT}:{args.port}")
                return 0
            if anak.poll() is not None:
                break
            time.sleep(.1)
        if anak.poll() is None:
            os.killpg(anak.pid, signal.SIGTERM)
            anak.wait(timeout=5)
        print("Panel lokal gagal dimulai. Periksa port dan aset panel.")
        return 1


def main():
    repo, alat = lokasi_bawaan()
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("aksi", choices=("serve", "mulai", "berhenti", "status"), nargs="?", default="serve")
    parser.add_argument("--contoh", action="store_true")
    parser.add_argument("--port", type=int, default=PORT)
    parser.add_argument("--repo", type=Path, default=repo)
    parser.add_argument("--alat", type=Path, default=alat)
    parser.add_argument("--progres", type=Path, default=PROGRES)
    args = parser.parse_args()
    if not 1 <= args.port <= 65535:
        parser.error("Port harus antara 1 dan 65535.")
    if args.aksi != "serve":
        return kelola(args)
    sumber = Sumber(args.repo, args.alat, args.progres)
    if args.contoh:
        data = snapshot_contoh()

        def snapshot():
            return data
    else:
        snapshot = sumber.snapshot
    try:
        with server_panel(args.port, snapshot) as server:
            print(f"http://{ALAMAT}:{server.server_port}", flush=True)
            server.serve_forever()
    except KeyboardInterrupt:
        pass
    except (OSError, OverflowError):
        parser.exit(1, "Server panel tidak bisa dimulai. Periksa port lokal.\n")


if __name__ == "__main__":
    sys.exit(main())
