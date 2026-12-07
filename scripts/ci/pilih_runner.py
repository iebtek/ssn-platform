"""Pilih runner CI dari status laptop dan pemakaian Actions akun Owner."""
from datetime import datetime, timezone
import json
import math
import os
from urllib.error import HTTPError
from urllib.parse import urlencode
from urllib.request import Request, urlopen


BATAS_MENIT = 1500
# 192 percobaan CI per 7 hari, dibulatkan menjadi 855 pemanggilan satu menit per 31 hari.
CADANGAN_PEMILIH = 855
# Pemilih 3, check 35, empat job 24, laporan 5, dan 8 menit untuk pembulatan/cleanup.
CADANGAN_HOSTED = 147
CADANGAN_BUKTI_HOSTED = 36
LABEL_LAPTOP = {"self-hosted", "macos", "arm64", "ssn"}
STATUS_AKTIF = ("queued", "in_progress")
WORKFLOWS = {".github/workflows/ci.yml", ".github/workflows/staging.yml"}


def github_api(token):
    def get(path, **params):
        request = Request(
            f"https://api.github.com{path}?{urlencode(params)}",
            headers={
                "Accept": "application/vnd.github+json",
                "Authorization": f"Bearer {token}",
                "X-GitHub-Api-Version": "2026-03-10",
            },
        )
        with urlopen(request, timeout=8) as response:
            return json.load(response)
    return get


def daftar(get, path, kunci, **params):
    for page in range(1, 11):
        respons = get(path, per_page=100, page=page, **params)
        items = respons[kunci]
        if not isinstance(items, list) or type(respons["total_count"]) is not int:
            raise ValueError("Daftar API tidak valid")
        yield from items
        if page * 100 >= respons["total_count"]:
            return
    raise ValueError("Daftar API melebihi batas halaman")


def menit_actions(get, owner, sekarang):
    items = get(
        f"/users/{owner}/settings/billing/usage",
        year=sekarang.year,
        month=sekarang.month,
    )["usageItems"]
    if not isinstance(items, list):
        raise ValueError("Laporan billing tidak valid")
    total = 0
    for item in items:
        if item["product"].casefold() != "actions" or item["unitType"].casefold() != "minutes":
            continue
        jumlah = item["quantity"]
        if type(jumlah) not in (int, float) or not math.isfinite(jumlah) or jumlah < 0:
            raise ValueError("Jumlah menit tidak valid")
        total += jumlah
    return total


def antrean_laptop(get, repo, run_id):
    """Hitung run laptop dan run lain yang bisa masih memakai jatah hosted."""
    run_laptop = {status: set() for status in STATUS_AKTIF}
    dilihat = {run_id}
    hosted = set()
    for status in STATUS_AKTIF:
        for run in daftar(get, f"{repo}/actions/runs", "workflow_runs", status=status):
            id_lain = run["id"]
            if id_lain in dilihat or run["path"].split("@", 1)[0] not in WORKFLOWS:
                continue
            dilihat.add(id_lain)
            for job in daftar(get, f"{repo}/actions/runs/{id_lain}/jobs", "jobs"):
                labels = {label.casefold() for label in job["labels"]}
                if job["status"] in run_laptop and LABEL_LAPTOP.issubset(labels):
                    run_laptop[job["status"]].add(id_lain)
                # Pemilih atau job hosted yang sudah mulai bisa belum tercatat di billing.
                if "ubuntu-24.04" in labels and job.get("conclusion") != "skipped":
                    hosted.add(id_lain)
    return len(run_laptop["queued"]), len(run_laptop["in_progress"]), len(hosted)


def galat_api(bagian, error):
    # Hanya kategori aman, tanpa mencetak respons, header, atau isi exception.
    status = f"HTTP {error.code}" if isinstance(error, HTTPError) else type(error).__name__
    return f"API {bagian}, {status}"


def pilih_runner(get, repository, run_id, ci_runner, sekarang, cadangan_di_github=False):
    if ci_runner == "github":
        return "github", ["Pemaksaan Ubuntu lewat CI_RUNNER.", "Menit Actions bulan ini: tidak diperiksa (override)."]
    owner, _ = repository.split("/")
    repo = f"/repos/{repository}"
    try:
        menit = menit_actions(get, owner, sekarang)
    except (OSError, ValueError, KeyError, TypeError, AttributeError, OverflowError) as error:
        return "laptop", ["Menit Actions bulan ini: tidak tersedia (" + galat_api("billing", error) + ")."]
    ringkasan = [f"Menit Actions bulan ini (UTC): {menit:g} / {BATAS_MENIT}."]
    if menit >= BATAS_MENIT:
        return "laptop", ringkasan + ["Batas menit tercapai."]
    try:
        kosong = 0
        for runner in daftar(get, f"{repo}/actions/runners", "runners"):
            if LABEL_LAPTOP.issubset(label["name"].casefold() for label in runner["labels"]):
                if type(runner["busy"]) is not bool or runner["status"] not in ("online", "offline"):
                    raise ValueError("Status runner tidak valid")
                kosong += runner["status"] == "online" and not runner["busy"]
        antre, jalan, hosted = antrean_laptop(get, repo, run_id)
    except (OSError, ValueError, KeyError, TypeError, AttributeError) as error:
        return "laptop", ringkasan + ["Tidak tersedia: " + galat_api("runner/antrean", error) + "."]
    ringkasan.append(f"Laptop tersedia: {kosong}. Run CI/Migrasi antre: {antre}, jalan: {jalan}.")
    if kosong and not antre:
        return "laptop", ringkasan
    per_run = CADANGAN_HOSTED + (CADANGAN_BUKTI_HOSTED if cadangan_di_github else 0)
    cadangan = CADANGAN_PEMILIH + per_run * (hosted + 1)
    ringkasan.append(f"Cadangan menit: {cadangan} ({hosted} run hosted lain masih aktif).")
    if menit + cadangan > BATAS_MENIT:
        return "laptop", ringkasan + ["Sisa menit belum cukup untuk satu run hosted lagi."]
    return "github", ringkasan


if __name__ == "__main__":
    override = os.environ.get("CI_RUNNER", "")
    token = os.environ.get("RUNNER_STATUS_TOKEN", "")
    if token or override == "github":
        runner, ringkasan = pilih_runner(
            github_api(token), os.environ["GITHUB_REPOSITORY"], int(os.environ["GITHUB_RUN_ID"]),
            override, datetime.now(timezone.utc), os.environ.get("CADANGAN_RUNNER") == "github",
        )
    else:
        runner = "laptop"
        ringkasan = ["Menit Actions bulan ini: tidak tersedia (RUNNER_STATUS_TOKEN belum dipasang)."]
    catatan = "\n".join([f"Runner: {runner}", *ringkasan])
    print(catatan)
    with open(os.environ["GITHUB_STEP_SUMMARY"], "a") as summary:
        print("### Pilihan runner CI", "", catatan, sep="\n\n", file=summary)
    with open(os.environ["GITHUB_OUTPUT"], "a") as output:
        print(f"runner={runner}", file=output)
