from datetime import datetime, timezone
import unittest
from urllib.error import HTTPError

from pilih_runner import pilih_runner


REPOSITORY = "contoh/platform"
REPO = f"/repos/{REPOSITORY}"
BILLING = "/users/contoh/settings/billing/usage"
RUN_ID = 20
SEKARANG = datetime(2026, 12, 6, tzinfo=timezone.utc)
LABEL = ["self-hosted", "macOS", "ARM64", "ssn"]


def daftar(kunci, items):
    return {"total_count": len(items), kunci: items}


def runner(busy=True, status="online", labels=LABEL):
    return {"status": status, "busy": busy, "labels": [{"name": label} for label in labels]}


def usage(quantity, product="Actions", unit="minutes"):
    return {"product": product, "unitType": unit, "quantity": quantity}


class PilihRunnerTest(unittest.TestCase):
    def setUp(self):
        self.respons = {
            BILLING: {"usageItems": [usage(400), usage(50), usage(1000, unit="GB-hours"), usage(8, "Packages")]},
            f"{REPO}/actions/runners": daftar("runners", [runner(), runner()]),
            (f"{REPO}/actions/runs", "queued"): daftar("workflow_runs", []),
            (f"{REPO}/actions/runs", "in_progress"): daftar("workflow_runs", []),
        }

    def api(self, path, **params):
        if path == BILLING:
            self.assertEqual(params, {"year": 2026, "month": 12})
        respons = self.respons.get((path, params.get("status")), self.respons.get(path))
        if respons is None:
            raise AssertionError(f"Panggilan API tidak diharapkan: {path}")
        if isinstance(respons, Exception):
            raise respons
        return respons

    def pilih(self, override=""):
        return pilih_runner(self.api, REPOSITORY, RUN_ID, override, SEKARANG)

    def test_semua_laptop_sibuk_memilih_github(self):
        runner_terpilih, ringkasan = self.pilih()
        self.assertEqual(runner_terpilih, "github")
        self.assertIn("450 / 1500", ringkasan[0])
        self.assertIn("tidak ada runner laptop yang kosong", ringkasan[-1])

    def test_laptop_online_kosong_tanpa_antrean(self):
        self.respons[f"{REPO}/actions/runners"]["runners"][0] = runner(busy=False)
        pilihan, ringkasan = self.pilih()
        self.assertEqual(pilihan, "laptop")
        self.assertIn("ada runner kosong dan tidak ada antrean", ringkasan[-1])

    def test_laptop_offline_dan_runner_tanpa_label_ssn_tidak_dihitung(self):
        self.respons[f"{REPO}/actions/runners"] = daftar("runners", [
            runner(busy=False, status="offline"), runner(busy=False, labels=LABEL[:-1]),
        ])
        self.assertEqual(self.pilih()[0], "github")

    def test_antrean_migrasi_di_laptop_memilih_github_meski_ada_runner_kosong(self):
        self.respons[f"{REPO}/actions/runners"]["runners"][0] = runner(busy=False)
        self.respons[(f"{REPO}/actions/runs", "queued")] = daftar("workflow_runs", [
            {"id": 21, "path": ".github/workflows/staging.yml"},
            {"id": 22, "path": ".github/workflows/cadangan.yml"},
        ])
        self.respons[f"{REPO}/actions/runs/21/jobs"] = daftar("jobs", [
            {"status": "queued", "labels": LABEL},
            {"status": "queued", "labels": LABEL},
        ])
        pilihan, ringkasan = self.pilih()
        self.assertEqual(pilihan, "github")
        self.assertIn("antre: 1, jalan: 0.", ringkasan[-2])
        self.assertIn("ada antrean laptop", ringkasan[-1])

    def test_run_sendiri_dan_job_ubuntu_tidak_menahan_laptop_kosong(self):
        self.respons[f"{REPO}/actions/runners"]["runners"][0] = runner(busy=False)
        self.respons[(f"{REPO}/actions/runs", "in_progress")] = daftar("workflow_runs", [
            {"id": RUN_ID, "path": ".github/workflows/ci.yml"},
            {"id": 21, "path": ".github/workflows/ci.yml"},
        ])
        self.respons[f"{REPO}/actions/runs/21/jobs"] = daftar("jobs", [
            {"status": "in_progress", "labels": LABEL},
            {"status": "queued", "labels": ["ubuntu-24.04"]},
        ])
        pilihan, ringkasan = self.pilih()
        self.assertEqual(pilihan, "laptop")
        self.assertIn("antre: 0, jalan: 1.", ringkasan[-2])

    def test_batas_menit_memilih_laptop_tanpa_membaca_runner(self):
        for menit in (1500, 1501):
            with self.subTest(menit=menit):
                self.respons[BILLING] = {"usageItems": [usage(menit)]}
                self.respons.pop(f"{REPO}/actions/runners", None)
                pilihan, ringkasan = self.pilih()
                self.assertEqual(pilihan, "laptop")
                self.assertIn("batas menit tercapai", ringkasan[-1])

    def test_pemakaian_di_bawah_batas_tetap_memilih_github(self):
        for menit in (403, 1499.5):
            with self.subTest(menit=menit):
                self.respons[BILLING] = {"usageItems": [usage(menit)]}
                pilihan, ringkasan = self.pilih()
                self.assertEqual(pilihan, "github")
                self.assertIn(f"{menit:g} / 1500", ringkasan[0])

    def test_job_pemilih_github_tidak_mengurangi_sisa_menit(self):
        self.respons[BILLING] = {"usageItems": [usage(403)]}
        self.respons[(f"{REPO}/actions/runs", "in_progress")] = daftar("workflow_runs", [
            {"id": 21, "path": ".github/workflows/ci.yml"},
        ])
        self.respons[f"{REPO}/actions/runs/21/jobs"] = daftar("jobs", [
            {"status": "completed", "labels": ["ubuntu-24.04"], "conclusion": "success"},
        ])
        pilihan, ringkasan = self.pilih()
        self.assertEqual(pilihan, "github")
        self.assertIn("antre: 0, jalan: 0.", ringkasan[-2])

    def test_api_galat_memilih_laptop(self):
        for endpoint in (BILLING, f"{REPO}/actions/runners", (f"{REPO}/actions/runs", "queued")):
            with self.subTest(endpoint=endpoint):
                asli = self.respons[endpoint]
                self.respons[endpoint] = HTTPError("", 403, "pesan respons uji", {}, None)
                runner, ringkasan = self.pilih()
                self.assertEqual(runner, "laptop")
                self.assertIn("HTTP 403", ringkasan[-1])
                self.assertNotIn("pesan respons uji", ringkasan[-1])
                self.respons[endpoint] = asli

    def test_respons_billing_rusak_memilih_laptop(self):
        self.respons[BILLING] = {"usageItems": [usage("0")]}
        self.assertEqual(self.pilih()[0], "laptop")

    def test_override_ci_runner_github_menang_tanpa_membaca_api(self):
        self.respons.clear()
        self.assertEqual(self.pilih("github")[0], "github")
