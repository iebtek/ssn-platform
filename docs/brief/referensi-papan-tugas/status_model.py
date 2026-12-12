"""Status model Orchestrator dari bukti Magpie, tanpa menyalin riwayat."""
import csv
from datetime import datetime, timedelta, timezone
import io
import json
from pathlib import Path
import re
import subprocess
from uuid import UUID

MAGPIE = "/Applications/magpie.app/Contents/MacOS/magpie"
WIB = timezone(timedelta(hours=7))
BUKTI_MAKS = timedelta(hours=2)
KUOTA_MAKS = timedelta(minutes=15)
RIWAYAT = timedelta(hours=24)
SONNET = re.compile(r"(?:claude/)?claude-sonnet-[0-9]+(?:-[0-9]+)*", re.I)
ASTRA = re.compile(r"(?:codex/)?gpt-6\.2-astra", re.I)
SOL = re.compile(r"(?:codex/)?gpt-6\.2-sol", re.I)
MODEL_TERCATAT = ((SONNET, "sonnet"), (ASTRA, "astra"), (SOL, "sol"))
NAMA_CADANGAN = {"astra": "GPT-6.2-Astra", "sol": "GPT-6.2-Sol"}


def waktu(nilai):
    try:
        hasil = datetime.fromisoformat(nilai.replace("Z", "+00:00"))
        return hasil if hasil.tzinfo else None
    except (AttributeError, ValueError):
        return None


def sesi_uuid(nilai):
    try:
        return UUID(nilai)
    except (AttributeError, TypeError, ValueError):
        return None


def bukti_permintaan(baris, sesi, kini):
    if sesi is None:
        return {}
    hasil = {}
    for row in baris:
        # Magpie memberi kind pada panggilan internal walau memakai UUID sesi yang sama.
        if row.get("kind") != "":
            continue
        if row.get("agent") != "claude" or sesi_uuid(row.get("session")) != sesi:
            continue
        if not re.fullmatch(r"2\d\d", row.get("status") or "") or not SONNET.fullmatch(row.get("requested_model") or ""):
            continue
        # Flag dari CSV berupa teks. Nilai tak dikenal tidak membuktikan sukses.
        if any((row.get(kolom) or "").strip().lower() not in {"", "false", "0"}
               for kolom in ("error", "rejected")):
            continue
        jam = waktu(row.get("time"))
        if not jam or not kini - RIWAYAT <= jam <= kini:
            continue
        penjawab = row.get("served_model") or ""
        model = next((nama for pola, nama in MODEL_TERCATAT if pola.fullmatch(penjawab)), "lain")
        hasil.setdefault(jam, set()).add(model)
    return hasil


def baca_kuota(daftar, kini):
    if not isinstance(daftar, list):
        return None, None
    akun = [a for a in daftar if isinstance(a, dict) and a.get("kind") == "subscription"
            and a.get("provider") == "claude"]
    waktu_pulih = []
    belum_pasti = False
    for a in akun:
        dicatat = waktu(a.get("readAt"))
        windows = a.get("windows")
        if a.get("error") or not dicatat or not kini - KUOTA_MAKS <= dicatat <= kini or not windows:
            belum_pasti = True
            continue
        penuh = []
        for window in windows:
            if not isinstance(window, dict) or type(window.get("used")) not in (int, float):
                belum_pasti = True
                break
            if window["used"] >= 100:
                reset = waktu(window.get("resetsAt"))
                if not reset or reset <= kini:
                    belum_pasti = True
                    break
                penuh.append(reset)
        else:
            if not penuh:
                return "available", None
            waktu_pulih.append(max(penuh))
    if akun and not belum_pasti and waktu_pulih:
        return "exhausted", min(waktu_pulih)
    return None, None


def simpulkan(baris, daftar_kuota, sesi, kini):
    kuota, pulih = baca_kuota(daftar_kuota, kini)
    bukti = bukti_permintaan(baris, sesi, kini)
    hasil = {"state": "unknown", "quota": kuota}
    if pulih:
        hasil["quotaResetAt"] = pulih.isoformat()
    if not bukti:
        return hasil
    jam = max(bukti)
    if kini - jam > BUKTI_MAKS:
        return hasil
    terakhir = bukti[jam]
    if len(terakhir) != 1:
        return hasil
    model_terakhir = next(iter(terakhir))
    if model_terakhir in NAMA_CADANGAN:
        hasil.update(state="pending" if kuota == "available" else "backup",
                     confirmedAt=jam.isoformat(), fallbackModel=model_terakhir)
    elif model_terakhir == "sonnet":
        sonnet_pertama = jam
        for t in sorted(bukti, reverse=True)[1:]:
            model = bukti[t]
            if model == {"sonnet"}:
                sonnet_pertama = t
                continue
            cadangan = next(iter(model)) if len(model) == 1 else None
            if cadangan in NAMA_CADANGAN:
                hasil.update(state="recovered", confirmedAt=sonnet_pertama.isoformat(), fallbackModel=cadangan)
                return hasil
            break
        hasil.update(state="claude", confirmedAt=jam.isoformat())
    return hasil


def pesan(status):
    state = status.get("state")
    jam = waktu(status.get("confirmedAt"))
    cap = f"{jam.astimezone(WIB):%H.%M} WIB" if jam else ""
    pulih = waktu(status.get("quotaResetAt"))
    perkiraan = f" Perkiraan kuota Claude pulih pukul {pulih.astimezone(WIB):%H.%M} WIB." if pulih else ""
    penjawab = NAMA_CADANGAN.get(status.get("fallbackModel"), "Codex")
    if state == "backup":
        return "Cadangan Codex aktif", f"Balasan Orchestrator dilayani {penjawab} pukul {cap}." + perkiraan
    if state == "pending":
        return "Kuota Claude tersedia", f"Balasan terakhir memakai cadangan {penjawab} pukul {cap}. Menunggu konfirmasi model pada permintaan berikutnya."
    if state == "recovered":
        return "Kembali ke Claude Sonnet", f"Balasan Orchestrator terkonfirmasi pukul {cap}."
    if state == "claude":
        return "Claude Sonnet aktif", f"Balasan Orchestrator terkonfirmasi pukul {cap}."
    if status.get("quota") == "exhausted":
        return "Kuota Claude habis", "Model penjawab Orchestrator belum terkonfirmasi." + perkiraan
    return "Status model belum diketahui", "Belum ada bukti terbaru untuk sesi Orchestrator."


def perintah(*args):
    return subprocess.run([MAGPIE, *args], capture_output=True, check=True, text=True,
                          timeout=8, stdin=subprocess.DEVNULL).stdout


def status_model(alat, kini=None):
    try:
        sesi = sesi_uuid((Path(alat) / "orchestrator-session.txt").read_text(encoding="utf-8").strip())
    except (OSError, UnicodeError):
        sesi = None
    try:
        perintah("healthcheck")
        mentah = perintah("usage", "--csv", "--last", "24h") if sesi else ""
        kuota = json.loads(perintah("quota", "claude", "--json"))
        return simpulkan(csv.DictReader(io.StringIO(mentah)), kuota, sesi, kini or datetime.now(timezone.utc))
    except (OSError, subprocess.SubprocessError, ValueError, csv.Error):
        return {"state": "unknown", "quota": None}
