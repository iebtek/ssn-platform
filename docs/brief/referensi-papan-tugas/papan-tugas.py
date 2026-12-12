#!/usr/bin/env python3
"""Papan tugas SSN Platform. Jalankan di tab terminal tersendiri."""
import argparse
import collections
import concurrent.futures
import importlib.util
import json
import os
import re
import select
import shutil
import subprocess
import sys
import termios
import threading
import unicodedata
import time
import tty
from dataclasses import dataclass, field
from datetime import date, datetime
from http.client import HTTPConnection
from pathlib import Path

ALAT = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location("pantau_codex", ALAT / "pantau-codex.py")
panel = importlib.util.module_from_spec(spec)
spec.loader.exec_module(panel)
panel.BACA_JOB_MAIN = False

B, D, R = panel.B, panel.D, panel.R
OWN, PM, AGT, BLK, OKC, TO, SUB = [f"\033[38;5;{n}m" for n in (173, 110, 246, 167, 108, 179, 244)]
WARNA = {"Owner": OWN, "PM": PM, "Agent": AGT}
TAHAP = {"Agent": "Agt", "Push": "Psh", "CI": "CI", "Main": "Main", "Stg": "Stg"}
KOLOM = ("BACKLOG", "TO DO · minggu ini", "WIP", "BLOCKED", "STAG", "PROD/DONE")
FILTER = ("Semua", "CK", "Finance", "HRD", "Platform/Alat PM")
BULAN = "Jan Feb Mar Apr Mei Jun Jul Agu Sep Okt Nov Des".split()
KODE = panel.pantau_agent.KODE
CABANG = re.compile(r"^codex/[A-Za-z0-9][A-Za-z0-9._/-]*$")
MODUL = {
    "produksi-ck": "CK", "ck": "CK", "finance": "Finance", "hrd": "HRD",
    "platform": "Platform/Alat PM", "alat pm": "Platform/Alat PM",
    "platform/alat pm": "Platform/Alat PM", "semua": "Semua",
}
JEDA = 5
LABEL_MODUL = "\033[48;2;39;73;109;38;2;219;234;254m"
LABEL_EPIC = "\033[48;2;76;55;105;38;2;234;220;255m"



def alamat_runner_ci():
    catatan = Path("/tmp/ssn-pantau/web-runner-ci.json")
    try:
        status = json.loads(catatan.read_text(encoding="utf-8")) if catatan.is_file() else {}
        port = status.get("port", 6868) if isinstance(status, dict) else 6868
        if type(port) is not int or not 1 <= port <= 65535:
            return ""
        alamat = f"http://127.0.0.1:{port}"
        conn = HTTPConnection("127.0.0.1", port, timeout=.15)
        try:
            conn.request("GET", "/status")
            with conn.getresponse() as respons:
                return alamat if respons.status == 200 and re.fullmatch(rb"ssn-web-runner-ci [0-9]+", respons.read(64)) else ""
        finally:
            conn.close()
    except (OSError, ValueError):
        return ""


@dataclass
class Kartu:
    judul: str
    modul: str
    warna: str
    isi: list = field(default_factory=list)
    path: Path = None
    anggota: list = None
    epic: str = ""


def teks(nilai, cadangan=""):
    if not isinstance(nilai, str):
        return cadangan
    return "".join(c for c in nilai if c.isprintable()).strip()


def kecil(isi):
    return f"{D}{isi}{R}"


def modul(nilai):
    nama = teks(nilai, "Umum")
    return MODUL.get(nama.lower(), nama)


def tanggal(nilai):
    try:
        return date.fromisoformat(nilai)
    except (TypeError, ValueError):
        return None


def hari_singkat(hari):
    return f"{hari.day} {BULAN[hari.month - 1]}" if hari else "—"


def lama_kolom(mulai, sekarang):
    menit = max(0, int((sekarang - mulai) / 60))
    if menit >= 1440:
        return f"{menit // 1440} hari"
    if menit >= 60:
        return f"{menit // 60} jam {menit % 60} mnt"
    return f"{menit} mnt"


def baca_json(path, tipe, pesan, opsional=False):
    try:
        hasil = json.loads(path.read_text(encoding="utf-8"))
        if not isinstance(hasil, tipe):
            raise ValueError
        return hasil
    except FileNotFoundError:
        if not opsional:
            pesan.append(f"{path.name} belum ada")
    except (OSError, ValueError):
        pesan.append(f"{path.name} tidak bisa dibaca atau formatnya rusak")
    return tipe()


def butir_kode(daftar):
    if not isinstance(daftar, list):
        return {}
    return {b["kode"].lower(): b for b in daftar
            if isinstance(b, dict) and KODE.fullmatch(teks(b.get("kode")))}


def baca_backlog(path, pesan):
    hasil = []
    try:
        for baris in path.read_text(encoding="utf-8").splitlines():
            if not baris.startswith("|"):
                continue
            sel = re.split(r"(?<!\\)\|", baris.strip().strip("|"))
            if len(sel) != 5 or sel[2].strip().lower() not in ("ide", "bug"):
                continue
            judul, nama, jenis, dibuat, _ = (teks(s.replace(r"\|", "|")) for s in sel)
            isi = kecil(hari_singkat(tanggal(dibuat)))
            if jenis.lower() == "bug":
                isi += f"{D} · {R}{BLK}bug{R}"
            hasil.append(Kartu(judul, modul(nama), SUB, [isi], path))
    except (OSError, ValueError):
        pesan.append("backlog.md tidak bisa dibaca")
    return hasil


def git(repo, *args):
    try:
        return panel.sh("git", "-C", str(repo), *args)
    except (OSError, subprocess.SubprocessError):
        return ""


class Sumber:
    def __init__(self, repo, alat):
        self.repo = repo.resolve()
        self.alat = alat
        self.file_brief = {}
        self.terlihat = {}
        self.pesan = []
        panel.REPO = str(self.repo)
        self.cache = {}
        self.agents = []

    def briefs(self):
        hasil = {}
        # Brief yang belum ada di main bisa dibaca dari worktree aktif.
        basis = [self.repo]
        for a in self.agents:
            wt = (self.repo / teks(a.get("worktree"))).resolve()
            if wt.is_relative_to(self.repo) and wt not in basis:
                basis.append(wt)
        tersisa = {}
        for repo in basis:
            folder = repo / "docs/brief"
            paths = sorted(folder.glob("P*.md")) + sorted(folder.glob("bug/BUG-*.md"))
            for path in paths:
                if not (kode := panel.pantau_agent.kode_berkas_brief(path)):
                    continue
                try:
                    mtime = path.stat().st_mtime_ns
                    lama = self.file_brief.get(path)
                    if lama and lama[0] == mtime:
                        info = lama[1]
                    else:
                        konten = path.read_text(encoding="utf-8")
                        kepala = next((b.lstrip("# ").strip() for b in konten.splitlines() if b.startswith("# ")), path.stem)
                        judul = re.sub(r"^" + re.escape(kode) + r"(?:\s*[:—–-]\s*|\s+)", "", kepala, flags=re.I)
                        pola_modul = r"docs/modul/([\w-]+)/"
                        eksplisit = None
                        if kode.startswith("BUG-"):
                            pola_modul = r"(?:docs/|(?:\.\./)+)modul/([\w-]+)/"
                            eksplisit = re.search(r"\bModul +([^\n.]+)\.", konten)
                        hitung = collections.Counter(re.findall(pola_modul, konten))
                        nama_modul = modul(eksplisit[1].strip()) if eksplisit else (
                            modul(hitung.most_common(1)[0][0]) if hitung else "Umum"
                        )
                        info = dict(kode=kode, judul=teks(judul), modul=nama_modul, path=path)
                    tersisa[path] = (mtime, info)
                except (OSError, ValueError):
                    self.pesan.append(f"Brief {kode} tidak bisa dibaca")
                    continue
                hasil.setdefault(kode.lower(), info)
        self.file_brief = tersisa
        return hasil

    def baca(self):
        self.pesan = []
        papan = baca_json(self.alat / "papan.json", dict, self.pesan)
        self.tugas_ok = {
            x.lower(): x for x in baca_json(self.alat / "tugas-ok.json", list, self.pesan)
            if isinstance(x, str) and KODE.fullmatch(x)
        }
        self.agents = []
        for a in baca_json(self.alat / "agents.json", list, self.pesan):
            if (not isinstance(a, dict) or a.get("judul") == "Siaga"
                    or teks(a.get("agent")) not in panel.pantau_agent.AGEN.values()):
                continue
            cabang = git(self.repo / teks(a.get("worktree")), "branch", "--show-current")
            if CABANG.fullmatch(cabang):
                a = dict(a, cabang=cabang)
            self.agents.append(a)
        self.cache = baca_json(self.alat / "github-papan.json", dict, self.pesan, opsional=True)
        self.ringkasan = baca_json(self.alat / "status-agent-papan.json", dict, self.pesan, opsional=True)
        self.brief = self.briefs()
        dikenal = panel.pantau_agent.kode_tugas_papan(papan)
        dikenal.update((k, t["kode"]) for k, t in self.brief.items())
        self.agents = [dict(a, brief=kode) for a in self.agents
                       if (kode := panel.pantau_agent.kode_tugas_agent(a, dikenal))]
        log = git(self.repo, "log", "--first-parent", "origin/main", "-n", "400", "--format=%H %s")
        self.log = [baris.split(" ", 1) for baris in log.splitlines() if " " in baris]
        riwayat = self.cache.get("main")
        waktu_panel = self.ringkasan.get("waktu")
        try:
            waktu_cache = datetime.fromisoformat(self.cache.get("waktu", "")).timestamp()
        except (TypeError, ValueError):
            waktu_cache = 0
        if (type(waktu_panel) in (int, float) and waktu_panel >= waktu_cache
                and self.ringkasan.get("main")):
            riwayat = self.ringkasan["main"]
        self.main = [r for r in riwayat if isinstance(r, dict) and isinstance(r.get("headSha"), str)
                     and "status" in r and "conclusion" in r] if isinstance(riwayat, list) else None
        self.backlog = baca_backlog(self.repo / "docs/backlog.md", self.pesan)
        self.prod = butir_kode(papan.get("prod"))
        self.todo = butir_kode(papan.get("todo"))
        self.blocked = butir_kode(papan.get("blocked"))
        self.epic = {}
        daftar_epic = papan.get("epic")
        if isinstance(daftar_epic, dict):
            for nama, anggota in daftar_epic.items():
                if not (nama := teks(nama)) or not isinstance(anggota, list):
                    continue
                for kode in anggota:
                    if KODE.fullmatch(kode := teks(kode)):
                        self.epic.setdefault(kode.lower(), nama)
        self.kelompok = papan.get("kelompok", {})
        if any(k in papan and not isinstance(papan[k], list) for k in ("todo", "blocked", "prod")) or not isinstance(self.kelompok, dict):
            self.pesan.append("Format papan.json: gunakan daftar todo/blocked/prod dan objek kelompok")
            if not isinstance(self.kelompok, dict):
                self.kelompok = {}

    def info(self, kode, sumber=None):
        sumber = sumber or {}
        brief = self.brief.get(kode.lower(), {})
        return dict(kode=brief.get("kode", kode), judul=teks(sumber.get("judul"), brief.get("judul", "")),
                    modul=modul(sumber.get("modul", brief.get("modul", "Umum"))), path=brief.get("path"),
                    epic=self.epic.get(kode.lower(), ""))

    def info_rilis(self, kode):
        kunci = kode.lower()
        metadata = {}
        for daftar in (self.prod, self.blocked, self.todo):
            entri = daftar.get(kunci, {})
            for kolom in ("judul", "modul", "path"):
                if nilai := teks(entri.get(kolom)):
                    metadata.setdefault(kolom, nilai)
        info = self.info(kode, metadata)
        if not info["path"] and metadata.get("path"):
            info["path"] = self.repo / metadata["path"]
        return info

    def agent(self, a, sekarang, ps):
        identitas = (a["agent"], a["brief"].lower(), a.get("cabang"))
        awal = self.terlihat.setdefault(identitas, sekarang)
        aktif = panel.pantau_agent.berjalan(a, ps) if ps is not None and a.get("sesi") else None
        waktu = self.ringkasan.get("waktu", 0)
        if type(waktu) in (int, float) and 0 <= sekarang - waktu <= 30:
            daftar = self.ringkasan.get("agents", {})
            status = daftar.get(a["agent"], {}) if isinstance(daftar, dict) else {}
            if (isinstance(status, dict)
                    and status.get("cabang") == teks(a.get("cabang")).removeprefix("codex/").lower()
                    and (not status.get("brief") or status["brief"].lower() == a["brief"].lower())):
                mulai = status.get("mulai")
                kode = status.get("status")
                if kode != "kerja" or aktif is not False:
                    return kode, mulai if type(mulai) in (int, float) and 0 < mulai <= sekarang else awal
        if aktif is False:
            k = panel.keadaan_tercatat(a, ps)
            return (panel.status_agent(k)[1] if k else None), awal
        nama = a["agent"].replace("#", "")
        try:
            usia = sekarang - (Path(panel.PROGRES) / f"{nama}.json").stat().st_mtime
        except OSError:
            usia = 901
        return ("kerja" if -5 <= usia <= 900 else None), awal

    def ci(self, cabang, kepala):
        status = self.hasil_ci(cabang)
        if not kepala or status.get("sha") != kepala:
            return "–", None
        return {"success": "✅", "failure": "❌", "pending": "⏳"}.get(status.get("hasil"), "–"), None

    def hasil_ci(self, cabang):
        daftar = self.cache.get("ci", {})
        status = daftar.get(cabang, {}) if isinstance(daftar, dict) else {}
        return status if isinstance(status, dict) else {}

    def migrasi(self):
        daftar = self.cache.get("migrasi", [])
        if not isinstance(daftar, list):
            return []
        return [r for r in daftar if isinstance(r, dict) and re.fullmatch(r"[0-9a-f]{40}", teks(r.get("headSha")))
                and "status" in r and "conclusion" in r]

    def kolom(self, kini):
        hari = kini.date()
        aktif = {a["brief"].lower(): a for a in self.agents}
        ps = panel.proses_codex() if self.agents else None
        for kode, a in list(aktif.items()):
            siaga, beda = panel.agent_siaga(a, self.log, self.main or [], ps)
            if beda:
                self.pesan.append(f"⚠ {a['agent']} {beda}")
            if siaga:
                del aktif[kode]
        mulai = set()
        for kode, t in self.todo.items():
            a = aktif.get(kode, {})
            cabang = a.get("cabang") or "codex/" + kode
            if panel.commit_gabung(t["kode"], self.log) or panel.mulai_cabang(cabang, a):
                mulai.add(kode)
                aktif.setdefault(kode, dict(agent="—", brief=t["kode"], cabang=cabang, **{
                    k: t[k] for k in ("judul", "modul") if k in t
                }))
        rilis = dict(self.prod)
        if self.main:
            for kode in dict.fromkeys([*aktif, *self.todo, *self.blocked, *self.brief]):
                if kode not in rilis and (alat := panel.selesai_otomatis(self.info(kode)["kode"], self.log, self.main)):
                    rilis[kode] = alat
        peringatan = {k: catatan for k in rilis if (catatan := panel.status_berkas(
            k, self.log, self.main or [], rilis[k], todo=k in self.todo,
            prod=k in self.prod, blocked=k in self.blocked))}
        self.terlihat = {k: v for k, v in self.terlihat.items() if k[1] in aktif}
        backlog, todo, wip, blocked, stag, prod = list(self.backlog), [], [], [], [], []
        selesai = set(self.tugas_ok) | rilis.keys()
        pemegang = {a["agent"]: kode for kode, a in aktif.items() if a["agent"] != "—"}
        for kode, t in self.todo.items():
            if kode in selesai or kode in aktif or kode in self.blocked:
                continue
            info = self.info(t["kode"], t)
            sejak = tanggal(t.get("sejak"))
            usia = (hari - sejak).days if sejak else 0
            nama = teks(t.get("agent"), "—")
            if pemegang.get(nama, kode) != kode:
                nama = "—"
            isi = kecil(nama) + (f"{D} · {R}{TO}{usia} hari{R}" if usia > 7 else "")
            if t.get("jenis") == "bug":
                isi += f"{D} · {R}{BLK}bug{R}"
                if t.get("path"):
                    info["path"] = Path(t["path"])
            todo.append(kartu(info, TO if usia > 7 else PM, [isi]))
        for kode, t in self.blocked.items():
            if kode not in selesai:
                info = self.info(t["kode"], aktif.get(kode))
                usia = (hari - sejak).days if (sejak := tanggal(t.get("sejak"))) else None
                blocked.append(kartu_blocked(info, aktif.get(kode), teks(t.get("alasan"), "Alasan belum dicatat"),
                                             teks(t.get("giliran"), "PM"), f"{max(0, usia)} hari" if usia is not None else ""))
        for kode, a in aktif.items():
            if kode in selesai or kode in self.blocked:
                continue
            info = self.info(a["brief"], a)
            agen = {info["kode"]: a}
            lokal = dict(log=self.log, ci=self.ci, migrasi=self.migrasi(), agent=self.agent(a, kini.timestamp(), ps))
            lokal["main"] = self.main or []
            _, _, _, status = panel.status_tugas(info, agen, {}, 0, ok=self.tugas_ok, prod=rilis, lokal=lokal)
            usia = lama_kolom(status["mulai"], kini.timestamp())
            alasan = {"tanya": "Agent menunggu jawaban PM", "habis": "Limit Codex tercapai"}.get(status["agent"])
            ci = self.hasil_ci(a.get("cabang"))
            if not alasan and status["tahap"]["CI"][0] == "✗" and ci.get("dua_gagal") is True:
                alasan = "CI cabang gagal 2×"
            if alasan:
                blocked.append(kartu_blocked(info, a, alasan, "PM", usia))
                continue
            giliran = status["giliran"]
            tahap = [panel.cap(simbol, {"✓": OKC, "◐": TO, "✗": BLK}.get(simbol, D), nama)
                     for panjang, nama in TAHAP.items() for simbol, _ in [status["tahap"][panjang]]]
            isi = [meta(a), tahap, baris_giliran(giliran, usia)]
            if kode in peringatan:
                isi.append(kecil("⚠ " + peringatan[kode]))
            wip.append(kartu(info, WARNA[giliran], isi))
        menunggu = self.tugas_ok.keys() - rilis.keys()
        tergabung = set()
        for judul, anggota in self.kelompok.items():
            if not isinstance(anggota, list):
                continue
            anak = []
            for kode in anggota:
                if isinstance(kode, str) and kode.lower() in menunggu - tergabung:
                    tergabung.add(kode.lower())
                    anak.append(self.kartu_stag(kode.lower()))
            if anak:
                stag.append(Kartu(teks(judul), "", OKC, [kecil(f"{len(anak)} tugas · Enter=lihat")], anggota=anak))
        stag.extend(self.kartu_stag(kode) for kode in self.tugas_ok if kode in menunggu - tergabung)
        riwayat = []
        for t in sorted(rilis.values(), key=lambda entri: tanggal(entri.get("tanggal")) or date.min, reverse=True):
            info = self.info_rilis(t["kode"])
            kapan = tanggal(t.get("tanggal"))
            dites = t.get("dites") is True
            label = "Alat" if t.get("versi") == "alat" else f"Prod {teks(t.get('versi'))}".rstrip()
            isi = [kecil(f"{label} · {hari_singkat(kapan)}"),
                   f"{OKC}Done otomatis{R}" if t.get("otomatis") else
                   f"{OKC}Done{R}" if dites else f"{OWN}Prod · menunggu tes{R}"]
            if not dites:
                isi.append(baris_giliran("Owner"))
            if catatan := peringatan.get(t["kode"].lower()):
                isi.append(kecil("⚠ " + catatan))
            baris = kartu(info, OKC if dites else OWN, isi)
            riwayat.append(baris)
            if kapan and 0 <= (hari - kapan).days < 7:
                prod.append(baris)
        if peringatan:
            self.pesan.append(f"⚠ {len(peringatan)} catatan status berbeda")
        return [backlog, todo, wip, blocked, stag, prod], riwayat

    def kartu_stag(self, kode):
        info = self.info_rilis(self.tugas_ok[kode])
        return kartu(info, OKC, [kecil("OK · tunggu rilis")])


def meta(a):
    return kecil(a["agent"]) if a else ""


def baris_giliran(giliran, usia=""):
    return f"{WARNA.get(giliran, D)}Giliran: {giliran}{R}" + (f" {kecil('· ' + usia)}" if usia else "")


def kartu(info, warna, isi):
    judul = f"{info['kode']} {info['judul']}".strip()
    return Kartu(judul, info["modul"], warna, isi, info["path"], epic=info["epic"])


def kartu_blocked(info, a, alasan, giliran, usia):
    return kartu(info, BLK, [meta(a), alasan, baris_giliran(giliran, usia)])


def github(*args):
    hasil = subprocess.run(["gh", "api", "--method", "GET", *args], check=True, capture_output=True,
                           text=True, timeout=12, stdin=subprocess.DEVNULL)
    return json.loads(hasil.stdout)


def ambil_ci(cabang):
    endpoint = "repos/iebtek/ssn-platform/actions/workflows/ci.yml/runs"
    runs = github(endpoint, "-f", "branch=" + cabang, "-F", "per_page=10")["workflow_runs"]
    if not runs:
        return {}
    terbaru = runs[0]
    status = terbaru["conclusion"] if terbaru["status"] == "completed" else "pending"
    gagal_dua = False
    if status == "failure":
        percobaan = terbaru.get("run_attempt", 1)
        if percobaan > 1:
            run = terbaru["id"]
            sebelumnya = github(f"repos/iebtek/ssn-platform/actions/runs/{run}/attempts/{percobaan - 1}")
            gagal_dua = sebelumnya.get("conclusion") == "failure"
        else:
            lalu = next((r for r in runs[1:] if r.get("status") == "completed"
                         and r.get("conclusion") in ("success", "failure")), {})
            gagal_dua = lalu.get("conclusion") == "failure"
    return dict(sha=terbaru["head_sha"], hasil=status, dua_gagal=gagal_dua)


def ambil_migrasi():
    runs = github("repos/iebtek/ssn-platform/actions/workflows/staging.yml/runs",
                  "-f", "branch=main", "-F", "per_page=10")["workflow_runs"]
    return [dict(headSha=r["head_sha"], status=r["status"], conclusion=r["conclusion"]) for r in runs]


def ambil_ci_main():
    runs = github("repos/iebtek/ssn-platform/actions/workflows/ci.yml/runs",
                  "-f", "branch=main", "-F", "per_page=100")["workflow_runs"]
    riwayat = [dict(headSha=r["head_sha"], status=r["status"], conclusion=r["conclusion"],
                    databaseId=r["id"], attempt=r["run_attempt"])
               for r in runs if r.get("conclusion") not in ("skipped", "cancelled")]
    # Satu bukti sukses main juga mencakup semua commit gabungan yang lebih lama.
    for run in riwayat:
        browser = panel.bukti_browser(run, jaringan=True)
        if browser is not None:
            run["browser"] = browser
        if browser and run["conclusion"] == "success":
            break
    return riwayat


def perbarui_github(alat, cabang):
    # Satu cache utuh. Refresh gagal mempertahankan hasil sebelumnya.
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        migrasi = pool.submit(ambil_migrasi)
        main = pool.submit(ambil_ci_main)
        futures = {c: pool.submit(ambil_ci, c) for c in cabang}
        data = dict(waktu=datetime.now(panel.WIB).isoformat(), migrasi=migrasi.result(), main=main.result(),
                    ci={c: f.result() for c, f in futures.items()})
    path = alat / "github-papan.json"
    sementara = path.with_suffix(f".{os.getpid()}.tmp")
    try:
        sementara.write_text(json.dumps(data) + "\n", encoding="utf-8")
        sementara.replace(path)
    finally:
        sementara.unlink(missing_ok=True)


def lebar_karakter(c):
    if unicodedata.combining(c) or c in ("\ufe0f", "\u200d"):
        return 0
    return 2 if unicodedata.east_asian_width(c) in "WF" else 1


def pas(baris, lebar, isi=False):
    panjang = panel.lebar(baris)
    if panjang <= lebar:
        return baris + " " * (lebar - panjang if isi else 0)
    hasil = []
    for bagian in re.split(r"(\x1b\[[0-9;]*m)", baris):
        if bagian.startswith("\x1b"):
            hasil.append(bagian)
            continue
        for c in bagian:
            n = lebar_karakter(c)
            if n > lebar - 1:
                return "".join(hasil) + "…" + R
            hasil.append(c)
            lebar -= n
    return "".join(hasil)


def bungkus(bagian, lebar, pemisah=" "):
    hasil = []
    baris = ""
    for kata in bagian:
        berikut = pemisah.join(x for x in (baris, kata) if x)
        if baris and panel.lebar(berikut) > lebar:
            hasil.append(baris)
            berikut = kata
        baris = berikut
    if baris:
        hasil.append(baris)
    return hasil


def render_kartu(k, lebar, terpilih):
    invers = "\033[7m" if terpilih else ""
    hasil = [f" {k.warna}▌{R}{B}{invers}{k.judul}{R}"]
    awalan = f" {k.warna}▏{R}"
    isi_lain = k.isi
    if k.modul:
        info, *isi_lain = k.isi or [""]
        nama_modul = "Platform" if k.modul == "Platform/Alat PM" else k.modul
        label = f"{LABEL_MODUL} {nama_modul} {R}"
        hasil.append(awalan + label + (" " + info if info else ""))
    if k.epic:
        hasil.append(f"{awalan}{LABEL_EPIC} {k.epic} {R}")
    for isi in isi_lain:
        baris = bungkus(isi, lebar - 2) if isinstance(isi, list) else [isi]
        hasil.extend(awalan + x for x in baris)
    return [pas(b, lebar) for b in hasil] + [""]


TOMBOL = [f"{D}{k}{R} {v}" for k, v in (
    ("←→", "kolom"), ("↑↓", "gulir"), ("Enter", "buka brief"), ("f", "filter modul"), ("e", "filter epic"),
    ("s", "riwayat Done"), ("r", "perbarui GitHub"), ("q", "keluar"),
)]
LEGENDA = [kecil("Warna garis kartu:")] + [
    f"{warna}▌{nama}{R}" for warna, nama in (
        (OWN, "Owner"), (PM, "PM"), (AGT, "Agent"), (BLK, "Blocked"),
        (OKC, "OK/selesai"), (TO, "lewat 1 minggu"), (SUB, "ide"),
    )
]


class Tampilan:
    def __init__(self, sumber):
        self.sumber = sumber
        self.pilih = 2
        self.jendela = 0
        self.filter = 0
        self.epic = ""
        self.posisi = [0] * len(KOLOM)
        self.awal = [0] * len(KOLOM)
        self.sorot = False
        self.layar = None
        self.pos_layar = 0
        self.awal_layar = 0
        self.pesan = ""
        self.refresh = None

    def data(self):
        self.sumber.baca()
        if self.epic not in self.pilihan_epic():
            self.epic = ""
        self.kini = datetime.now(panel.WIB)
        self.kolom, self.riwayat = self.sumber.kolom(self.kini)

    def pilihan_epic(self):
        return ["", *dict.fromkeys(self.sumber.epic.values())]

    def cocok(self, kartu):
        nama = FILTER[self.filter]
        cocok_modul = self.filter == 0 or kartu.modul in (nama, "Semua")
        return cocok_modul and (not self.epic or kartu.epic == self.epic)

    def saring(self, daftar):
        hasil = []
        for k in daftar:
            if k.anggota is None:
                if self.cocok(k):
                    hasil.append(k)
                continue
            anggota = self.saring(k.anggota)
            if anggota:
                hasil.append(Kartu(k.judul, "", k.warna, [kecil(f"{len(anggota)} tugas · Enter=lihat")], anggota=anggota))
        return hasil

    def daftar_layar(self):
        if self.layar == "Riwayat Prod/Done":
            return self.saring(self.riwayat)
        return next((k.anggota for k in self.saring(self.kolom[4]) if k.judul == self.layar), [])

    def daftar(self, i):
        return self.saring(self.kolom[i])

    def jendela_kolom(self, lebar):
        if lebar >= 120:
            return range(len(KOLOM))
        self.jendela = min(max(self.jendela, self.pilih - 2), self.pilih)
        return range(self.jendela, self.jendela + 3)

    def render_daftar(self, daftar, posisi, awal, lebar, tinggi, kosong="", lebih_lama=0, aktif=False):
        if not daftar:
            baris = render_kartu(Kartu(kecil(kosong), "", SUB), lebar, False) if kosong else []
            if lebih_lama:
                baris.append(kecil(f" +{lebih_lama} lebih lama"))
            return baris[:tinggi], 0, 0
        posisi = min(posisi, len(daftar) - 1)
        awal = min(awal, posisi)
        tinggi_kartu = max(1, tinggi - bool(lebih_lama))
        baris = [render_kartu(k, lebar, aktif and posisi == i) for i, k in enumerate(daftar)]
        while awal < posisi and sum(len(b) for b in baris[awal:posisi + 1]) - 1 > tinggi_kartu:
            awal += 1
        hasil = [b for grup in baris[awal:] for b in grup][:tinggi_kartu]
        if lebih_lama:
            hasil.append(kecil(f" +{lebih_lama} lebih lama"))
        return hasil[:tinggi], posisi, awal

    def render(self, lebar, tinggi):
        judul = f"{B}PAPAN TUGAS{R} {kecil('· ssn-platform')}"
        jam = self.sumber.cache.get("waktu")
        try:
            jam = datetime.fromisoformat(jam).astimezone(panel.WIB).strftime("%H.%M")
        except (TypeError, ValueError):
            jam = "—"
        info = f"{D}Laptop {self.kini:%H.%M} (otomatis 5 dtk) · GitHub {jam} · {R}r{D}=perbarui GitHub{R}"
        ruang = lebar - panel.lebar(judul) - panel.lebar(info)
        kepala = [judul + " " * min(40, ruang) + info] if ruang >= 1 else [judul, info]
        if alamat := alamat_runner_ci():
            kepala.append(pas(kecil(f"Panel web {alamat}"), lebar))
        keterangan = ["Epic " + (self.epic or "Semua")]
        if self.filter:
            keterangan.append("Modul " + FILTER[self.filter])
        if self.pesan:
            keterangan.append(self.pesan)
        if self.sumber.pesan:
            keterangan.append(" · ".join(dict.fromkeys(self.sumber.pesan)))
        kepala.append(pas(kecil(" · ".join(keterangan)), lebar) if keterangan else "")
        kaki = bungkus(TOMBOL, lebar, "  ") + [""] + bungkus(LEGENDA, lebar, "  ")
        tinggi_isi = max(1, tinggi - len(kepala) - len(kaki) - 3)
        garis = D + "─" * lebar + R
        if self.layar is not None:
            daftar = self.daftar_layar()
            kepala += [f"{B}{self.layar} {D}({len(daftar)}){R}  {kecil('Esc kembali')}", garis]
            isi, self.pos_layar, self.awal_layar = self.render_daftar(
                daftar, self.pos_layar, self.awal_layar, lebar, tinggi_isi, "(kosong)", aktif=True)
        else:
            indeks = self.jendela_kolom(lebar)
            ukuran, sisa = divmod(lebar - len(indeks) + 1, len(indeks))
            ukuran = [ukuran + (i < sisa) for i in range(len(indeks))]
            if 1 in indeks:
                todo = indeks.index(1)
                # Jaga judul To Do dan jumlahnya tetap terlihat ketika ada enam kolom.
                perlu = panel.lebar(f" {KOLOM[1]} ({len(self.daftar(1))})")
                for i in reversed(range(len(ukuran))):
                    if i != todo and ukuran[todo] < perlu and ukuran[i] > 15:
                        pindah = min(ukuran[i] - 15, perlu - ukuran[todo])
                        ukuran[i] -= pindah
                        ukuran[todo] += pindah
            judul_kolom, baris_kolom = [], []
            for i, n in zip(indeks, ukuran):
                daftar = self.daftar(i)
                aktif = i == self.pilih
                bawah = "\033[4m" if aktif else ""
                judul_kolom.append(pas(f"{B}{bawah} {KOLOM[i]} {D}({len(daftar)}){R}", n, isi=True))
                lebih_lama = len(self.saring(self.riwayat)) - len(daftar) if i == 5 else 0
                kosong = "(belum ada rilis Prod)" if i == 5 and not lebih_lama else ""
                baris, self.posisi[i], self.awal[i] = self.render_daftar(
                    daftar, self.posisi[i], self.awal[i], n, tinggi_isi, kosong, lebih_lama, aktif and self.sorot)
                baris_kolom.append(baris)
            pisah = D + "│" + R
            kepala += [pisah.join(judul_kolom), D + "┼".join("─" * n for n in ukuran) + R]
            isi = [pisah.join(pas(kolom[b] if b < len(kolom) else "", n, isi=True)
                              for kolom, n in zip(baris_kolom, ukuran))
                   for b in range(max(map(len, baris_kolom)))]
        return [pas(b, lebar) for b in (kepala + isi + [garis] + kaki)[:tinggi]]

    def buka(self, k):
        if k.anggota is not None:
            self.layar = k.judul
            self.pos_layar = self.awal_layar = 0
        elif k.path:
            try:
                subprocess.Popen(["open", str(k.path)], stdin=subprocess.DEVNULL,
                                 stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            except OSError:
                self.pesan = "Terminal tidak bisa membuka brief"
        else:
            self.pesan = "Brief kartu belum tersedia"

    def tombol(self, tombol):
        if tombol == "q":
            return False
        if tombol in ("f", "e"):
            if tombol == "f":
                self.filter = (self.filter + 1) % len(FILTER)
            else:
                pilihan = self.pilihan_epic()
                self.epic = pilihan[(pilihan.index(self.epic) + 1) % len(pilihan)]
            self.posisi = [0] * len(KOLOM)
            self.awal = self.posisi.copy()
            self.pos_layar = self.awal_layar = 0
        elif tombol == "s":
            self.layar = None if self.layar == "Riwayat Prod/Done" else "Riwayat Prod/Done"
            self.pos_layar = self.awal_layar = 0
        elif tombol == "esc":
            self.layar = None
        elif tombol in ("kiri", "kanan") and self.layar is None:
            self.pilih = min(len(KOLOM) - 1, max(0, self.pilih + (1 if tombol == "kanan" else -1)))
            self.sorot = True
        elif tombol in ("atas", "bawah", "enter"):
            delta = {"atas": -1, "bawah": 1, "enter": 0}[tombol]
            daftar = self.daftar_layar() if self.layar is not None else self.daftar(self.pilih)
            if daftar:
                posisi = self.pos_layar if self.layar is not None else self.posisi[self.pilih]
                posisi = min(len(daftar) - 1, max(0, posisi + delta))
                if tombol == "enter":
                    self.buka(daftar[posisi])
                elif self.layar is not None:
                    self.pos_layar = posisi
                else:
                    self.posisi[self.pilih] = posisi
                    self.sorot = True
        elif tombol == "r" and self.refresh is None:
            cabang = {c for a in self.sumber.agents if CABANG.fullmatch(c := teks(a.get("cabang")))}
            cabang.update("codex/" + kode for kode in self.sumber.todo if panel.mulai_cabang("codex/" + kode))
            hasil = concurrent.futures.Future()
            self.refresh = hasil
            self.pesan = "Memperbarui GitHub…"

            def ambil():
                try:
                    perbarui_github(self.sumber.alat, cabang)
                except (OSError, subprocess.SubprocessError, ValueError, KeyError, TypeError) as e:
                    hasil.set_exception(e)
                else:
                    hasil.set_result(None)

            threading.Thread(target=ambil, daemon=True).start()
        return True

    def selesai_refresh(self):
        if self.refresh is not None and self.refresh.done():
            self.pesan = "GitHub gagal diperbarui · memakai hasil terakhir" if self.refresh.exception() else "GitHub diperbarui"
            self.refresh = None
            return True
        return False


PANAH = {b"A": "atas", b"B": "bawah", b"C": "kanan", b"D": "kiri"}


def baca_tombol(fd):
    data = os.read(fd, 128)
    if not data:
        return ["q"]
    if data.endswith((b"\x1b", b"\x1b[", b"\x1bO")) and select.select([fd], [], [], 0.04)[0]:
        data += os.read(fd, 128)
    tombol = []
    for k in re.findall(rb"\x1b[\[O][A-D]|.", data, re.S):
        if k[:1] == b"\x1b":
            tombol.append(PANAH.get(k[-1:], "esc"))
        elif k in (b"\r", b"\n"):
            tombol.append("enter")
        else:
            tombol.append(k.decode("ascii", errors="ignore").lower())
    return tombol


def jalankan(tampilan, sekali=False):
    tampilan.data()
    ukuran = shutil.get_terminal_size((190, 42))
    if sekali:
        print("\n".join(tampilan.render(*ukuran)))
        return
    if not (sys.stdin.isatty() and sys.stdout.isatty()):
        raise SystemExit("Jalankan papan di tab terminal atau tambahkan --sekali.")
    fd = sys.stdin.fileno()
    awal = termios.tcgetattr(fd)
    try:
        tty.setcbreak(fd)
        sys.stdout.write("\033[?1049h\033[?25l\033[?7l")
        batas = time.monotonic() + JEDA
        ubah = True
        while True:
            sekarang = time.monotonic()
            baru = shutil.get_terminal_size((190, 42))
            if tampilan.selesai_refresh() or sekarang >= batas:
                tampilan.data()
                batas = sekarang + JEDA
                ubah = True
            if ubah or baru != ukuran:
                ukuran = baru
                layar = "\r\n".join(tampilan.render(*ukuran))
                sys.stdout.write("\033[H\033[2J" + layar)
                sys.stdout.flush()
                ubah = False
            if select.select([fd], [], [], min(0.2, max(0, batas - time.monotonic())))[0]:
                for tombol in baca_tombol(fd):
                    if not tampilan.tombol(tombol):
                        return
                ubah = True
    except KeyboardInterrupt:
        pass
    finally:
        termios.tcsetattr(fd, termios.TCSADRAIN, awal)
        sys.stdout.write(R + "\033[?7h\033[?25h\033[?1049l")
        sys.stdout.flush()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo", type=Path, default=Path(panel.REPO))
    parser.add_argument("--sekali", action="store_true", help="Cetak satu tampilan")
    args = parser.parse_args()
    jalankan(Tampilan(Sumber(args.repo, ALAT)), args.sekali)


if __name__ == "__main__":
    main()
