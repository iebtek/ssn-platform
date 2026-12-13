"""Uji P85 dengan lingkungan dan transport sepenuhnya sintetis."""

from contextlib import redirect_stderr, redirect_stdout
from hashlib import sha256
from http.client import BadStatusLine, HTTPResponse
from io import BytesIO, StringIO
import json
from pathlib import Path
import re
import socket
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import Mock, call, patch

import diagnosis_akses as p85


REF_UJI = "a" * 20
AKSES_UJI = "PENANDA-AKSES-SINTETIS"
ISI_UJI = b'{"api_key":"PENANDA-ISI-SINTETIS"}'
PROYEK_UJI = "/v1/projects/" + REF_UJI
HEADER_UJI = {
    "Authorization": "Bearer " + AKSES_UJI,
    "Accept": "application/json",
    "Connection": "close",
}


def konfigurasi(ref):
    return json.dumps({"remotes": {"staging": {"project_id": ref}}})


def respons(kode):
    r = Mock(spec=HTTPResponse)
    r.status = kode
    r.read.return_value = ISI_UJI
    r.getheader.return_value = "https://pengalihan.invalid/PENANDA-ISI-SINTETIS"
    return r


class P85(unittest.TestCase):
    def setUp(self):
        self.env = {
            "GITHUB_ACTIONS": "true",
            "GITHUB_REF": "refs/heads/main",
            "GITHUB_EVENT_NAME": "workflow_dispatch",
            "SUPABASE_ACCESS_TOKEN": AKSES_UJI,
        }
        self.berkas = self.enterContext(patch.object(p85, "KONFIGURASI"))
        self.berkas.read_text.return_value = konfigurasi(REF_UJI)
        self.enterContext(patch.object(p85, "SIDIK_REF_STAGING", sha256(REF_UJI.encode()).hexdigest()))
        self.https = self.enterContext(patch.object(p85, "HTTPSConnection"))
        self.soket = self.enterContext(patch.object(socket.socket, "connect", side_effect=AssertionError))
        self.proses = self.enterContext(patch("subprocess.Popen", side_effect=AssertionError))
        self.addCleanup(self.soket.assert_not_called)
        self.addCleanup(self.proses.assert_not_called)

    def jalankan(self, kode_keluar, keluaran):
        stdout, stderr = StringIO(), StringIO()
        with patch.dict(p85.os.environ, self.env, clear=True), redirect_stdout(stdout), redirect_stderr(stderr):
            self.assertEqual(p85.main(), kode_keluar)
        self.assertEqual(stdout.getvalue().splitlines(), keluaran)
        self.assertEqual(stderr.getvalue(), "")

    def test_dua_get_metadata_dan_tutup_respons_tanpa_membaca_isi(self):
        pertama, kedua = respons(200), respons(200)
        proyek, kunci = Mock(), Mock()
        proyek.getresponse.return_value = pertama
        kunci.getresponse.return_value = kedua
        self.https.side_effect = [proyek, kunci]
        self.env.update(STAGING_DB_URL="DB-UJI", STAGING_DB_CA="CA-UJI", IZINKAN_TERDAMPAK="true")

        self.jalankan(0, ["metadata_proyek HTTP 200 diterima", "metadata_kunci HTTP 200 diterima"])

        self.assertEqual(self.https.call_count, 2)
        tls = self.https.call_args.kwargs["context"]
        self.assertTrue(tls.check_hostname)
        self.assertEqual(tls.verify_mode, p85.ssl.CERT_REQUIRED)
        self.assertEqual(self.https.call_args_list, [call("api.supabase.com", timeout=10, context=tls)] * 2)
        for koneksi, jalur in ((proyek, PROYEK_UJI), (kunci, PROYEK_UJI + "/api-keys?reveal=false")):
            self.assertEqual(koneksi.mock_calls, [call.request("GET", jalur, headers=HEADER_UJI),
                                                call.getresponse(), call.getresponse().close(), call.close()])
        for isi in (pertama, kedua):
            self.assertEqual(isi.mock_calls, [call.close()])

    def test_kategori_http_dan_status_gabungan(self):
        for kode, kategori in (
            (302, "pengalihan_ditolak"), (307, "pengalihan_ditolak"),
            (401, "autentikasi_ditolak"), (403, "akses_ditolak_penyebab_belum_diketahui"),
            (404, "penyebab_belum_diketahui"), (429, "batas_permintaan"),
            (500, "galat_layanan"), (503, "galat_layanan"),
        ):
            with self.subTest(kode=kode):
                self.https.reset_mock()
                gagal, sukses = respons(kode), respons(200)
                self.https.return_value.getresponse.side_effect = [gagal, sukses]
                self.jalankan(1, [f"metadata_proyek HTTP {kode} {kategori}", "metadata_kunci HTTP 200 diterima"])
                self.assertEqual(self.https.call_count, 2)
                self.assertEqual(gagal.mock_calls, [call.close()])
        self.https.return_value.getresponse.side_effect = [respons(200), respons(403)]
        self.jalankan(1, [
            "metadata_proyek HTTP 200 diterima", "metadata_kunci HTTP 403 akses_ditolak_penyebab_belum_diketahui",
        ])

    def test_galat_jaringan_protokol_dan_galat_lain_tanpa_pesan_bebas(self):
        for galat, kategori in (
            (TimeoutError(AKSES_UJI), "koneksi_gagal"),
            (p85.ssl.SSLError(AKSES_UJI), "koneksi_gagal"),
            (BadStatusLine(AKSES_UJI), "respons_tidak_valid"),
            (RuntimeError(AKSES_UJI), "penyebab_belum_diketahui"),
        ):
            with self.subTest(kategori=kategori):
                self.https.reset_mock()
                self.https.return_value.getresponse.side_effect = [galat, respons(200)]
                self.jalankan(1, [f"metadata_proyek {kategori}", "metadata_kunci HTTP 200 diterima"])
                self.assertEqual(self.https.call_count, 2)
                self.assertEqual(self.https.return_value.close.call_count, 2)

    def test_status_http_palsu_tidak_dicetak(self):
        for kode in (True, 99, 600, "200", "200\n::warning::" + AKSES_UJI, None):
            with self.subTest(tipe=type(kode).__name__):
                self.https.return_value.getresponse.side_effect = [respons(200), respons(kode)]
                self.jalankan(1, ["metadata_proyek HTTP 200 diterima", "metadata_kunci respons_tidak_valid"])

    def test_hanya_github_actions_main(self):
        for env in (
            {"GITHUB_ACTIONS": "false"}, {"GITHUB_REF": "refs/heads/codex/p85"},
            {"GITHUB_REF": "refs/tags/main"}, {"GITHUB_REF": ""}, {"GITHUB_EVENT_NAME": "push"},
        ):
            with self.subTest(env=env):
                self.env.update(GITHUB_ACTIONS="true", GITHUB_REF="refs/heads/main", GITHUB_EVENT_NAME="workflow_dispatch")
                self.env.update(env)
                self.jalankan(1, ["persiapan lingkungan_ditolak"])
        self.berkas.read_text.assert_not_called()
        self.https.assert_not_called()

    def test_konfigurasi_dan_ref_invalid_gagal_sebelum_koneksi(self):
        for teks, kategori in (
            ("{" + AKSES_UJI, "konfigurasi_tidak_valid"),
            (json.dumps({"remotes": {"production": {"project_id": REF_UJI}}}), "konfigurasi_tidak_valid"),
            (konfigurasi("b" * 20), "ref_ditolak"),
            (konfigurasi(REF_UJI + "/proyek-lain"), "ref_ditolak"),
            (konfigurasi(None), "ref_ditolak"),
        ):
            with self.subTest(kategori=kategori):
                self.berkas.read_text.return_value = teks
                self.jalankan(1, [f"persiapan {kategori}"])
        self.https.assert_not_called()

    def test_akses_kosong_atau_invalid_gagal_sebelum_koneksi(self):
        del self.env["SUPABASE_ACCESS_TOKEN"]
        self.jalankan(1, ["persiapan akses_kosong"])
        self.env["SUPABASE_ACCESS_TOKEN"] = " \t"
        self.jalankan(1, ["persiapan akses_kosong"])
        self.env["SUPABASE_ACCESS_TOKEN"] = AKSES_UJI + "\nheader-uji"
        self.jalankan(1, ["persiapan konfigurasi_tidak_valid"])
        self.https.assert_not_called()

    def test_tanpa_berkas_atau_nilai_ke_langkah_lain(self):
        with TemporaryDirectory() as direktori:
            root = Path(direktori)
            for nama in ("GITHUB_ENV", "GITHUB_OUTPUT", "GITHUB_STATE", "GITHUB_STEP_SUMMARY", "SSLKEYLOGFILE"):
                self.env[nama] = str(root / nama)
            self.https.return_value.getresponse.side_effect = [respons(200), respons(401)]
            self.jalankan(1, ["metadata_proyek HTTP 200 diterima", "metadata_kunci HTTP 401 autentikasi_ditolak"])
            self.assertEqual(list(root.iterdir()), [])


class WorkflowP85(unittest.TestCase):
    def test_ref_repositori_cocok_dengan_sidik(self):
        ref = json.loads(p85.KONFIGURASI.read_text(encoding="utf-8"))["remotes"]["staging"]["project_id"]
        self.assertTrue(sha256(ref.encode("ascii")).hexdigest() == p85.SIDIK_REF_STAGING)

    def test_workflow_manual_main_dan_env_diagnosis_terbatas(self):
        root = Path(__file__).resolve().parents[2]
        workflow = (root / ".github/workflows/data-contoh-staging.yml").read_text(encoding="utf-8")
        pemicu, jobs = workflow.split("\njobs:\n", 1)
        p83, diagnosis = jobs.split("\n  diagnosis:\n", 1)
        self.assertRegex(pemicu, r"\non:\n  workflow_dispatch:\n[\s\S]+\npermissions:")
        self.assertEqual(re.findall(r"^  (\w+):$", pemicu.split("\npermissions:")[0], re.M),
                         ["workflow_dispatch"])
        self.assertIn("options: [cek, isi, hapus, diagnosis]\n        default: cek", pemicu)
        self.assertIn("if: github.ref == 'refs/heads/main' && inputs.aksi != 'diagnosis'", p83)
        self.assertIn('[[ "$IZINKAN_TERDAMPAK" == true && "$AKSI_P83" == isi ]]', p83)
        self.assertIn("if: github.ref == 'refs/heads/main' && inputs.aksi == 'diagnosis'", diagnosis)
        langkah = diagnosis.split("      - name: Diagnosis akses P85\n", 1)[1]
        self.assertEqual(langkah.splitlines(), [
            "        env:",
            "          SUPABASE_ACCESS_TOKEN: ${{ secrets.SUPABASE_ACCESS_TOKEN }}",
            "        run: python3 -IB scripts/data-contoh/diagnosis_akses.py",
        ])
        self.assertNotIn("        env:", diagnosis.split("      - name: Diagnosis akses P85")[0])

    def test_ci_cabang_memanggil_suite_sintetis_p83_dan_p85(self):
        root = Path(__file__).resolve().parents[2]
        workflow = (root / ".github/workflows/ci.yml").read_text(encoding="utf-8")
        self.assertIn("run: python3 -B scripts/data-contoh/test_lokal.py", workflow)


if __name__ == "__main__":
    unittest.main()
