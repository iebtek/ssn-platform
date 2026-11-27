import os
import unittest
from unittest.mock import patch

import apply
from prod_guard import check_database


class ProdTests(unittest.TestCase):
    ref = "p" * 20

    def test_database(self):
        uri = f"postgresql://postgres.{self.ref}:contoh@contoh.pooler.supabase.com:5432/postgres"
        with patch.dict(os.environ, {"PROD_PROJECT_REF": self.ref}, clear=True):
            check_database(uri)
            for invalid in (uri.replace(self.ref, "s" * 20), uri.replace("5432", "6543"),
                            uri + "?host=localhost", uri + "?sslmode=disable", uri + "#fragment"):
                with self.assertRaises(ValueError):
                    check_database(invalid)

    def test_invalid_refs(self):
        for ref in ("", "short", apply.STAGING["project_id"], "s" * 20):
            with patch.dict(os.environ, {"PROD_PROJECT_REF": ref, "STAGING_PROJECT_REF": "s" * 20}):
                with self.assertRaises(ValueError):
                    apply.prod_config()

    def test_config_and_plan(self):
        with patch.dict(os.environ, {"PROD_PROJECT_REF": self.ref}):
            remote = apply.prod_config()["remotes"]["prod"]
            auth = remote["auth"]
            self.assertEqual(remote["project_id"], self.ref)
            self.assertEqual(auth["site_url"], "https://app.sngroup.workers.dev")
            self.assertEqual(auth["additional_redirect_urls"], ["https://app.sngroup.workers.dev/masuk/"])
            self.assertEqual(auth["hook"], apply.STAGING["auth"]["hook"])
            self.assertTrue(auth["external"]["google"]["enabled"])
            for ref, scope in [(self.ref, "staging"), ("s" * 20, "prod")]:
                plan = {"target": {"project_ref": ref, "local_scope": "remotes." + scope}}
                with self.assertRaises(ValueError):
                    apply.check_plan(plan, {}, "prod")
