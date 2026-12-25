#!/usr/bin/env python3
"""Ringkasan CI, pemeriksaan PM, dan diff Git tanpa layanan AI."""
import argparse
from collections import defaultdict
from datetime import datetime, timedelta, timezone
import importlib.util
import re
import subprocess
import sys

import pantau_agent as pantau
import status_model as model_orchestrator

WIB = timezone(timedelta(hours=7))
KELOMPOK = ("apps", "supabase", "packages", "tests", "docs", "lainnya")
KONTROL = re.compile(r"\x1b\[[0-?]*[ -/]*[@-~]|[\x00-\x1f\x7f]")
GALAT = re.compile(r"\b(?:\w*Error:|error\b|fatal\b|FAIL\b|not ok\b)", re.I)
TES = re.compile(r"^\s*\d+\) \[([^]]+)\]\s*[›>]\s*(\S+?\.spec\.[cm]?[jt]s:\d+(?::\d+)?)\s*[›>]\s*(.+)")
HASIL_TES = re.compile(r"^\s*\[([^]]+)\]\s*[›>]\s*(\S+?\.spec\.[cm]?[jt]s:\d+(?::\d+)?)\s*[›>]\s*(.+)")


def pendek(teks, batas=200):
    teks = KONTROL.sub(" ", str(teks)).strip()
    return teks if len(teks) <= batas else teks[:batas - 1] + "…"


def waktu_iso(nilai):
    return datetime.fromisoformat(nilai.replace("Z", "+00:00"))


def durasi(ci):
    awal = ci.get("run_started_at")
    if not awal or ci["status"] == "queued":
        return "—"
    akhir = waktu_iso(ci["updated_at"]) if ci["status"] == "completed" else datetime.now(timezone.utc)
    menit, detik = divmod(max(0, int((akhir - waktu_iso(awal)).total_seconds())), 60)
    return f"{menit}m{detik:02d}s"


def galat_job(log):
    """Pisahkan log gh menurut job dan step. Kaitkan daftar flaky dengan rincian tes."""
    grup = defaultdict(list)
    for baris in log.splitlines():
        bagian = baris.split("\t", 2)
        if len(bagian) == 3:
            job, step, isi = bagian
            isi = re.sub(r"^\ufeff?\d{4}-\d{2}-\d{2}T\S+\s+", "", isi)
            grup[job, step].append(pendek(isi, 10000))
    return grup


def rincian_step(baris):
    tes, flaky = {}, set()
    terakhir = None
    bagian_flaky = False
    for isi in baris:
        if m := TES.match(isi):
            mesin, lokasi, judul = m.groups()
            terakhir = (mesin, lokasi, judul.split(" › ", 1)[0])
            tes.setdefault(terakhir, "")
        elif re.fullmatch(r"\d+ flaky", isi):
            bagian_flaky = True
            terakhir = None
        elif bagian_flaky and (m := HASIL_TES.match(isi)):
            flaky.add(m.groups())
        elif terakhir and not tes[terakhir] and GALAT.search(isi):
            tes[terakhir] = pendek(isi)
    if tes:
        return [f"[{mesin}] {pendek(lokasi, 100)} · {pendek(judul, 130)} · "
                f"{'flaky: lulus saat ulang' if (mesin, lokasi, judul) in flaky else 'flaky: tidak tercatat'}"
                + (f" · {galat}" if galat else "")
                for (mesin, lokasi, judul), galat in tes.items()]
    galat = next((pendek(isi) for isi in baris if GALAT.search(isi)), "")
    return [galat] if galat else []


def ringkas_ci(run):
    ci = pantau.info_ci(run)
    status = ci.get("conclusion") or ci["status"]
    percobaan = ci.get("run_attempt", 1)
    kepala = f"CI {run} · {pendek(ci['head_branch'], 70)} · {status} · {ci['head_sha'][:12]} · {durasi(ci)} · percobaan {percobaan}"
    if ci["status"] != "completed":
        jobs = pantau.job_ci(run, percobaan)
        aktif = [pendek(j["name"], 85) for j in jobs if j["status"] == "in_progress"]
        return [kepala, "Job berjalan · " + (", ".join(aktif) or "belum ada")]
    if status == "success":
        return [kepala]
    langkah, log = pantau.data_ci_gagal(run, percobaan)
    grup = galat_job(log)
    isi = []
    for job, step in langkah:
        nama = f"{pendek(job, 100)} / {pendek(step, 100)}" if step else pendek(job, 100)
        isi.append(f"- {nama}")
        baris_log = grup.get((job, step), []) if step else [
            b for (nama_job, _), baris in grup.items() if nama_job == job for b in baris
        ]
        isi.extend("  " + baris for baris in rincian_step(baris_log))
    if not isi:
        isi.append("Rincian langkah gagal belum tersedia.")
    return [kepala, *isi] if len(isi) <= 29 else [kepala, *isi[:28], f"… {len(isi) - 28} baris lain."]


def commit_origin(cabang):
    if not cabang:
        return {}
    hasil = pantau.jalankan("git", "ls-remote", "--heads", "origin",
                            *("refs/heads/" + c for c in sorted(cabang)), cwd=pantau.REPO)
    return {ref.removeprefix("refs/heads/"): sha[:12] for sha, ref in
            (baris.split("\t", 1) for baris in hasil.splitlines())}


def teks_run(run):
    hasil = run.get("conclusion") or run["status"]
    return f"{pendek(run['headBranch'], 65)} {hasil} #{run['databaseId']}/{run['attempt']}"


def muat_panel():
    # Pakai aturan bukti yang sama dengan panel dan papan.
    spec = importlib.util.spec_from_file_location("panel", pantau.ALAT / "pantau-codex.py")
    panel = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(panel)
    panel.REPO = str(pantau.REPO)
    return panel


def main_per_tugas(agents):
    panel = muat_panel()
    folder = pantau.REPO / "docs/brief"
    dikenal = {kode.lower(): kode for path in (*folder.glob("*.md"), *folder.glob("bug/BUG-*.md"))
               if (kode := pantau.kode_berkas_brief(path))}
    dikenal = pantau.kode_tugas_papan(pantau.baca(pantau.ALAT / "papan.json", {})) | dikenal
    tugas = {a["agent"]: pantau.kode_tugas_agent(a, dikenal) for a in agents if a.get("judul") != "Siaga"}
    try:
        log = panel.baca_log_main() if any(tugas.values()) else []
        riwayat = panel.ci_main()
    except (OSError, subprocess.SubprocessError):
        return {}, None
    hasil = {}
    for nama, kode in tugas.items():
        if kode and (gabung := panel.commit_gabung(kode, log)):
            run = panel.ci_main_gabungan(gabung, riwayat)
            hasil[nama] = {"✅": "✓", "❌": "✗", "⏳": "◐"}[panel.simbol_run(run) if run else "⏳"]
    return hasil, panel.ci_main_teruji(riwayat)


def ringkas_antrean_pesan(terdaftar):
    ringkasan = []
    for item in pantau.baca_antrean_pesan():
        tujuan = item["tujuan"]
        nama, cabang = tujuan["agent"], tujuan["cabang"]
        sejak = datetime.fromtimestamp(item["sejak"], WIB).strftime("%d-%m %H:%M WIB")
        baris_pertama = pendek(item["pesan"].splitlines()[0])
        agen = terdaftar.get(nama)
        alasan = item.get("galat")
        if not agen or agen.get("judul") == "Siaga":
            alasan = "agent sudah dilepas"
        elif pantau.identitas_penugasan(agen) != tujuan:
            alasan = "penugasan sudah berubah"
        elif item.get("mengirim"):
            alasan = "hasil belum tercatat, periksa sesi asal sebelum kirim ulang"
        status = f" ({pendek(alasan)})" if alasan else ""
        petunjuk = f" · {pantau.petunjuk_antrean(item)}" if alasan else ""
        ringkasan.append(f"{nama} {cabang} sejak {sejak}{status} · {baris_pertama}{petunjuk}")
    return "Antrean pesan · " + " • ".join(ringkasan) if ringkasan else ""


def cek_pm():
    pantau.PROGRES.mkdir(parents=True, exist_ok=True)
    path = pantau.PROGRES / "cek-pm-p25.json"
    with pantau.kunci(pantau.PROGRES / ".cek-pm-p25.lock"):
        lama = pantau.baca(path, {})
        terdaftar = pantau.agen_terdaftar(pantau.daftar())
        agents = list(terdaftar.values())
        kini = pantau.keadaan_pantauan(agents, lama, lengkapi=True)
        aktif = {a["cabang"] for a in kini["agent"].values() if a["cabang"]}
        try:
            remote = commit_origin(aktif)
        except (RuntimeError, OSError, subprocess.TimeoutExpired):
            remote = None
        main, ci_main = main_per_tugas(agents)
        panel = None
        baris, laporan = [], {}
        pemakaian = model_orchestrator.status_worker(terdaftar.values())
        for nama, a in terdaftar.items():
            cab = a.get("cabang", "")
            baru = bool(a.get("mulai") and pantau.laporan_baru(a))
            try:
                laporan[nama] = pantau.berkas_agen(a, "laporan-", "txt").stat().st_mtime_ns if baru else None
            except FileNotFoundError:
                laporan[nama], baru = None, False
            sha = ("?" if remote is None else remote.get(cab, "—")) if cab else "—"
            judul = pendek((a.get("judul") or "Belum tercatat") if a else "Siaga", 75)
            status = kini["agent"].get(nama, {}).get("status", "—")
            if a.get("sesi") and a.get("judul") != "Siaga" and status not in {"BEKERJA", "TANYA", "LIMIT"}:
                if panel is None:
                    panel = muat_panel()
                k = panel.keadaan_tercatat(a, panel.proses_codex())
                if k and panel.status_agent(k)[1] == "berhenti":
                    status = "○ Stopped"
            tahap = main.get(nama)
            tambahan = f" · {tahap}Main" if tahap else ""
            if model := pantau.label_model_agen(a, pemakaian):
                tambahan += f" · {model}"
            baris.append(f"{nama} {judul} · {pendek(cab, 65) or '—'} · {status} · origin {sha} · laporan {'baru' if baru else '—'}{tambahan}")
        jalan = kini["berjalan"]
        jumlah = ", +" + str(len(jalan) - 5) if len(jalan) > 5 else ""
        baris.append("CI berjalan · " + ("GitHub belum terbaca" if kini["ci_gagal_dibaca"] else
                     (", ".join(teks_run(r) for r in jalan[:5]) + jumlah or "—")))
        if ci_main:
            baris.append("CI main · " + (ci_main["conclusion"] or ci_main["status"])
                         + f" #{ci_main['databaseId']} · {ci_main['headSha'][:7]}")
        for cab in sorted(aktif):
            selesai = kini["ci_selesai"].get(cab)
            baris.append("CI terakhir · " + (teks_run(selesai) if selesai else f"{pendek(cab, 65)} —"))
        model = model_orchestrator.status_model(pantau.ALAT)
        status_model = (model["state"], model["quota"] if model["state"] == "unknown" else None,
                        model.get("confirmedAt") if model["state"] == "recovered" else None,
                        model.get("fallbackModel"))
        keadaan = dict(baris=baris, laporan=laporan, ci=kini["ci"], ci_selesai=kini["ci_selesai"],
                       berjalan=jalan, model=list(status_model))
        antrean = ringkas_antrean_pesan(terdaftar)
        if antrean:
            keadaan["antrean_pesan"] = antrean
        perubahan = keadaan != lama
        pantau.simpan_json(path, keadaan)
        pantau.simpan(pantau.PROGRES / "pm-cek.txt", (datetime.now(WIB).strftime("%H:%M") + "\n").encode())
    baris[len(terdaftar)] += " | " + " · ".join(model_orchestrator.pesan(model))
    hasil = baris[:max(8 if antrean else 9, len(terdaftar) + (4 if antrean else 5))]
    if antrean:
        hasil.append(antrean)
    return [*hasil, "BERUBAH" if perubahan else "TETAP"]


def kelompok(path):
    awal = path.partition("/")[0]
    return awal if "/" in path and awal in KELOMPOK else "lainnya"


def perlu_baca(path):
    nama = path.rsplit("/", 1)[-1]
    if (nama in {"pnpm-lock.yaml", "package-lock.json", "yarn.lock", "bun.lock", "bun.lockb"}
            or nama.endswith((".png", ".jpg", ".jpeg", ".gif", ".svg", ".webp", ".avif", ".snap", ".trace", ".webm", ".mp4"))
            or nama in {"database.types.ts", "database.generated.ts", "database.types.generated.ts"}
            or re.search(r"(?:^|/)(?:__snapshots__|[^/]+-snapshots|test-results|playwright-report|qa-screenshot)(?:/|$)", path)):
        return False
    return kelompok(path) != "docs" or nama.endswith((".py", ".sh", ".js", ".mjs", ".ts"))


def ringkas_diff(cabang, isi):
    def git(*args):
        return pantau.jalankan("git", *args, cwd=pantau.REPO)

    git("check-ref-format", "refs/heads/" + cabang)
    try:
        kepala = git("rev-parse", "--verify", "refs/remotes/origin/" + cabang)
    except RuntimeError:
        kepala = git("rev-parse", "--verify", "refs/heads/" + cabang)
    dasar = git("merge-base", "refs/remotes/origin/main", kepala)
    if isi:
        pathspec = [isi + "/"] if isi != "lainnya" else [".", *(":!" + k + "/" for k in KELOMPOK[:-1])]
        return git("diff", "--no-ext-diff", "--no-textconv", dasar, kepala, "--", *pathspec)
    statistik = {k: [0, 0, 0] for k in KELOMPOK}
    baca = []
    hasil = git("diff", "--numstat", "-z", "--no-renames", dasar, kepala)
    for entri in hasil.split("\0"):
        if not entri:
            continue
        tambah, hapus, path = entri.split("\t", 2)
        jumlah = statistik[kelompok(path)]
        jumlah[0] += 1
        jumlah[1] += int(tambah) if tambah.isdigit() else 0
        jumlah[2] += int(hapus) if hapus.isdigit() else 0
        if perlu_baca(path):
            baca.append(pendek(path, 200))
    total = [sum(j[i] for j in statistik.values()) for i in range(3)]
    return "\n".join([f"Diff {cabang} terhadap origin/main · {total[0]} berkas · +{total[1]} −{total[2]}",
                       *(f"{k} · {n} berkas · +{a} −{d}" for k, (n, a, d) in statistik.items()),
                       "Berkas untuk dibaca PM", *(baca or ["—"])])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="perintah", required=True)
    sub.add_parser("ci").add_argument("run", type=int)
    sub.add_parser("cek")
    diff = sub.add_parser("diff")
    diff.add_argument("cabang")
    diff.add_argument("--isi", choices=KELOMPOK)
    args = parser.parse_args()
    try:
        if args.perintah == "diff":
            print(ringkas_diff(args.cabang, args.isi))
        else:
            print("\n".join(ringkas_ci(args.run) if args.perintah == "ci" else cek_pm()))
    except (RuntimeError, OSError, ValueError, KeyError, subprocess.TimeoutExpired) as galat:
        print(f"Ringkas PM: {galat}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
