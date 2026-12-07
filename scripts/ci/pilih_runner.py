"""Pilih runner CI dari status laptop dan pemakaian Actions akun Owner."""
from datetime import datetime, timezone
import json
import math
import os
from urllib.error import HTTPError
from urllib.parse import urlencode
from urllib.request import Request, urlopen


# Ambang penggunaan Actions yang dilaporkan untuk bulan UTC berjalan.
BATAS_MENIT = 1500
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
    """Hitung run CI/Migrasi yang memiliki job laptop aktif."""
    run_laptop = {status: set() for status in STATUS_AKTIF}
    dilihat = {run_id}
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
    return len(run_laptop["queued"]), len(run_laptop["in_progress"])


def galat_api(bagian, error):
    # Hanya kategori aman, tanpa mencetak respons, header, atau isi exception.
    status = f"HTTP {error.code}" if isinstance(error, HTTPError) else type(error).__name__
    return f"API {bagian}, {status}"


def pilih_runner(get, repository, run_id, ci_runner, sekarang):
    if ci_runner == "github":
        return "github", ["Pemaksaan Ubuntu lewat CI_RUNNER.", "Menit Actions bulan ini: tidak diperiksa (override)."]
    owner, _ = repository.split("/")
    repo = f"/repos/{repository}"
    try:
        menit = menit_actions(get, owner, sekarang)
    except (OSError, ValueError, KeyError, TypeError, AttributeError, OverflowError) as error:
        return "laptop", ["Pilih laptop karena menit Actions bulan ini tidak tersedia (" + galat_api("billing", error) + ")."]
    ringkasan = [f"Menit Actions bulan ini (UTC): {menit:g} / {BATAS_MENIT}."]
    if menit >= BATAS_MENIT:
        return "laptop", ringkasan + ["Pilih laptop karena batas menit tercapai."]
    try:
        kosong = 0
        for runner in daftar(get, f"{repo}/actions/runners", "runners"):
            if LABEL_LAPTOP.issubset(label["name"].casefold() for label in runner["labels"]):
                if type(runner["busy"]) is not bool or runner["status"] not in ("online", "offline"):
                    raise ValueError("Status runner tidak valid")
                kosong += runner["status"] == "online" and not runner["busy"]
        antre, jalan = antrean_laptop(get, repo, run_id)
    except (OSError, ValueError, KeyError, TypeError, AttributeError) as error:
        return "laptop", ringkasan + ["Pilih laptop karena status runner atau antrean tidak tersedia (" + galat_api("runner/antrean", error) + ")."]
    ringkasan.append(f"Laptop tersedia: {kosong}. Run CI/Migrasi antre: {antre}, jalan: {jalan}.")
    if kosong and not antre:
        return "laptop", ringkasan + ["Pilih laptop karena ada runner kosong dan tidak ada antrean."]
    alasan = "ada antrean laptop" if antre else "tidak ada runner laptop yang kosong"
    return "github", ringkasan + [f"Pilih GitHub karena {alasan} dan pemakaian masih di bawah batas."]


if __name__ == "__main__":
    override = os.environ.get("CI_RUNNER", "")
    token = os.environ.get("RUNNER_STATUS_TOKEN", "")
    if token or override == "github":
        runner, ringkasan = pilih_runner(
            github_api(token), os.environ["GITHUB_REPOSITORY"], int(os.environ["GITHUB_RUN_ID"]),
            override, datetime.now(timezone.utc),
        )
    else:
        runner = "laptop"
        ringkasan = ["Pilih laptop karena menit Actions bulan ini tidak tersedia (RUNNER_STATUS_TOKEN belum dipasang)."]
    catatan = "\n".join([f"Runner: {runner}", *ringkasan])
    print(catatan)
    with open(os.environ["GITHUB_STEP_SUMMARY"], "a") as summary:
        print("### Pilihan runner CI", "", catatan, sep="\n\n", file=summary)
    with open(os.environ["GITHUB_OUTPUT"], "a") as output:
        print(f"runner={runner}", file=output)
