#!/usr/bin/env python3
"""Pantau agent Codex SSN Platform. Hanya membaca: riwayat sesi Codex, git, status CI.

Jalankan:  python3 ~/Documents/claude-project/alat-pm/pantau-codex.py
Berhenti:  Ctrl+C
"""
import glob, json, math, os, re, shutil, subprocess, sys, textwrap, time, unicodedata
from pathlib import Path
from threading import Thread
from datetime import datetime, timezone, timedelta

import status_model as model_orchestrator

try:
    import pantau_agent
except ModuleNotFoundError:
    pantau_agent = None

ALAT = os.path.dirname(os.path.abspath(__file__))
DAFTAR = os.path.join(ALAT, "agents.json")
REPO = os.path.expanduser("~/Documents/claude-project/ssn-platform")
SESI = os.path.expanduser("~/.codex/sessions")
PROGRES = "/tmp/ssn-pantau"
BACA_JOB_MAIN = True
WIB = timezone(timedelta(hours=7))
JEDA = 5
BULAN = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()  # dipakai bagian Limit Usage AI (bahasa Inggris)

B, R, D = "\033[1m", "\033[0m", "\033[2m"
HIJAU, KUNING, MERAH, BIRU = "\033[32m", "\033[33m", "\033[31m", "\033[36m"
ORANYE, UNGU, TAUTAN = "\033[38;5;208m", "", B
KEPALA_BIRU, KEPALA_ABU = "\033[1m", "\033[1m"
ANSI = re.compile(r"\x1b\[[0-9;]*m|\x1b\]8;;[^\x1b]*\x1b\\")
_cache, _sesi = {}, {}

# Perintah terakhir agent → tahap yang mudah dibaca owner.
TAHAP = [
    (r"gh run (watch|view|list)", "Waiting for GitHub CI"),
    (r"git push", "Pushing to GitHub"),
    (r"git commit", "Saving commit"),
    (r"playwright|run-e2e|test:e2e", "Running screen tests (Playwright)"),
    (r"supabase (start|db|test)|pg_prove|test.*\.sql", "Testing database"),
    (r"pnpm (test|vitest)|vitest|pytest|test_flow|unittest", "Running tests"),
    (r"pnpm (typecheck|lint)|tsc |eslint", "Checking code (typecheck/lint)"),
    (r"pnpm build|next build|turbo build", "Building app"),
    (r"pnpm (install|add)|shadcn", "Installing packages"),
    (r"apply_patch|write_file|cat >|tee ", "Editing code"),
    (r"\b(cat|rg|sed|ls|grep|find|head|tail|git (diff|status|log|show))\b", "Reading code"),
]


def sekali(kunci, detik, fungsi):
    now = time.time()
    if kunci not in _cache or now - _cache[kunci][0] > detik:
        try:
            _cache[kunci] = (now, fungsi())
        except Exception:
            _cache[kunci] = (now, None)
    return _cache[kunci][1]


def sh(*args):
    return subprocess.run(args, capture_output=True, text=True, timeout=30, stdin=subprocess.DEVNULL).stdout.strip()


def berkas_sesi(sid):
    hasil = glob.glob(f"{SESI}/*/*/*/rollout-*{sid}.jsonl")
    return hasil[0] if hasil else None


def waktu(ts):
    # Python 3.9 hanya menerima pecahan detik 3 atau 6 digit; samakan jadi 6 digit.
    ts = re.sub(r"\.(\d+)", lambda m: "." + (m.group(1) + "000000")[:6], ts.replace("Z", "+00:00"), count=1)
    return datetime.fromisoformat(ts)


def durasi(detik):
    detik = int(max(0, detik))
    if detik < 3600:
        return f"{max(1, detik // 60)}m"
    return f"{detik // 3600}h{detik % 3600 // 60:02d}m"


def bersih(teks):
    teks = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", teks or "")
    teks = teks.replace("**", "").replace("`", "")
    return re.sub(r"\s+", " ", teks).strip()


def kalimat_pertama(teks):
    teks = bersih(teks)
    m = re.match(r"(.+?[.!?])(\s|$)", teks)
    return m.group(1) if m else teks


def lebar(t):
    t = ANSI.sub("", t)
    return sum(2 if unicodedata.east_asian_width(c) in "WF" else 0 if unicodedata.combining(c) or c == "\ufe0f" else 1
               for c in t)


def pas(t, n):
    if lebar(t) > n:
        polos = ANSI.sub("", t)
        while lebar(polos) > n - 1:
            polos = polos[:-1]
        return polos + "…"
    return t + " " * (n - lebar(t))


def batang(persen, n=10, progres=False):
    isi = round(n * min(100, max(0, persen)) / 100)
    # Jatah: makin penuh makin merah. Progres: selalu hijau (penuh = bagus).
    warna = HIJAU if progres or persen < 70 else KUNING if persen < 90 else MERAH
    return f"{warna}{'█' * isi}{R}{D}{'░' * (n - isi)}{R}"


def keadaan(path):
    """Baca bertahap: hanya baris baru sejak pembacaan terakhir."""
    st = _sesi.setdefault(path, dict(offset=0, mulai=None, selesai=None, pesan="", ucapan="",
                                     perintah="", t_perintah="", t_ucapan="", batas=None, habis=False,
                                     model="", effort=""))
    with open(path, "rb") as f:
        f.seek(st["offset"])
        data = f.read()
    akhir = data.rfind(b"\n")
    if akhir >= 0:
        st["offset"] += akhir + 1
        for b in data[: akhir + 1].decode(errors="replace").splitlines():
            if not any(k in b for k in ('"task_started"', '"task_complete"', '"role":"assistant"',
                                        '"custom_tool_call"', '"function_call"', '"rate_limits"', '"turn_context"')):
                continue
            try:
                d = json.loads(b)
            except ValueError:
                continue
            p = d.get("payload") or {}
            t, ts = p.get("type"), d.get("timestamp", "")
            if d.get("type") == "turn_context":
                st["model"], st["effort"] = p.get("model") or st["model"], p.get("effort") or st["effort"]
                continue
            if t == "task_started":
                st["mulai"] = ts
            elif t == "task_complete":
                st["selesai"] = ts
                st["pesan"] = p.get("last_agent_message") or ""
            elif t == "message" and p.get("role") == "assistant":
                teks = "".join(c.get("text", "") for c in p.get("content", []) if isinstance(c, dict))
                if teks and not teks.lstrip().startswith("{"):
                    st["ucapan"], st["t_ucapan"] = teks, ts
            elif t in ("custom_tool_call", "function_call"):
                isi = p.get("input") or p.get("arguments") or ""
                if p.get("name") != "wait":
                    st["perintah"], st["t_perintah"] = isi, ts
            elif t == "token_count" and p.get("rate_limits"):
                st["batas"] = p["rate_limits"]
                st["habis"] = bool(p["rate_limits"].get("rate_limit_reached_type"))
    return dict(st, terakhir=os.path.getmtime(path))


def keadaan_tercatat(a, ps):
    sesi = a.get("sesi")
    if not sesi or a.get("judul") == "Siaga":
        return {}
    path = berkas_sesi(sesi)
    if not path:
        return {}
    k = keadaan(path)
    if ps is not None:
        k["proses_hidup"] = pantau_agent.berjalan(a, ps)
    return k


def status_agent(k):
    """(label pendek, kode, lama detik)."""
    if k.get("siaga"):
        return f"{D}○ Siaga{R}", "diam", None
    if k.get("tanya_pm"):
        return f"{KUNING}⏸ menunggu jawaban PM{R}", "tanya", None
    if k.get("habis"):
        return f"{MERAH}⏸ Limit reached{R}", "habis", None
    bekerja = k.get("mulai") and (not k.get("selesai") or waktu(k["mulai"]) > waktu(k["selesai"]))
    if bekerja:
        if k.get("proses_hidup") is False:
            return f"{D}○ Stopped{R}", "berhenti", None
        lama = time.time() - waktu(k["mulai"]).timestamp()
        if time.time() - k["terakhir"] > 900:
            return f"{KUNING}● Stalled?{R}", "diam", lama
        return f"{HIJAU}● Working{R}", "kerja", lama
    pesan = k.get("pesan", "").strip()
    if re.search(r"(^|\n)\s*\d+\s*[A-C](,\s*\d+\s*[A-C])*\s*$", pesan) or pesan.endswith("?"):
        return f"{KUNING}⏸ Asking{R}", "tanya", None
    if re.search(r"selesai|CI hijau|dipush|di-push|sudah push", pesan, re.I):
        return f"{BIRU}✓ Done{R}", "selesai", None
    return f"{D}○ Idle{R}", "diam", None


# Alur kerja agent: tiap tahap rinci dipetakan ke satu fase alur + label pendek untuk baris status.
ALUR = ["Read", "Code", "Check", "Test", "Ship"]
FASE = {
    "Waiting for GitHub CI": ("Ship", "Wait CI"),
    "Pushing to GitHub": ("Ship", "Push"),
    "Saving commit": ("Ship", "Commit"),
    "Running screen tests (Playwright)": ("Test", "Screen test"),
    "Testing database": ("Test", "DB test"),
    "Running tests": ("Check", "Unit test"),
    "Checking code (typecheck/lint)": ("Check", "Check code"),
    "Building app": ("Check", "Build"),
    "Installing packages": ("Code", "Install"),
    "Editing code": ("Code", "Edit code"),
    "Reading code": ("Read", "Read code"),
    "Thinking / planning": (None, "Thinking"),
}


def alur(fase_kini, kode):
    """Baca › Kode › Cek › Tes › Kirim; fase kini berwarna, yang lewat redup, berikutnya abu."""
    if kode == "selesai":
        return D + " › ".join(ALUR) + R + f" {BIRU}✓{R}"
    if fase_kini not in ALUR:
        return D + " › ".join(ALUR) + R
    i = ALUR.index(fase_kini)
    return " › ".join((f"{B}{HIJAU}{f}{R}" if j == i else f"{D}{f}{R}") for j, f in enumerate(ALUR))


# Proses yang sedang jalan di bawah agent (lebih akurat dari perintah terakhir saat tes panjang).
PROSES = [
    (r"playwright(?!-mcp|/mcp)\S* test|run-e2e|test:e2e", "Running screen tests (Playwright)"),
    (r"supabase test|pg_prove", "Testing database"),
    (r"vitest|node --test|pnpm (-r )?test\b|turbo (run )?test", "Running tests"),
    (r"next build|turbo (run )?build|pnpm build", "Building app"),
    (r"\btsc\b|eslint|pnpm (typecheck|lint)", "Checking code (typecheck/lint)"),
    (r"supabase (start|db reset)", "Testing database"),
    (r"git push", "Pushing to GitHub"),
]


def proses_agent(agent):
    """Tahap dari proses anak yang sedang jalan milik agent ini, atau None."""
    tabel = sekali("ps", 4, lambda: [l.split(None, 2) for l in sh("ps", "-axo", "pid=,ppid=,command=").splitlines() if l.strip()]) or []
    anak, akar = {}, None
    for b in tabel:
        if len(b) < 3:
            continue
        anak.setdefault(b[1], []).append(b)
        if "codex exec" in b[2] and f"laporan-{agent.replace('#', '')}.txt" in b[2]:
            akar = b[0]
    if not akar:
        return None
    cmds, antre = [], [akar]
    while antre:
        for b in anak.get(antre.pop(), []):
            cmds.append(b[2]); antre.append(b[0])
    for pola, label in PROSES:
        if any(re.search(pola, c) and "mcp" not in c for c in cmds):
            return label
    return None


def tahap(k, kode):
    if kode == "selesai":
        return "Done, waiting for PM review"
    if kode == "tanya":
        return "Waiting for PM/owner answer"
    if kode == "habis":
        return "Paused until Codex limit resets"
    for pola, label in TAHAP:
        if re.search(pola, k["perintah"]):
            return label
    return "Thinking / planning"


def baca_progres(path, awal):
    """Baca progres hanya dari berkas yang diperbarui pada giliran kerja ini."""
    if type(awal) not in (int, float):
        return None, None
    try:
        with open(path, encoding="utf-8") as f:
            dicatat = os.fstat(f.fileno()).st_mtime
            if not 0 < awal <= dicatat:
                return None, None
            progres = json.load(f)
    except (OSError, ValueError):
        return None, None
    return (progres, dicatat) if isinstance(progres, dict) else (None, None)


def progres_agent(agent, mulai):
    """Gunakan laporan terbaru dari giliran kerja ini saja."""
    awal = waktu(mulai).timestamp()
    path = os.path.join(PROGRES, agent.replace("#", "") + ".json")
    progres, dicatat = baca_progres(path, awal)
    persen = progres.get("persen") if progres is not None else None
    if type(persen) not in (int, float) or not 0 <= persen <= 100:
        return None, None
    akhir = awal + (dicatat - awal) * 100 / persen if 0 < persen < 100 and dicatat > awal else None
    return persen, akhir


def baris_progres(label, persen, akhir, W):
    if persen is None:
        return bungkus_warna(label, W) + [D + "ETA pending" + R]
    angka = f"{persen:.0f}%"
    baris = bungkus_warna(label, W)
    if lebar(baris[-1]) + len(angka) + 1 > W:
        baris.append("")
    baris[-1] += " " * (W - lebar(baris[-1]) - len(angka)) + KUNING + angka + R
    isi = round(W * persen / 100)
    baris.append(KUNING + "█" * isi + R + D + "░" * (W - isi) + R)
    if akhir is None:
        eta = "ETA pending"
    else:
        sisa = akhir - time.time()
        eta = (f"ETA {datetime.fromtimestamp(akhir, WIB):%H:%M} WIB · ~{durasi(sisa)} left"
               if sisa > 0 else "ETA updating")
    return baris + bungkus_warna(D + eta + R, W)


def progres_ci(job, biasa):
    lama = max(0, time.time() - job["mulai"])
    return min(99, lama / biasa * 100), job["mulai"] + biasa


def git_info(cabang):
    sekali("fetch", 60, lambda: sh("git", "-C", REPO, "fetch", "-q", "origin"))
    return sh("git", "-C", REPO, "rev-list", "--count", f"main..origin/{cabang}") or "0"


def ci_info(cabang):
    """(simbol, detik CI sudah berjalan atau None). Simbol hanya untuk commit TERBARU cabang;
    CI cabang tidak otomatis lagi (owner 27 Nov), jadi hasil lama tidak boleh tampil sebagai ✅."""
    def ambil():
        out = sh("gh", "run", "list", "-R", "iebtek/ssn-platform", "-b", cabang, "-w", "CI", "-L", "1",
                 "--json", "status,conclusion,createdAt,headSha")
        data = json.loads(out or "[]")
        kepala = sh("git", "-C", REPO, "rev-parse", "origin/" + cabang)
        if not data or (kepala and data[0]["headSha"] != kepala):
            return ("–", None)
        if data[0]["status"] != "completed":
            return ("⏳", waktu(data[0]["createdAt"]).timestamp())
        return ("✅" if data[0]["conclusion"] == "success" else "❌", None)
    simbol, mulai = sekali("ci:" + cabang, 30, ambil) or ("–", None)
    return simbol, (time.time() - mulai if mulai else None)


def lama_ci():
    """Median durasi CI yang lolos belakangan ini (detik); cadangan 10 menit."""
    def ambil():
        out = sh("gh", "run", "list", "-R", "iebtek/ssn-platform", "-w", "CI", "-L", "15",
                 "--json", "status,conclusion,createdAt,updatedAt")
        d = sorted(waktu(r["updatedAt"]).timestamp() - waktu(r["createdAt"]).timestamp()
                   for r in json.loads(out or "[]") if r["conclusion"] == "success")
        return d[len(d) // 2] if d else None
    return sekali("lama_ci", 600, ambil) or 600


def batas_terbaru():
    files = sorted(glob.glob(f"{SESI}/*/*/*/rollout-*.jsonl"), key=os.path.getmtime)[-6:]
    terbaik = None
    for f in files:
        k = keadaan(f)
        if k["batas"] and (terbaik is None or os.path.getmtime(f) > terbaik[0]):
            terbaik = (os.path.getmtime(f), k["batas"])
    return terbaik[1] if terbaik else {}


MAGPIE = "/Applications/magpie.app/Contents/MacOS/magpie"
SIAP_MAKS = 90  # akun dihitung "lega" bila pemakaian jendelanya < 90%


def magpie_hidup():
    """True/False bila magpie terpasang; None bila tidak terpasang."""
    if not os.access(MAGPIE, os.X_OK):
        return None
    return sekali("magpie_hidup", 15, lambda: subprocess.run(
        [MAGPIE, "healthcheck"], capture_output=True, timeout=10, stdin=subprocess.DEVNULL).returncode == 0)


def kolam_magpie():
    """Jatah semua akun per langganan dari magpie: {provider: [jendela akun, ...]}; None bila tak ada."""
    if not magpie_hidup():
        return None
    def ambil():
        hasil = {}
        for a in json.loads(sh(MAGPIE, "quota", "--json") or "[]"):
            if a.get("kind") == "subscription" and a.get("provider") in ("codex", "claude"):
                hasil.setdefault(a["provider"], []).append(a)
        return hasil or None
    return sekali("kolam_magpie", 60, ambil)


JALAN_DETIK = 180  # akun dianggap "sedang dipakai" bila menjawab lewat magpie < 3 menit lalu


def nama_akun(a, semua):
    """Nama pendek akun: bagian depan email; ditambah ·Team bila ada nama kembar."""
    user = a.get("user") or "?"
    depan = user.split("@")[0]
    kembar = sum(1 for b in semua if (b.get("user") or "?").split("@")[0] == depan) > 1
    return depan + ("·Team" if kembar and "Team" in user else "")


def akun_jalan(daftar):
    """Nama satu akun yang limitnya sedang terpakai (paling baru menjawab < 3 menit); kosong bila tidak ada."""
    kini = time.time()
    dipakai = [(waktu(a["lastServedAt"]).timestamp(), a) for a in daftar if a.get("lastServedAt")]
    dipakai = [(t, a) for t, a in dipakai if kini - t < JALAN_DETIK]
    return nama_akun(max(dipakai, key=lambda x: x[0])[1], daftar) if dipakai else ""


def baris_kolam(nama, daftar, W, sempit):
    """Satu langganan: akun yang sedang dipakai, rata-rata pemakaian tiap jendela, berapa akun masih lega."""
    akun = [a.get("windows") or [] for a in daftar]
    siapa = akun_jalan(daftar)
    judul = B + f"{nama} limit ({len(akun)} accounts)" + R
    if siapa:
        judul += f"  {HIJAU}▶ active: {siapa}{R}"
    out = [pas(judul, W)]
    putus = [a for a in daftar if "sign-in has expired" in (a.get("error") or "")]
    if putus:
        out.append(KUNING + pas(f"⚠ {len(putus)} {nama} account(s) need re-login in magpie: "
                                + ", ".join(nama_akun(a, daftar) for a in putus), W) + R)
    for jendela, label in (("5 hours", "5 hours"), ("7 days", "Weekly")):
        isi = [w for ws in akun for w in ws if w.get("name") == jendela]
        if not isi:
            continue
        # Akun tanpa jendela ini tidak dibatasi di jendela itu: dihitung lega, pemakaian 0.
        pakai = [w.get("used") or 0 for w in isi] + [0] * (len(akun) - len(isi))
        rata = sum(pakai) / len(pakai)
        penuh = [w for w in isi if (w.get("used") or 0) >= SIAP_MAKS]
        siap = len(akun) - len(penuh) - len(putus)  # akun yang perlu login ulang tidak bisa dipakai
        jam = [waktu(w["resetsAt"]).timestamp() for w in (penuh or isi) if w.get("resetsAt")]
        kapan = (f"back {jam_reset(min(jam))}" if penuh else f"resets {jam_reset(min(jam))}") if jam else ""
        ws = HIJAU if siap > 1 else KUNING if siap == 1 else MERAH
        tsiap = f"{ws}{siap}/{len(akun)}{R}"
        if sempit:
            out += [pas(f"{label:<10}{batang(rata, 8)} {rata:>3.0f}%", W),
                    pas(f"{'':<10}{tsiap} {D}· {kapan}{R}", W)]
        else:
            out.append(pas(f"{label:<10}{batang(rata)} {rata:>3.0f}%  {tsiap} {D}· {kapan}{R}", W))
        if siap == 0:
            out.append(MERAH + B + pas(f"⚠ All {nama} accounts used up ({label}): agents waiting", W) + R)
        elif siap == 1:
            out.append(KUNING + B + pas(f"⚠ Only 1 {nama} account left ({label})", W) + R)
    return out


def jam_reset(epoch):
    r = datetime.fromtimestamp(epoch, WIB)
    if r.date() == datetime.now(WIB).date():
        return f"{r:%H:%M}"
    return f"{r.day} {BULAN[r.month - 1]} {r:%H:%M}"


RUNNER = os.path.expanduser("~/actions-runner")
ANTRE = ("queued", "waiting", "pending", "requested")
GH_REPO = "iebtek/ssn-platform"
GH_BATAS = 1500
GH_JEDA = 600
_gh_terakhir = (False, None)
_gh_thread = None


def cabang_agent(a):
    """Cabang yang benar-benar dibuka di worktree agent (agents.json bisa ketinggalan)."""
    wt = os.path.join(REPO, pantau_agent.lokasi_worktree(a))
    return sekali("cab:" + a["agent"], 30, lambda: sh("git", "-C", wt, "branch", "--show-current")) or a.get("cabang", "")


def lama_kerja(rid):
    """Durasi kerja runner untuk satu CI (tanpa waktu antre), detik. Tetap, jadi disimpan lama."""
    def ambil():
        jobs = json.loads(sh("gh", "api", f"repos/iebtek/ssn-platform/actions/runs/{rid}/jobs") or "{}").get("jobs", [])
        d = [waktu(j["completed_at"]).timestamp() - waktu(j["started_at"]).timestamp()
             for j in jobs if j.get("started_at") and j.get("completed_at") and j.get("runner_name")]
        return max(d) if d else None
    return sekali(f"kerja:{rid}", 10 ** 9, ambil)


def langkah_aktif(steps):
    """Gunakan nomor langkah dan waktu selesai jika status API masih tertinggal."""
    terurut = [(x.get("number") or i, x) for i, x in enumerate(steps, 1)]
    terurut.sort(key=lambda item: item[0])
    for nomor, langkah in reversed(terurut):
        if langkah.get("conclusion") == "skipped":
            continue
        status = langkah["status"]
        if status == "in_progress" and not langkah.get("completed_at"):
            return langkah["name"], nomor, len(steps)
        if status == "completed" or langkah.get("started_at") or langkah.get("completed_at"):
            return "menunggu langkah berikutnya", nomor, len(steps)
    return "menyiapkan", 0, len(steps)


def ci_laptop():
    """Runner laptop (status, sibuk), job yang sedang dikerjakan tiap runner, antrean, dan hasil terakhir."""
    def ambil():
        runners = json.loads(sh("gh", "api", "repos/iebtek/ssn-platform/actions/runners") or "{}").get("runners", [])
        runs = json.loads(sh("gh", "run", "list", "-R", "iebtek/ssn-platform", "-L", "25",
                             "--json", "databaseId,attempt,headBranch,status,conclusion,createdAt,workflowName") or "[]")
        kerja = {}
        for r in runs:
            if r["status"] != "in_progress":
                continue
            endpoint = f"repos/{GH_REPO}/actions/runs/{r['databaseId']}/attempts/{r.get('attempt', 1)}/jobs"
            jobs = json.loads(sh("gh", "api", endpoint, "--paginate", "--slurp") or "[]")
            jobs = [j for halaman in jobs for j in halaman.get("jobs", [])]
            for j in jobs:
                if j["status"] == "in_progress" and j.get("runner_name"):
                    langkah, ke, dari = langkah_aktif(j.get("steps") or [])
                    kerja[j["runner_name"]] = dict(
                        cabang=r["headBranch"], alur=r["workflowName"], job=j["name"],
                        run=r["databaseId"], hosted="ubuntu-24.04" in j.get("labels", []),
                        langkah=langkah, mulai=waktu(j["started_at"]).timestamp(), ke=ke, dari=dari)
        antre = [(r["headBranch"], r["workflowName"], waktu(r["createdAt"]).timestamp())
                 for r in runs if r["status"] in ANTRE]
        selesai = [r for r in runs if r["workflowName"] == "CI" and r["status"] == "completed"
                   and r["conclusion"] in ("success", "failure")][:3]
        return runners, kerja, antre[::-1], selesai
    return sekali("ci_laptop", 15, ambil)


def ambil_gh_limpah():
    """Satu pembacaan sakelar dan, jika aktif, satu laporan billing bulan UTC."""
    def baca(endpoint):
        hasil = subprocess.run(["gh", "api", endpoint], capture_output=True, text=True,
                               timeout=5, stdin=subprocess.DEVNULL)
        return json.loads(hasil.stdout) if hasil.returncode == 0 else {}

    try:
        aktif = baca(f"repos/{GH_REPO}/actions/variables/CI_LIMPAH").get("value") == "on"
    except (OSError, ValueError, AttributeError, subprocess.TimeoutExpired):
        return False, None
    if not aktif:
        return False, None
    kini = datetime.now(timezone.utc)
    try:
        items = baca(f"/users/{GH_REPO.split('/')[0]}/settings/billing/usage?year={kini.year}&month={kini.month}")["usageItems"]
        if not isinstance(items, list):
            raise ValueError("usageItems bukan daftar")
        jumlah = 0
        for item in items:
            if item["product"].casefold() != "actions" or item["unitType"].casefold() != "minutes":
                continue
            menit = item["quantity"]
            if type(menit) not in (float, int) or not math.isfinite(menit) or menit < 0:
                raise ValueError("menit Actions tidak valid")
            jumlah += menit
        return True, int(jumlah)
    except (OSError, ValueError, AttributeError, TypeError, KeyError, OverflowError, subprocess.TimeoutExpired):
        return True, None


def gh_limpah():
    """Kembalikan data terakhir selama refresh latar, termasuk bila GitHub lambat."""
    global _gh_thread
    if (_gh_thread is None or not _gh_thread.is_alive()) and (
        "gh-limpah" not in _cache or time.time() - _cache["gh-limpah"][0] > GH_JEDA
    ):
        def muat():
            global _gh_terakhir
            _gh_terakhir = sekali("gh-limpah", GH_JEDA, ambil_gh_limpah) or (False, None)
        _gh_thread = Thread(target=muat, daemon=True)
        _gh_thread.start()
    return _gh_terakhir


def bagian_runner3(W, kerja, biasa, agen, aktif, menit):
    kanan = "GH" if not aktif else f"GH {menit if menit is not None else '?'}/{GH_BATAS}m"
    job = next((j for j in sorted(kerja.values(), key=lambda j: (j["job"] != "check", j["mulai"]))
                if j["alur"] == "CI" and j.get("hosted") and j["job"] != "pilih-runner"), None)
    tambahan = []
    warna = D
    if not aktif:
        status = "– off"
    elif menit is not None and menit >= GH_BATAS:
        status, warna = "! limit", MERAH
    elif job:
        cabang = job["cabang"]
        kode = next((a["brief"] for a in agen.values() if a["cabang"] == cabang),
                    cabang.removeprefix("codex/"))
        status, warna = "● " + kode, KUNING
        # Ambil bilah yang sama dengan runner laptop, persentase diganti menit.
        tambahan = baris_progres("", *progres_ci(job, biasa), W)[1:2]
        tambahan += langkah_runner(job, W)
    else:
        status = "○ standby"
    kiri = pas(status, W - len("Runner 3 ") - 1 - len(kanan))
    return [f"Runner 3 {warna}{kiri}{R} {D}{kanan}{R}"] + tambahan


def langkah_runner(job, W):
    langkah = job["langkah"]
    if langkah.startswith("Uji browser"):
        langkah = "Browser tests"
    elif langkah == "Jalankan Supabase lokal dan terapkan migrasi":
        langkah = "Supabase"
    teks = f"Step {job['ke']}/{job['dari']} · {langkah}" if job["ke"] else langkah
    return [D + baris + R for baris in textwrap.wrap(teks, W)]


def progres_tugas_ci(label, job, biasa, W):
    return baris_progres(f"{KUNING}▸ {label}{R}", *progres_ci(job, biasa), W) + langkah_runner(job, W)


def bagian_ci(W, sempit, biasa, ringkas=False, *, agen=None):
    """Bagian CI: hasil CI main, runner, antrean, dan 3 hasil terakhir."""
    out = [B + "CI (automated tests)" + R]
    run = ci_main_teruji(ci_main())
    kom = run["headSha"][:7] if run else ""
    simbol = simbol_run(run) if run else "–"
    runners, kerja, antre, selesai = ci_laptop() or ([], {}, [], [])
    arti = {"✅": "passed", "❌": "failed", "⏳": "running", "–": "none"}[simbol]
    if simbol == "⏳" and not any(j["cabang"] == "main" and j["alur"] == "CI" for j in kerja.values()):
        arti = "queued"
    tanda = {"✅": HIJAU + "✓", "❌": MERAH + "✗", "⏳": KUNING + "◐", "–": D + "○"}[simbol]
    pemisah = D + "┄" * W + R
    out += [pemisah, pas(f"main {tanda} {arti}{R} {D}{kom}{R}", W)]
    hidup = bool(sh("pgrep", "-f", "Runner.Listener"))
    if not runners:
        out.append(pas(f"{'Runner':<10}{MERAH}unreadable{R}" if hidup else f"{'Runner':<10}{MERAH}✖ down{R}", W))
    for i, rn in enumerate(sorted(runners, key=lambda x: x["name"]), 1):
        nama = f"Runner {i}"
        label = {l["name"] for l in rn.get("labels", [])}
        j = kerja.get(rn["name"])
        if rn["status"] != "online":
            out.append(pas(f"{nama:<10}{MERAH}✖ down{R} {D}tell the PM{R}", W))
        elif "ssn" not in label:
            out.append(pas(f"{nama:<10}{D}○ not active{R}", W))
        elif j:
            lama = time.time() - j["mulai"]
            cab = j["cabang"].replace("codex/", "")
            apa = cab if j["alur"] == "CI" else f"{cab} {j['alur']}"
            if j["alur"] == "CI":
                out += baris_progres(f"{nama} {KUNING}● {apa}{R}", *progres_ci(j, biasa), W)
            else:
                out.append(pas(f"{nama:<10}{HIJAU}●{R} {B}{apa}{R} {D}{durasi(lama)}{R}", W))
            out += langkah_runner(j, W)
        else:
            out.append(pas(f"{nama} {D}○ idle{R}", W))
    out += bagian_runner3(W, kerja, biasa, agen or {}, *gh_limpah())
    if antre:
        isi = [f"{c.replace('codex/', '')}{'' if w == 'CI' else ' ' + ('Staging' if w.startswith('Migrasi') else w.split()[0])} {durasi(time.time() - t)}" for c, w, t in antre]
        if sempit:
            out.append(pas(f"{'Queue':<10}{len(isi)} waiting", W))
            out += [D + pas(f"{'':<10}{x}", W) + R for x in isi]
        else:
            out.append(pas(f"{'Queue':<10}" + D + " · ".join(isi) + R, W))
    if selesai and not ringkas:
        hasil = [f"{r['headBranch'].replace('codex/', '')} {'✅' if r['conclusion'] == 'success' else '❌'}"
                 + (f"{D}{durasi(lama_kerja(r['databaseId']))}{R}" if lama_kerja(r["databaseId"]) else "") for r in selesai]
        if sempit:
            out.append(pas(f"{'Recent':<10}{hasil[0]}", W))
            out += [pas(f"{'':<10}{h}", W) for h in hasil[1:]]
        else:
            out.append(pas(f"{'Recent':<10}" + " · ".join(hasil), W))
    return out


OK_TUGAS = os.path.join(ALAT, "tugas-ok.json")
PAPAN = os.path.join(ALAT, "papan.json")
STATUS_PAPAN = os.path.join(ALAT, "status-agent-papan.json")


def simpan_status_agent_papan(status):
    """Bagikan indikator status saja, tanpa isi percakapan agent."""
    sementara = f"{STATUS_PAPAN}.{os.getpid()}.tmp"
    try:
        with open(sementara, "w", encoding="utf-8") as f:
            json.dump(status, f)
        os.replace(sementara, STATUS_PAPAN)
    except OSError:
        try:
            os.unlink(sementara)
        except OSError:
            pass


def tugas_prod():
    try:
        with open(PAPAN, encoding="utf-8") as f:
            daftar = json.load(f).get("prod", [])
        return {t["kode"].lower(): t for t in daftar if isinstance(t, dict) and isinstance(t.get("kode"), str)}
    except (OSError, ValueError, AttributeError, TypeError):
        return {}


def tautan(teks, path, *, web=False, garis_bawah=False):
    """Teks yang bisa di-Cmd+klik di Terminal (OSC 8) untuk membuka berkas."""
    from urllib.parse import quote
    alamat = path if web else "file://" + quote(path)
    gaya = BIRU + "\033[4m" if web else "\033[4m" if garis_bawah else TAUTAN
    return f"\033]8;;{alamat}\033\\{gaya}{teks}{R}\033]8;;\033\\"


def daftar_brief():
    def ambil():
        hasil = []
        for p in glob.glob(os.path.join(REPO, "docs/brief/*.md")) + glob.glob(os.path.join(REPO, "docs/brief/bug/BUG-*.md")):
            try:
                with open(p, encoding="utf-8") as f:
                    baris = f.readline()
            except OSError:
                continue
            m = re.match(r"#\s*([A-Za-z0-9][A-Za-z0-9-]*)\s*[:—]\s*(.*)", baris)
            kode = m.group(1) if m else os.path.basename(p).split("-")[0]
            judul = m.group(2).split(" — ")[0] if m else os.path.basename(p)
            if m and len(judul) < 15:
                judul = m.group(2).replace(" — ", ": ", 1)
            hasil.append(dict(kode=kode, judul=judul.strip(), path=p, mtime=os.path.getmtime(p)))
        return sorted(hasil, key=lambda x: -x["mtime"])
    return sekali("brief", 30, ambil) or []


def tugas_ok():
    try:
        with open(OK_TUGAS) as f:
            return {kode for kode in json.load(f) if isinstance(kode, str)}
    except (OSError, ValueError, TypeError):
        return set()


def baca_log_main():
    out = sh("git", "-C", REPO, "log", "--first-parent", "origin/main", "-n", "400", "--format=%H %s")
    return [l.split(" ", 1) for l in out.splitlines() if " " in l]


def log_main():
    """(sha, judul) commit main terbaru, untuk mengenali commit 'Gabung <kode>'."""
    def ambil():
        sekali("fetch", 60, lambda: sh("git", "-C", REPO, "fetch", "-q", "origin"))
        return baca_log_main()
    return sekali("log_main", 60, ambil) or []


def leluhur(a, b):
    """True bila commit a sudah termasuk di commit b."""
    return sekali(f"anc:{a}:{b}", 600, lambda: subprocess.run(
        ["git", "-C", REPO, "merge-base", "--is-ancestor", a, b], capture_output=True).returncode == 0)


def ci_main():
    def ambil():
        out = sh("gh", "run", "list", "-R", GH_REPO, "-b", "main", "-w", "CI", "-L", "100",
                 "--json", "databaseId,attempt,headSha,status,conclusion,createdAt")
        return [r for r in json.loads(out or "[]") if r["conclusion"] != "skipped"]
    return sekali("ci-main-riwayat", 30, ambil) or []


def simbol_run(run):
    if run["status"] != "completed":
        return "⏳"
    return "✅" if run["conclusion"] == "success" else "❌"


def browser_dijalankan(jobs):
    return any(step.get("conclusion") in ("success", "failure", "timed_out")
               for job in jobs for step in job.get("steps") or []
               if step.get("name", "").casefold().startswith("uji browser"))


def bukti_browser(run, *, jaringan=None):
    """True/False dari langkah aktual. None jika bukti belum diketahui."""
    if "browser" in run:
        return run["browser"]
    rid, percobaan = run.get("databaseId"), run.get("attempt")
    if type(rid) is not int or type(percobaan) is not int or run["status"] != "completed":
        return None
    cache = Path(PROGRES) / "ci-browser-p26" / f"{rid}-{percobaan}"
    try:
        nilai = cache.read_text().strip()
        if nilai in ("1", "0"):
            return nilai == "1"
    except OSError:
        pass
    if not (BACA_JOB_MAIN if jaringan is None else jaringan):
        return None

    def ambil():
        hasil = sh("gh", "run", "view", str(rid), "-R", GH_REPO,
                   "--attempt", str(percobaan), "--json", "jobs")
        jobs = json.loads(hasil)["jobs"]
        if not jobs:
            return None
        browser = browser_dijalankan(jobs)
        if pantau_agent is not None:
            try:
                cache.parent.mkdir(parents=True, exist_ok=True)
                pantau_agent.simpan(cache, b"1" if browser else b"0")
            except OSError:
                pass
        return browser

    return sekali(f"ci-browser:{rid}:{percobaan}", 60, ambil)


def ci_main_teruji(riwayat):
    """Run ringan yang hijau tidak menutupi hasil CI utama sebelumnya."""
    for run in riwayat:
        hasil = run["conclusion"]
        if hasil in ("cancelled", "skipped"):
            continue
        # Tetap laporkan kegagalan yang terjadi sebelum browser sempat mulai.
        if hasil != "success" or bukti_browser(run) is True:
            return run
    return None


def ci_main_gabungan(gabung, riwayat, *, perubahan=None, termasuk=None, browser=None):
    """Pilih bukti sukses historis, atau keadaan terkini yang relevan."""
    berkas = (perubahan or perubahan_gabungan)(gabung)
    termasuk = termasuk or leluhur
    browser = browser or bukti_browser
    perlu_uji = not berkas or any(p.startswith(("apps/", "tests/", "supabase/", "packages/"))
                                  for p in berkas.split("\0"))
    terbaru = None
    for run in riwayat:
        hasil = run["conclusion"]
        kepala = run["headSha"]
        if hasil in ("cancelled", "skipped") or not termasuk(gabung, kepala):
            continue
        if run["status"] == "completed":
            if hasil == "success":
                if (kepala == gabung and not perlu_uji) or browser(run) is True:
                    return run
                continue
            if kepala != gabung and browser(run) is not True:
                continue
        if terbaru is None:
            terbaru = run
    return terbaru


def migrasi_staging():
    def ambil():
        return json.loads(sh("gh", "run", "list", "-R", "iebtek/ssn-platform", "-b", "main", "-w", "Migrasi ssn-staging",
                             "-L", "10", "--json", "headSha,status,conclusion") or "[]")
    return sekali("migrasi", 30, ambil) or []


# Tahap tugas: (simbol, warna). ✓ selesai, ◐ jalan, ⏸ berhenti, ✗ gagal, ○ belum.
def cap(simbol, warna, nama):
    return f"{warna}{simbol}{nama}{R}" if simbol != "○" else f"{D}○{nama}{R}"


def bungkus_warna(baris, w):
    """Bungkus satu baris berwarna; warna pertama dipakai ulang di tiap baris hasil."""
    if lebar(baris) <= w:
        return [baris]
    m = re.match(r"(\x1b\[[0-9;]*m)", baris)
    warna = m.group(1) if m else ""
    polos = ANSI.sub("", baris)
    isi = textwrap.wrap(polos, w, subsequent_indent="  ") or [""]
    return [warna + x + (R if warna else "") for x in isi[:3]]


def commit_gabung(kode, log):
    pola = r"^Gabung\b.*(?<![\w-])" + re.escape(kode) + r"(?![\w-])"
    return next((sha for sha, judul in log if re.search(pola, judul, re.I)), None)


def git_lokal(*args):
    return sh("git", "-C", REPO, *args)


def perubahan_gabungan(gabung):
    # Bandingkan hasil gabung dengan main tepat sebelum tugas masuk.
    return sekali("berkas-gabung:" + gabung, 600, lambda: git_lokal(
        "diff", "--name-only", "-z", "--no-renames", gabung + "^1", gabung, "--")) or ""


def fakta_tugas(kode, log, riwayat):
    gabung = commit_gabung(kode, log)
    if not gabung:
        return None, None, None
    berkas = perubahan_gabungan(gabung)
    alat = not any(p.startswith("apps/") for p in berkas.split("\0")) if berkas else None
    return gabung, ci_main_gabungan(gabung, riwayat) if alat else None, alat


def selesai_otomatis(kode, log, riwayat):
    gabung, run, alat = fakta_tugas(kode, log, riwayat)
    if alat is not True or not run or simbol_run(run) != "✅":
        return {}
    cap = sekali("waktu-gabung:" + gabung, 600, lambda: git_lokal("show", "-s", "--format=%ct", gabung))
    tanggal = datetime.fromtimestamp(int(cap), WIB).date().isoformat() if cap and cap.isdigit() else ""
    return dict(kode=kode, versi="alat", dites=True, tanggal=tanggal, otomatis=True)


def kepala_cabang(cabang, worktree=""):
    def ambil():
        if worktree:
            wt = os.path.join(REPO, worktree)
            if sh("git", "-C", wt, "branch", "--show-current") == cabang:
                return sh("git", "-C", wt, "rev-parse", "HEAD")
        for ref in ("refs/heads/", "refs/remotes/origin/"):
            if sha := git_lokal("rev-parse", "-q", "--verify", ref + cabang):
                return sha
        return ""
    return sekali("kepala:" + cabang + ":" + worktree, JEDA, ambil) or ""


def mulai_cabang(cabang, agent=None):
    agent = agent or {}
    lokal = kepala_cabang(cabang, pantau_agent.lokasi_worktree(agent) if agent.get("agent") else "")
    remote = sekali("rev:" + cabang, JEDA, lambda: git_lokal(
        "rev-parse", "-q", "--verify", "refs/remotes/origin/" + cabang))
    awal = agent.get("awal")
    main = sekali("kepala-main-p21i", JEDA, lambda: git_lokal("rev-parse", "-q", "--verify", "origin/main"))
    if not main:
        return False
    for kepala in filter(None, dict.fromkeys([lokal, remote])):
        if kepala == main or kepala == awal or leluhur(kepala, main):
            continue
        if not awal:
            return True
        beda = sekali("awal:" + awal + ":" + kepala + ":" + main, 60, lambda: git_lokal(
            "rev-list", "--count", "--no-merges", f"{awal}..{kepala}", "^" + main))
        if beda and beda.isdigit() and int(beda):
            return True
    return False


def proses_codex():
    if pantau_agent is not None:
        return sekali("proses-codex", JEDA, pantau_agent.proses)
    return None


def agent_siaga(a, log, riwayat, ps):
    """Status tampilan. Kepemilikan P21h tetap mengikuti kunci agents.json."""
    aktif = ps is not None and a.get("sesi") and pantau_agent is not None and pantau_agent.berjalan(a, ps)
    if a.get("judul") == "Siaga":
        return not aktif, "Siaga di berkas, proses aktif" if aktif else ""
    if aktif or ps is None or not a.get("sesi") or pantau_agent is None:
        return False, ""
    kode, cab = a.get("brief"), a.get("cabang")
    if kode and cab:
        gabung = commit_gabung(kode, log)
        kepala = kepala_cabang(cab, pantau_agent.lokasi_worktree(a))
        dasar = gabung or (kepala if a.get("awal") and kepala != a["awal"] and leluhur(a["awal"], kepala) else "")
        run = ci_main_gabungan(dasar, riwayat) if dasar else None
        if kepala and run and simbol_run(run) == "✅" and leluhur(kepala, run["headSha"]):
            return True, "Kunci chat masih tercatat" if a.get("chat") else ""
    return False, ""


def status_berkas(kode, log, riwayat, rilis, *, todo=False, prod=False, blocked=False):
    if todo and prod:
        return "To Do masih tercatat"
    if blocked and rilis.get("otomatis"):
        return "Blocked masih tercatat"
    if rilis.get("versi") == "alat" and rilis.get("dites") and not rilis.get("otomatis"):
        gabung, run, alat = fakta_tugas(kode, log, riwayat)
        if gabung and (alat is False or (run and simbol_run(run) == "❌")):
            return "Done alat perlu dicek"
    return ""


def status_tugas(t, agen, runner_kerja, biasa, W=80, *, ok=(), prod=None, lokal=None, bukti_push=""):
    """Tahap, keterangan, agent, dan data giliran untuk panel dan papan.

    Dengan data lokal, jalur ini hanya memakai git lokal dan indikator yang
    diberikan pemanggil. Hanya jalur panel yang mengakses sesi dan GitHub.
    """
    a = agen.get(t["kode"])
    cab = a.get("cabang") if a else None
    cab = cab or "codex/" + t["kode"].lower()
    jeda = 5 if lokal is not None else 30
    git = lokal.get("git") if lokal is not None else None
    git = git or git_lokal
    ref = lokal.get("kepala_cabang", kepala_cabang) if lokal is not None else kepala_cabang
    termasuk = lokal.get("leluhur", leluhur) if lokal is not None else leluhur
    pilih_main = lokal.get("pilih_main", ci_main_gabungan) if lokal is not None else ci_main_gabungan
    if bukti_push:
        kepala = bukti_push
    elif lokal is not None and "git" in lokal:
        kepala = git("rev-parse", "-q", "--verify", "origin/" + cab)
    else:
        kepala = sekali("rev:" + cab, jeda, lambda: sh("git", "-C", REPO, "rev-parse", "-q", "--verify", "origin/" + cab))
    log = lokal["log"] if lokal is not None else log_main()
    gabung = commit_gabung(t["kode"], log)
    nama_a = a["agent"] if a else "–"
    st = {}
    ket = None
    pemberitahuan = None
    # Agent
    kode_a, k = None, None
    mulai = None
    if lokal is not None:
        kode_a, mulai = lokal["agent"]
        if kode_a == "kerja":
            st["Agent"] = ("◐", KUNING)
    elif a and a.get("tanya_pm"):
        kode_a = "tanya"
        st["Agent"] = ("⏸", KUNING)
        ket = f"{KUNING}▸ {nama_a} menunggu jawaban PM{R}"
    elif a and (k := keadaan_tercatat(a, proses_codex())):
        mulai = waktu(k["mulai"]).timestamp() if k["mulai"] else None
        label, kode_a, lama = status_agent(k)
        if kode_a == "kerja":
            st["Agent"] = ("◐", KUNING)
            kini = proses_agent(nama_a) or tahap(k, kode_a)
            ket = "\n".join(baris_progres(f"{KUNING}▸ {nama_a} {kini}{R}", *progres_agent(nama_a, k["mulai"]), W))
        elif kode_a == "tanya":
            st["Agent"] = ("⏸", KUNING)
            ket = f"{KUNING}▸ {nama_a} asking PM a question{R}"
        elif kode_a == "habis":
            st["Agent"] = ("⏸", MERAH)
            ket = f"{MERAH}▸ {nama_a} paused: Codex limit{R}"
        elif "Stalled" in label:
            st["Agent"] = ("◐", KUNING)
            ket = f"{KUNING}▸ {nama_a} quiet 15m+, PM checking{R}"
    if lokal is not None and kode_a in ("tanya", "habis"):
        st["Agent"] = ("⏸", MERAH if kode_a == "habis" else KUNING)
    if "Agent" not in st and not gabung and a and a.get("agent") == "—":
        st["Agent"] = ("✓", HIJAU) if kepala else ("◐", KUNING)
    if "Agent" not in st:
        st["Agent"] = ("✓", HIJAU) if (gabung or bukti_push or (kepala and kode_a in ("selesai", "diam"))) else ("○", D)
    if kode_a == "berhenti":
        ket = f"{D}▸ {nama_a} ○ Stopped{R}"
    # Push
    if gabung:
        st["Push"] = ("✓", HIJAU)
    elif a and kepala:
        lokal_sha = ref(cab, a.get("worktree", ""))
        belum = sekali("unpush:" + cab + ":" + lokal_sha, jeda, lambda: git(
            "rev-list", "--count", f"{kepala}..{lokal_sha}")) if lokal_sha and lokal_sha != kepala else "0"
        st["Push"] = ("◐", KUNING) if belum not in (None, "", "0") else ("✓", HIJAU) if kode_a != "kerja" or git("rev-list", "--count", f"origin/main..origin/{cab}") not in ("", "0") else ("○", D)
    else:
        st["Push"] = ("✓", HIJAU) if kepala and st["Agent"][0] == "✓" else ("○", D)
    # CI
    if gabung:
        st["CI"] = ("✓", HIJAU)
    elif st["Push"][0] == "✓":
        simbol, jalan = lokal["ci"](cab, kepala) if lokal is not None else ci_info(cab)
        st["CI"] = {"✅": ("✓", HIJAU), "❌": ("✗", MERAH), "⏳": ("◐", KUNING)}.get(simbol, ("○", D))
        if ket is None and simbol == "⏳":
            pemberitahuan = "ci_pending"
            j = next((j for j in runner_kerja.values() if j["cabang"] == cab and j["alur"] == "CI"), None)
            if j:
                ket = "\n".join(progres_tugas_ci("CI", j, biasa, W))
            else:
                ket = f"{KUNING}▸ CI queued{R}"
        elif ket is None and simbol == "❌":
            ket = f"{MERAH}▸ CI failed{R}"
            pemberitahuan = "ci_failed"
        elif ket is None and simbol == "–":
            ket = f"{KUNING}▸ waiting PM: run CI{R}"
            pemberitahuan = "ci_start"
    else:
        st["CI"] = ("○", D)
    # Main
    st["Main"] = ("○", D)
    if gabung:
        run = pilih_main(gabung, lokal.get("main", []) if lokal is not None else ci_main())
        simbol = simbol_run(run) if run else "⏳"
        st["Main"] = {"✅": ("✓", HIJAU), "❌": ("✗", MERAH), "⏳": ("◐", KUNING)}[simbol]
        if simbol == "❌":
            ket = f"{MERAH}▸ CI main failed{R}"
            pemberitahuan = "main_failed"
        elif simbol == "⏳":
            pemberitahuan = "main_pending"
            job = next((j for j in sorted(runner_kerja.values(), key=lambda j: j["job"] != "check")
                        if run and j.get("run") == run["databaseId"] and j["job"] != "pilih-runner"), None)
            ket = ("\n".join(progres_tugas_ci("CI main", job, biasa, W))
                   if job else f"{KUNING}▸ CI main queued{R}")
    if ket is None and not gabung and st["CI"][0] == "✓":
        ket = f"{KUNING}▸ waiting PM review + merge{R}"
        pemberitahuan = "review"
    # Staging
    rilis = (prod or {}).get(t["kode"].lower())
    if st["Main"][0] == "✓" and not (rilis and rilis.get("otomatis")):
        migrasi = lokal["migrasi"] if lokal is not None else migrasi_staging()
        runs = [r for r in migrasi if termasuk(gabung, r["headSha"])]
        if any(r["status"] == "completed" and r["conclusion"] == "success" for r in runs):
            st["Stg"] = ("✓", HIJAU)
        elif runs and runs[0]["status"] == "completed":
            st["Stg"] = ("✗", MERAH)
            ket = ket or f"{MERAH}▸ Staging deploy failed{R}"
        else:
            st["Stg"] = ("◐", KUNING)
            ket = ket or f"{KUNING}▸ deploying to Staging{R}"
    else:
        st["Stg"] = ("○", D)
    # OK owner dan rilis Prod
    giliran = "PM"
    if kode_a == "kerja" or (not gabung and st["Push"][0] == "○"
                             and kode_a not in ("selesai", "tanya", "habis")):
        giliran = "Agent"
    st["OK"] = ("○", D)
    st["Prod"] = ("○", D)
    if t["kode"].lower() in ok and st["Main"][0] == "✓":
        st["OK"] = ("✓", HIJAU)
        giliran, ket = "PM", f"{KUNING}▸ OK on Staging, waiting Prod release{R}"
        pemberitahuan = "release"
    elif st["Stg"][0] == "✓":
        st["OK"] = ("◐", ORANYE)
        giliran, ket = "Owner", f"{ORANYE}▸ waiting owner test on Staging{R}"
        pemberitahuan = "staging"
    if rilis is not None:
        pemberitahuan = "done" if rilis.get("dites") is True else "production"
        if rilis.get("dites") is True:
            st["Prod"] = ("✓", HIJAU)
            ket = f"{HIJAU}▸ Done otomatis{R}" if rilis.get("otomatis") else f"{HIJAU}▸ Done{R}"
        else:
            st["Prod"] = ("◐", ORANYE)
            giliran, ket = "Owner", f"{ORANYE}▸ live in Prod, waiting owner test{R}"
    if ket is None and a and a["agent"] == "—" and not gabung and not kepala:
        ket = f"{KUNING}▸ menunggu push{R}"
    if ket is None:
        ket = f"{D}▸ not started{R}"
    pendek = {"Agent": "Agt", "Push": "Psh"} if W < 46 else {}
    tanda = " ".join(cap(simbol, warna, pendek.get(n, n)) for n, (simbol, warna) in st.items())
    return tanda, ket, nama_a, dict(tahap=st, giliran=giliran, agent=kode_a, mulai=mulai, pemberitahuan=pemberitahuan)


def tanda_cek_pm(kini):
    try:
        with open(os.path.join(PROGRES, "pm-cek.txt"), encoding="utf-8") as f:
            jam = f.read(32).strip()
            diubah = os.fstat(f.fileno()).st_mtime
        if not re.fullmatch(r"(?:[01][0-9]|2[0-3]):[0-5][0-9]", jam):
            return "Orchestrator Checkpoint —"
    except (OSError, UnicodeError):
        return "Orchestrator Checkpoint —"

    detik = max(0, kini.timestamp() - diubah)
    if detik <= 35 * 60:
        return f"Orchestrator Checkpoint {jam} {HIJAU}✓{R}"
    warna = MERAH if detik > 60 * 60 else KUNING
    return f"{warna}Orchestrator Checkpoint {jam} ⚠ sudah {math.ceil(detik / 60)} mnt{R}"


LEBAR_PENUH = 150
WARNA_MODUL = "\033[48;2;76;55;105;38;2;234;220;255m"


def teks_panel(nilai):
    return " ".join("".join(c if c.isprintable() else " " for c in nilai).split()) if isinstance(nilai, str) else ""


def pasangan(kiri, kanan, W):
    if not kanan:
        return pas(kiri, W)
    return pas(kiri, W - lebar(kanan) - 1) + " " + kanan


def kotak(judul, isi, W, tinggi, ekor="", warna=D):
    kepala = f"{warna}┌─ {R}{B}{judul}{R}{warna} "
    kepala += "─" * (W - lebar(kepala) - lebar(ekor) - 1)
    awal = kepala + ekor + f"{warna}┐{R}"
    badan = [f"{warna}│ {R}{pas(baris, W - 4)}{warna} │{R}" for baris in isi + [""] * (tinggi - len(isi))]
    return [awal, *badan, f"{warna}└{'─' * (W - 2)}┘{R}"]


def berdampingan(*kolom):
    return [" ".join(baris) for baris in zip(*kolom)]


def lebar_kolom(W, jumlah):
    bagian, sisa = divmod(W - jumlah + 1, jumlah)
    return [bagian + (i < sisa) for i in range(jumlah)]


def label_modul(modul, W):
    return f"{WARNA_MODUL} {pas(modul, W).rstrip()} {R}"


def daftar_papan(papan, kunci):
    data = papan.get(kunci)
    return [d for d in data if isinstance(d, dict) and teks_panel(d.get("kode"))] if isinstance(data, list) else []


def antrean_agent(todo, aktif, ok):
    antre = []
    for t in todo:
        if t["kode"].lower() in aktif | ok or not isinstance(t.get("antre_sejak"), str):
            continue
        try:
            sejak = waktu(t["antre_sejak"])
        except ValueError:
            continue
        if sejak.tzinfo is None:
            sejak = sejak.replace(tzinfo=WIB)
        antre.append((t, sejak.timestamp()))
    return sorted(antre, key=lambda x: (
        x[0].get("tunggu_aba") is True, x[0].get("urgent") is not True, x[1],
    ))


def umur_antre(sejak, kini):
    menit = int(max(0, kini.timestamp() - sejak)) // 60
    return durasi(menit * 60) if menit >= 60 else f"{menit} mnt"


def isi_antrean_agent(antre, kini, W):
    tertahan = sum(t.get("tunggu_aba") is True for t, _ in antre)
    siap = len(antre) - tertahan
    judul_kanan = f" {siap} To Do" + (f" · {tertahan} Menunggu aba-aba" if tertahan else "") + " "
    baris = []
    for i, (t, sejak) in enumerate(antre[:4], 1):
        tunggu = t.get("tunggu_aba") is True
        label = kecil_penuh("tunggu aba-aba Owner" if tunggu else umur_antre(sejak, kini))
        tanda = f"{ORANYE}!{R}" if not tunggu and t.get("urgent") is True else " "
        baris.append(pasangan(f"{i}{tanda} {pas(teks_panel(t['kode']), 11)} {teks_panel(t.get('judul'))}", label, W))
    if len(antre) > 4:
        baris.append(kecil_penuh(f"+{len(antre) - 4} more"))
    if antre:
        pesan = "Nomor 1 jalan begitu ada agent kosong." if siap else "Menunggu aba-aba Owner."
        baris += ["", kecil_penuh(pesan)]
    else:
        baris.append(kecil_penuh("Empty"))
    return baris, judul_kanan


def kotak_agent(nama, tugas, a, keadaan_agent, agen, kerja, biasa, ok, prod, W):
    ruang = W - 4
    k = keadaan_agent.get(nama, {})
    status, kode, _ = status_agent(k) if k else (f"{D}○ Siaga{R}", "diam", None)
    if kode == "kerja":
        status = f"{KUNING}● working{R}"
    isi = [status]
    if tugas:
        judul = textwrap.wrap(teks_panel(tugas["kode"] + " " + tugas["judul"]), ruang)
        nama_tugas = [pas(baris, ruang).rstrip() for baris in (judul[:1] + [" ".join(judul[1:])])]
        if tugas.get("path"):
            nama_tugas = [tautan(baris, tugas["path"]) for baris in nama_tugas if baris]
        isi += (nama_tugas + [""])[:2]
        tahap_tugas, kegiatan, _, _ = status_tugas(tugas, agen, kerja, biasa, ruang, ok=ok, prod=prod)
        tahap_tugas = tahap_tugas.replace("Agent", "Agt").replace("Push", "Psh")
        isi += ["  ".join(tahap_tugas.split())]
        ringkas = kegiatan.splitlines()
        batas = 2 if k.get("peringatan") else 3
        if len(ringkas) > batas:
            ringkas = ringkas[:batas - 1] + [ringkas[-1]]
        isi += ringkas
    else:
        isi += [f"{D}No open task{R}"]
    if k.get("peringatan"):
        isi.append(f"{KUNING}⚠ {k['peringatan']}{R}")
    model = teks_panel(k.get("model"))
    effort = teks_panel(k.get("effort"))
    info = pantau_agent.label_model_agen(a) if pantau_agent else ""
    if not info:
        info = model + ("·" + ({"low": "L", "medium": "M", "high": "H", "xhigh": "X"}.get(effort, effort)) if model and effort else "")
    lebar_info = min(26, W - lebar(nama) - 7)
    ekor = f" {pas(info, lebar_info).rstrip()} " if info and lebar_info > 0 else ""
    return kotak(nama, isi, W, 7, ekor)


def ci_penuh(W, snapshot, biasa, kini):
    runners, kerja, antre, selesai = snapshot
    run = ci_main_teruji(ci_main())
    if run:
        status = simbol_run(run)
        aktif = "queued" if run["status"] in ANTRE else "running"
        tanda = {"✅": f"{HIJAU}✓ passed", "❌": f"{MERAH}✗ failed", "⏳": f"{KUNING}◐ {aktif}"}[status]
        out = [f"main      {tanda}{R} {D}{run['headSha'][:7]}{R}"]
    else:
        out = [f"main      {D}○ none{R}"]
    laptop = sorted((r for r in runners if any(l["name"] == "ssn" for l in r.get("labels", []))),
                    key=lambda r: r["name"])
    aktif, menit = gh_limpah()
    hosted = min((j for j in kerja.values() if j.get("hosted") and j["job"] != "pilih-runner" and j["alur"] == "CI"),
                 key=lambda j: (j["job"] != "check", j["mulai"]), default=None)

    for i in range(3):
        runner = laptop[i] if i < min(2, len(laptop)) else {}
        if i == 2:
            job = hosted
            keterangan = ("GitHub, " + (str(menit) if menit is not None else "?") + f"/{GH_BATAS} menit bulan ini"
                          if aktif else "GitHub")
            diam = (f"{MERAH}! limit{R}" if aktif and menit is not None and menit >= GH_BATAS else
                    f"{D}○ standby{R}" if aktif else f"{D}– off{R}")
        else:
            job = kerja.get(runner.get("name"))
            keterangan = ""
            diam = f"{D}○ idle{R}" if runner.get("status") == "online" else f"{MERAH}✖ down{R}"
        nama = f"Runner {i + 1}"
        if job:
            kode = teks_panel(job["cabang"]).removeprefix("codex/")
            persen, _ = progres_ci(job, biasa)
            n = min(40, W // 2)
            penuh = round(n * persen / 100)
            bar = f"{KUNING}{'█' * penuh}{R}{D}{'░' * (n - penuh)}{R}"
            out.append(f"{nama:<10}{KUNING}● {pas(kode, 14)}{R} {bar} {KUNING}{persen:3.0f}%{R}")
            langkah = langkah_runner(job, W - 10)[0]
            out.append(pasangan(" " * 10 + langkah, D + keterangan + R if keterangan else "", W))
        else:
            out.append(pasangan(f"{nama:<10}{diam}", D + keterangan + R if keterangan else "", W))

    antre = sorted((t for t in antre if t[1] in ("CI", "Migrasi ssn-staging")), key=lambda t: t[2])
    if antre:
        out += [D + "─" * W + R, pasangan(B + "CI QUEUE" + R, KUNING + f"{len(antre)} waiting" + R, W)]
        for i, (cabang, alur, sejak) in enumerate(antre[:4], 1):
            jenis = "migrasi Staging" if alur == "Migrasi ssn-staging" else "tes sesudah gabung" if cabang == "main" else "tes cabang"
            out.append(pasangan(f"{i}  {pas(teks_panel(cabang).removeprefix('codex/'), 23)} {D}{jenis}{R}",
                                D + umur_antre(sejak, kini) + R, W))
        if len(antre) > 4:
            out.append(kecil_penuh(f"+{len(antre) - 4} more"))
    hasil = [f"{HIJAU + '✓' if r['conclusion'] == 'success' else MERAH + '✗'}{R} "
             + pas(teks_panel(r["headBranch"]).removeprefix("codex/"), 18).rstrip() for r in selesai[:3]]
    out += [D + "─" * W + R, kecil_penuh("Terakhir  ") + ("   ".join(hasil) or kecil_penuh("—"))]
    return out


def kecil_penuh(teks):
    return D + teks + R


def cabang_ongoing():
    """Cabang dengan pekerjaan yang belum termuat di main, dalam satu pembacaan Git."""
    def ambil():
        out = sh("git", "-C", REPO, "for-each-ref", "--no-merged=origin/main",
                 "--format=%(refname:strip=3) %(objectname) %(committerdate:unix)", "refs/remotes/origin/codex/")
        hasil = {}
        for baris in out.splitlines():
            bagian = baris.split()
            if len(bagian) == 3 and bagian[2].isdigit():
                hasil[bagian[0]] = (bagian[1], int(bagian[2]))
        return hasil
    return sekali("cabang-ongoing", 30, ambil) or {}


def modul_ongoing(t, metadata):
    pilihan = teks_panel(metadata.get("modul"))
    if not pilihan and t.get("path"):
        def modul_brief():
            with open(t["path"], encoding="utf-8") as berkas:
                isi = berkas.read()
            tanda = re.search(r"\bModul +(Finance|HRD|CK|Platform)\b", isi, re.I)
            if tanda:
                return tanda[1]
            tautan_modul = re.findall(r"(?:docs/|(?:\.\./)+)modul/([\w-]+)/", isi)
            return max(dict.fromkeys(tautan_modul), key=tautan_modul.count) if tautan_modul else ""
        pilihan = sekali("modul-ongoing:" + t["path"], 30, modul_brief) or ""
    return {"produksi-ck": "CK", "ck": "CK", "hrd": "HRD", "finance": "Finance",
            "platform/alat pm": "Platform", "platform": "Platform", "alat pm": "Platform"}.get(
                pilihan.casefold(), pilihan or "—")


def kotak_ongoing(W, kini, papan, agen, brief, ok, prod, kerja, biasa):
    ruang = W - 4
    lebar_kode, lebar_judul, lebar_modul, lebar_agent, lebar_tahap, lebar_umur = 10, ruang // 4, 12, 6, 37, 9
    lebar_ket = ruang - sum((lebar_kode, lebar_judul, lebar_modul, lebar_agent, lebar_tahap, lebar_umur)) - 6

    calon = {}
    for t in brief:
        calon.setdefault(t["kode"].lower(), t)
    aktif = {k.lower(): (k, a) for k, a in agen.items()}
    for k, (kode, a) in aktif.items():
        calon.setdefault(k, dict(kode=kode, judul=teks_panel(a.get("judul")), path=None))

    log = log_main()
    cabang = cabang_ongoing()
    metadata = {t["kode"].lower(): t for bagian in ("todo", "blocked") for t in daftar_papan(papan, bagian)}
    hasil = []
    for k, t in calon.items():
        if k in ok or prod.get(k, {}).get("dites") is True:
            continue
        kode, agent = aktif.get(k, (t["kode"], {}))
        nama_cabang = agent.get("cabang", "codex/" + k)
        sha, sejak = cabang.get(nama_cabang, ("", 0))
        gabung = commit_gabung(kode, log)
        if not (agent or sha or gabung):
            continue
        tahapan, ket, _, data = status_tugas(dict(t, kode=kode), agen, kerja, biasa, 44,
                                             ok=ok, prod=prod, bukti_push=sha)
        status = data["tahap"]
        ditugaskan = agent.get("agent") not in (None, "—")
        if not ditugaskan and (status["Agent"][0] == "○" or
                                (status["Agent"][0] == "⏸" and data["mulai"] is None and not sha)):
            continue
        giliran = data["giliran"] == "Owner"
        gagal = any(simbol == "✗" for simbol, _ in status.values()) or data["agent"] == "habis"
        rincian = ket.splitlines()
        ket = next((b for b in rincian if ANSI.sub("", b).startswith("Step ")), rincian[0])
        hasil.append((0 if giliran else 2 if gagal else 1, t, agent, nama_cabang, tahapan,
                      ket, data["mulai"] or sejak, gabung))

    hasil.sort(key=lambda x: x[0])
    if not hasil:
        return kotak("ONGOING TASK", [kecil_penuh("No open tasks")], W, 1, " 0 berjalan ")
    isi = [kecil_penuh(" ".join((
        pas("Tugas", lebar_kode + lebar_judul + 1), pas("Modul", lebar_modul),
        pas("Agent", lebar_agent), pas("Tahap", lebar_tahap), pas("Keterangan", lebar_ket),
        "Lama".rjust(lebar_umur),
    )))]
    for urut, t, agent, nama_cabang, tahap, ket, sejak, gabung in hasil[:8]:
        kode = t["kode"]
        judul = pas(teks_panel(t["judul"]), lebar_judul).rstrip()
        ruang_judul = lebar_judul - lebar(judul)
        judul = tautan(judul, t["path"], garis_bawah=True) if t.get("path") and judul else judul
        chip = label_modul(modul_ongoing(t, agent if agent.get("modul") else metadata.get(kode.lower(), {})),
                          lebar_modul - 2)
        link = ""
        if urut == 0 and kode.lower() not in prod and re.fullmatch(r"codex/[a-z0-9][a-z0-9-]*", nama_cabang):
            url = "https://" + nama_cabang.replace("/", "-") + "-stag.sngroup.workers.dev"
            link = " " + tautan("stag link", url, web=True)
        warna = ORANYE if urut == 0 else MERAH if urut == 2 else KUNING
        ringkas = warna + pas(ANSI.sub("", ket), lebar_ket - lebar(link)).rstrip() + R + link
        if not sejak and gabung:
            cap_waktu = sekali("waktu-gabung:" + gabung, 600, lambda: sh(
                "git", "-C", REPO, "show", "-s", "--format=%ct", gabung))
            sejak = int(cap_waktu) if cap_waktu and cap_waktu.isdigit() else 0
        umur = durasi(kini.timestamp() - sejak) if sejak else "—"
        isi.append(" ".join((
            B + pas(teks_panel(kode), lebar_kode) + R, judul + " " * ruang_judul,
            pas(chip, lebar_modul), pas(teks_panel(agent.get("agent")) or "—", lebar_agent),
            pas(" ".join(tahap.split()), lebar_tahap), pas(ringkas, lebar_ket), umur.rjust(lebar_umur),
        )))
    if len(hasil) > 8:
        isi.append(kecil_penuh(f"+{len(hasil) - 8} more"))
    return kotak("ONGOING TASK", isi, W, len(isi), f" {len(hasil)} berjalan ")


def kotak_para_agent(W, agen, keadaan_agent, brief, ok, prod, kerja, biasa, nama_agen=None):
    per_agent = {a["agent"]: (kode, a) for kode, a in agen.items()}
    tugas = {t["kode"]: t for t in brief}
    nama_agen = nama_agen or pantau_agent.nama_slot_panel(per_agent, 6)
    jumlah = 1
    if W >= LEBAR_PENUH - 1:
        jumlah = 3
    elif W >= 60:
        jumlah = 2
    ukuran = lebar_kolom(W, jumlah)
    layar = []
    for awal in range(0, len(nama_agen), jumlah):
        kotak_baris = []
        for nama, lebar_agent in zip(nama_agen[awal:awal + jumlah], ukuran):
            kode, a = per_agent.get(nama, ("", {}))
            t = tugas.get(kode) or (dict(kode=kode, judul=teks_panel(a.get("judul"))) if kode else None)
            kotak_baris.append(kotak_agent(nama, t, a, keadaan_agent, agen, kerja, biasa,
                                          ok, prod, lebar_agent))
        layar.extend(baris + " " * (W - lebar(baris)) for baris in berdampingan(*kotak_baris))
    return layar


def render_penuh(W, kini, papan, n_todo, n_blok, agen, keadaan_agent, brief, ok, prod, snapshot, biasa, mulai=(), peringatan=(), model=(), nama_agen=None):
    out = [pasangan(B + "SSN PLATFORM · PANTAU" + R, tanda_cek_pm(kini) + f"   {D}{kini:%H:%M:%S}{R}", W), ""]
    out += list(model)
    out += kotak_para_agent(W, agen, keadaan_agent, brief, ok, prod, snapshot[1], biasa, nama_agen) + [""]
    kiri, kanan = lebar_kolom(W, 2)
    antre = antrean_agent(daftar_papan(papan, "todo"), {k.lower() for k, a in agen.items() if not a.get("awal")} | set(mulai), ok | prod.keys())
    baris, judul_kanan = isi_antrean_agent(antre, kini, kiri - 4)
    ci = ci_penuh(kanan - 4, snapshot, biasa, kini)
    tinggi = max(len(baris), len(ci))
    out += berdampingan(kotak("AGENT QUEUE", baris, kiri, tinggi, judul_kanan),
                        kotak("CI (automated tests)", ci, kanan, tinggi)) + [""]

    sedang = {t["kode"]: dict(agent="—", cabang="codex/" + t["kode"].lower())
              for t in brief if t["kode"].lower() in mulai}
    out += kotak_ongoing(W, kini, papan, {**sedang, **agen}, brief, ok, prod, snapshot[1], biasa)
    isi_papan = (f"To Do {B}{n_todo}{R}    Blocked {B}{n_blok}{R}    "
                 f"Staging {B}{len(ok - prod.keys())}{R}  {D}menunggu rilis Prod{R}")
    done_alat = sum(r.get("otomatis") is True for r in prod.values())
    if done_alat:
        isi_papan += f"    Done alat {B}{done_alat}{R}"
    if peringatan:
        isi_papan += f"    {KUNING}⚠ {len(peringatan)} catatan status berbeda{R}"
    out += kotak("PAPAN", [isi_papan], W, 1)
    out += ["", pasangan(f"{HIJAU}✓{R} done  {KUNING}◐{R} running  {ORANYE}◐{R} you  {MERAH}✗{R} failed  ○ not yet",
                         f"{D}Every {JEDA}s · Cmd+click judul = brief{R}", W)]
    return "\n".join(out)


def tampil():
    try:
        with open(DAFTAR) as f:
            daftar = json.load(f)
    except (OSError, ValueError):
        daftar = []
    daftar = [a for a in daftar if isinstance(a, dict) and a.get("agent") and all(
        isinstance(a.get(k, ""), str) for k in ("agent", "brief", "cabang")
    )] if isinstance(daftar, list) else []
    daftar = list(pantau_agent.agen_terdaftar(daftar).values())
    nama_agen = pantau_agent.nama_slot_panel((a["agent"] for a in daftar), 6)
    lebar_terminal = shutil.get_terminal_size((80, 24)).columns
    W = max(24, min(100, lebar_terminal - 1))
    garis = D + "─" * W + R
    kini = datetime.now(WIB)
    jam = f"{kini:%H:%M:%S}"
    daftar_tugas = daftar_brief()
    try:
        with open(PAPAN) as f:
            pj = json.load(f)
    except (OSError, ValueError):
        pj = {}
    pj = pj if isinstance(pj, dict) else {}
    dikenal = pantau_agent.kode_tugas_papan(pj)
    dikenal.update((t["kode"].lower(), t["kode"]) for t in daftar_tugas)
    for a in daftar:
        if a.get("judul") != "Siaga":
            a["cabang"] = cabang_agent(a)
            a["brief"] = pantau_agent.kode_tugas_agent(a, dikenal)
    ps = proses_codex() if daftar else None
    log, riwayat = log_main(), ci_main()
    siaga = {a["agent"]: agent_siaga(a, log, riwayat, ps) for a in daftar}
    if ps is not None and any(a.get("awal") for a in daftar):
        # Satu pembacaan proses untuk semua agent yang punya baseline.
        def status_p21h():
            try:
                return {a["agent"]: pantau_agent.status_agent(a, ps)[0] for a in daftar if a.get("awal")}
            except (RuntimeError, OSError, ValueError, subprocess.TimeoutExpired):
                return {}

        status_baru = sekali("status-p21h", JEDA, status_p21h) or {}
        daftar = [dict(a, tanya_pm=a.get("judul") != "Siaga" and status_baru.get(a["agent"]) == "TANYA") for a in daftar]
    agen = {}
    for a in daftar:
        if not siaga[a["agent"]][0] and (kode := a.get("brief")):
            agen[kode] = a
    runners, kerja, antre, selesai = ci_laptop() or ([], {}, [], [])
    durasi_biasa = [x for x in (lama_kerja(r["databaseId"]) for r in selesai) if x and x > 120]
    biasa = sorted(durasi_biasa)[len(durasi_biasa) // 2] if durasi_biasa else 1800

    pemisah = D + "┄" * W + R
    ok = {kode.lower() for kode in tugas_ok()}
    prod = tugas_prod()
    prod_tercatat = set(prod)
    aktif = {kode.lower() for kode in agen}
    todo = {x["kode"].lower(): x for x in daftar_papan(pj, "todo")}
    calon_tambahan = {k: t for k, t in todo.items()}
    for kode, a in agen.items():
        calon_tambahan.setdefault(kode.lower(), dict(a, kode=kode))
    ada_berkas = {t["kode"].lower() for t in daftar_tugas}
    daftar_tugas = daftar_tugas + [
        dict(t, judul=teks_panel(t.get("judul")), path=None) for k, t in calon_tambahan.items() if k not in ada_berkas
    ]
    blocked = {x["kode"].lower() for x in daftar_papan(pj, "blocked")}
    pemilik = {k.lower(): a for k, a in agen.items()}
    mulai = {k for k in todo if commit_gabung(k, log)
             or mulai_cabang(pemilik.get(k, {}).get("cabang", "codex/" + k), pemilik.get(k))}
    antre_lama = {k for k, a in pemilik.items() if not a.get("awal")}
    mulai_atau_aktif_lama = mulai | antre_lama
    for t in daftar_tugas:
        k = t["kode"].lower()
        if k not in prod and (rilis := selesai_otomatis(t["kode"], log, riwayat)):
            prod[k] = rilis
    peringatan = {k: catatan for k in prod if (catatan := status_berkas(
        k, log, riwayat, prod[k], todo=k in todo, prod=k in prod_tercatat, blocked=k in blocked))}
    terbuka = [t for t in daftar_tugas if t["kode"].lower() not in ok]
    disetujui_aktif = [t for t in daftar_tugas if t["kode"].lower() in ok and t["kode"].lower() in aktif]
    tugas = [t for t in disetujui_aktif + terbuka if t["kode"].lower() in aktif | mulai_atau_aktif_lama
             and prod.get(t["kode"].lower(), {}).get("dites") is not True][:len(daftar)]
    n_todo = len(todo.keys() - mulai_atau_aktif_lama - ok - prod.keys() - blocked)
    n_blok = len(blocked - {k for k, rilis in prod.items() if rilis.get("otomatis")})
    out = [B + "AGENTS" + R + " " * (W - 6 - len(jam)) + D + jam + R]
    out.append(pemisah)
    status_papan, keadaan_agent = {}, {}
    for a in daftar:
        otomatis, beda = siaga[a["agent"]]
        k = keadaan_tercatat(a, ps)
        if a.get("judul") == "Siaga" and beda:
            k = dict(mulai=kini.isoformat(), terakhir=kini.timestamp())
        if a.get("tanya_pm") or otomatis or beda:
            k = dict(k, tanya_pm=a.get("tanya_pm"), siaga=otomatis, peringatan=beda)
        keadaan_agent[a["agent"]] = k
        cab = a.get("cabang", "").removeprefix("codex/").lower()
        if k:
            status_papan[a["agent"]] = dict(cabang=cab, brief=a.get("brief", ""), status=status_agent(k)[1],
                                           terakhir=k.get("terakhir"),
                                           mulai=waktu(k["mulai"]).timestamp() if k.get("mulai") else None)
    simpan_status_agent_papan(dict(waktu=time.time(), agents=status_papan, main=riwayat))
    model = sekali('status_model', 60, lambda: model_orchestrator.status_model(ALAT)) or {}
    pesan_model = ' · '.join(model_orchestrator.pesan(model))
    if lebar_terminal >= LEBAR_PENUH:
        return render_penuh(lebar_terminal - 1, kini, pj, n_todo, n_blok, agen, keadaan_agent,
                            daftar_tugas, ok, prod, (runners, kerja, antre, selesai), biasa, mulai, peringatan,
                            bungkus_warna(pesan_model, lebar_terminal - 1), nama_agen)
    out += kotak_para_agent(W, agen, keadaan_agent, daftar_tugas, ok, prod, kerja, biasa, nama_agen)
    out += bungkus_warna(tanda_cek_pm(kini), W)
    out += bungkus_warna(pesan_model, W)
    out += [garis, "", B + "CI" + R]
    out += bagian_ci(W, True, biasa, ringkas=True, agen={a["agent"]: a for a in daftar})[1:]
    out += [garis, "", B + "ONGOING TASK" + R, pemisah]
    if not tugas:
        out.append(D + "No open tasks" + R)
    for i, t in enumerate(tugas[:8]):
        if i:
            out.append(pemisah)
        tambahan = {t["kode"]: dict(agent="—", cabang="codex/" + t["kode"].lower())}
        tanda_tahap, ket, _, _ = status_tugas(t, {**tambahan, **agen}, kerja, biasa, W, ok=ok, prod=prod)
        ringkas = {"P14z3": "Satuan & harga beli", "P14z2": "Cek harga faktur", "P15e": "Form & validasi HRD"}
        judul = textwrap.wrap(f"{t['kode']} {ringkas.get(t['kode'], t['judul'])}", W)
        for baris in judul[:1] + ([pas(" ".join(judul[1:]), W).rstrip()] if len(judul) > 1 else []):
            out.append(tautan(baris, t["path"]) if t.get("path") else baris)
        baris = ""
        for tanda in tanda_tahap.split():
            if baris and lebar(baris) + 1 + lebar(tanda) > W:
                out.append(baris)
                baris = ""
            baris += (" " if baris else "") + tanda
        out.append(baris)
        for baris in ket.splitlines():
            out += bungkus_warna(baris, W)
    if peringatan:
        out += [f"{KUNING}⚠ {len(peringatan)} catatan status berbeda{R}"]
    done_alat = sum(r.get("otomatis") is True for r in prod.values())
    out += [pemisah, D + f"To Do {n_todo} · Blocked {n_blok}" + (f" · Done alat {done_alat}" if done_alat else "") + R]
    out += [garis, f"{HIJAU}✓{R} done · {KUNING}◐{R} running · {ORANYE}◐{R} you", f"{MERAH}✗{R} failed · ○ not yet"]
    out += bungkus_warna(D + f"Every {JEDA}s · Cmd+click title = brief" + R, W)
    return "\n".join(out)


def main():
    if "--sekali" in sys.argv:
        gh_limpah()
        if _gh_thread is not None:
            _gh_thread.join()
        print(tampil())
        return
    try:
        sys.stdout.write("\033[?25l")
        versi = os.path.getmtime(__file__)
        while True:
            if os.path.getmtime(__file__) != versi:
                # Skrip diubah PM: muat ulang sendiri, owner tidak perlu Ctrl+C lalu jalankan lagi.
                sys.stdout.write("\033[?25h")
                sys.stdout.flush()
                os.execv(sys.executable, [sys.executable, os.path.abspath(__file__)] + sys.argv[1:])
            layar = tampil()
            sys.stdout.write("\033[H\033[2J" + layar + "\n")
            sys.stdout.flush()
            time.sleep(JEDA)
    except KeyboardInterrupt:
        pass
    finally:
        sys.stdout.write("\033[?25h\n")


if __name__ == "__main__":
    main()
