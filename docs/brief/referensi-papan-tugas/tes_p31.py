"""Regresi peringatan papan dan status proses P31, tanpa GitHub/Codex."""
from datetime import datetime, timezone
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

from tes_p21i import panel, papan


class StatusPanelTest(unittest.TestCase):
    def setUp(self):
        self.agent = dict(agent="C#3", sesi="sesi-fiktif", judul="Tugas uji",
                          cabang="codex/uji", brief="P31")
        self.kini = datetime.now(timezone.utc)
        self.sesi = dict(mulai=self.kini.isoformat(),
                         terakhir=self.kini.timestamp(), perintah="rg uji")

    def test_kartu_todo_aktif_bukan_peringatan(self):
        # Gabungan dan Done otomatis saja belum merupakan entri Prod.
        cek = panel.status_berkas
        log = [("sha", "Gabung P31")]
        self.assertEqual(cek("P31", log, [], {}, todo=True), "")
        self.assertEqual(cek("P31", log, [], {"otomatis": True}, todo=True), "")
        self.assertEqual(cek("P31", log, [], {}, todo=True, prod=True), "To Do masih tercatat")
        self.assertEqual(cek("P31", log, [], {"otomatis": True}, blocked=True), "Blocked masih tercatat")

    def test_sesi_berhenti_dan_proses_hidup(self):
        for ps, kode, label in [
            ("", "berhenti", "○ Stopped"),
            ("/bin/zsh -c /opt/bin/codex exec resume sesi-fiktif", "berhenti", "○ Stopped"),
            ("/opt/bin/codex exec resume sesi-fiktif-lain", "berhenti", "○ Stopped"),
            ("/opt/bin/codex exec resume -m model-uji sesi-fiktif", "kerja", "● Working"),
        ]:
            with self.subTest(ps=ps), patch.multiple(
                panel, berkas_sesi=lambda _: "sesi.jsonl", keadaan=lambda _: dict(self.sesi),
                proses_codex=lambda: ps, log_main=lambda: [],
            ):
                k = panel.keadaan_tercatat(self.agent, ps)
                status, aktual, _ = panel.status_agent(k)
                self.assertEqual(aktual, kode)
                self.assertIn(label, status)
                if kode == "berhenti":
                    tugas = dict(kode="P31", judul="Uji")
                    with patch.object(panel, "sekali", return_value=""), patch.object(
                        panel, "progres_agent", side_effect=AssertionError("Sesi berhenti meminta progres")
                    ):
                        kotak = "\n".join(panel.kotak_agent(
                            "C#3", tugas, self.agent, {"C#3": k}, {"P31": self.agent}, {}, 0, (), {}, 70
                        ))
                    self.assertIn("○ Stopped", kotak)
                    self.assertNotIn("Reading code", kotak)
                    self.assertNotIn("Stalled", kotak)

    def test_papan_tidak_memakai_status_kerja_basi(self):
        with TemporaryDirectory() as tmp, patch.multiple(
            panel, berkas_sesi=lambda _: "sesi.jsonl", keadaan=lambda _: dict(self.sesi)
        ):
            sumber = papan.Sumber(Path(tmp), Path(tmp))
            sumber.ringkasan = dict(waktu=self.kini.timestamp(), agents={
                "C#3": dict(cabang="uji", status="kerja"),
            })
            self.assertEqual(sumber.agent(self.agent, self.kini.timestamp(), "")[0], "berhenti")
            self.assertEqual(sumber.agent(
                self.agent, self.kini.timestamp(), "codex exec resume sesi-fiktif"
            )[0], "kerja")

    def test_label_effort_tercatat_di_panel_sempit_dan_kartu(self):
        sesi = dict(model="gpt-6.2-sol", effort="high")
        for data, harapan in (({}, "6.2sol·H"), ({"effort": "medium"}, "6.2sol·M")):
            with self.subTest(data=data):
                agent = dict(self.agent, **data)
                sempit = "\n".join(panel.kotak_para_agent(62, {"P31": agent}, {"C#3": sesi}, [], set(), {}, {}, 0))
                lebar = "\n".join(panel.kotak_agent("C#3", None, agent, {"C#3": sesi}, {}, {}, 0, (), {}, 38))
                for tampilan in (sempit, lebar):
                    self.assertIn(harapan, tampilan)
                    self.assertNotIn("gpt-6.2-sol", tampilan)

    def test_siaga_tetap_siaga(self):
        with patch.object(panel, "berkas_sesi", side_effect=AssertionError("Membaca sesi Siaga")):
            self.assertEqual(panel.keadaan_tercatat(dict(self.agent, judul="Siaga"), ""), {})
        self.assertIn("○ Siaga", panel.status_agent(dict(self.sesi, siaga=True, proses_hidup=False))[0])


if __name__ == "__main__":
    unittest.main()
