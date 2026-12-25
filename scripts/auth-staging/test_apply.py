import io
from contextlib import redirect_stdout, redirect_stderr
import json
import os
import subprocess
import unittest
from unittest.mock import patch

import apply


class StagingTests(unittest.TestCase):
    def setUp(self):
        self.ref = apply.STAGING["project_id"]
        self.desired = apply.fields(apply.STAGING["auth"])
        self.actual = dict(self.desired.values())
        self.plan = {"target": {"project_ref": self.ref, "local_scope": "remotes.staging"},
                     "scope": {"present": ["auth"]}, "changes": []}

    def test_ref(self):
        for ref in ("", None, "x" * 20):
            with self.assertRaises(ValueError):
                apply.check_ref(ref)

    def test_configured_ref(self):
        for environment in ({}, {"STAGING_PROJECT_REF": ""}, {"STAGING_PROJECT_REF": "x" * 20}):
            with self.subTest(environment=environment), patch.dict(os.environ, environment, clear=True), \
                    patch("builtins.print") as log, patch("apply.subprocess.run") as cli, patch("apply.auth_api") as api:
                if environment.get("STAGING_PROJECT_REF"):
                    with self.assertRaisesRegex(ValueError, "berbeda"):
                        apply.main()
                else:
                    apply.main()
                    self.assertIn("::warning::", log.call_args.args[0])
                    self.assertIn("SUPABASE_STAGING_PROJECT_REF", log.call_args.args[0])
                cli.assert_not_called()
                api.assert_not_called()

    def test_undeclared_defaults_are_notices(self):
        paths = (
            "auth.email.enable_confirmations", "auth.email.max_frequency", "auth.email.otp_length",
            "auth.mfa.totp.enroll_enabled", "auth.mfa.totp.verify_enabled",
            "auth.sms.enable_confirmations", "db.pooler.default_pool_size",
            "db.pooler.max_client_conn", "storage.vector.enabled",
        )
        self.plan["changes"] = [{"path": path.split("."), "class": "remote_only"} for path in paths]
        with patch("builtins.print") as log:
            apply.check_plan(self.plan, self.desired)
        notices = [call.args[0] for call in log.call_args_list]
        self.assertEqual(len(notices), len(paths))
        for path, notice in zip(paths, notices):
            self.assertTrue(notice.startswith("::notice::"))
            self.assertIn(path, notice)

    def test_unexpected_declared_class(self):
        self.plan["changes"] = [{"path": ["auth", "site_url"], "class": "unknown"}]
        with self.assertRaisesRegex(ValueError, "auth.site_url"):
            apply.check_plan(self.plan, self.desired)

    def test_plan_rejects_wrong_ref(self):
        self.plan["target"]["project_ref"] = "x" * 20
        with self.assertRaisesRegex(ValueError, "berbeda"):
            apply.check_plan(self.plan, self.desired)

    def test_missing_secret(self):
        with patch.dict(os.environ, {"STAGING_PROJECT_REF": self.ref}, clear=True), \
                patch("apply.auth_api") as api, patch("apply.subprocess.run") as cli:
            apply.main()
            api.assert_not_called()
            cli.assert_not_called()

    def test_readback(self):
        self.actual["uri_allow_list"] = ",".join(reversed(self.actual["uri_allow_list"].split(",")))
        self.assertEqual(apply.differences(self.actual, self.desired), {})
        for key in self.actual:
            wrong = {**self.actual, key: None}
            self.assertIn(key, apply.differences(wrong, self.desired))
        with self.assertRaises(ValueError):
            apply.differences({}, self.desired)

    def test_staging_urls_and_update_plan(self):
        auth = apply.STAGING["auth"]
        self.assertEqual(auth["site_url"], "https://stag.snara.id")
        self.assertEqual(auth["additional_redirect_urls"], [
            "https://stag.snara.id/masuk/",
            "https://stag.sngroup.workers.dev/masuk/",
            "https://*-stag.sngroup.workers.dev/masuk/",
            "http://127.0.0.1:4173/masuk/",
        ])
        self.plan["changes"] = [
            {"path": ["auth", "site_url"], "class": "update"},
            {"path": ["auth", "additional_redirect_urls"], "class": "update"},
        ]
        apply.check_plan(self.plan, self.desired)
        old = {
            **self.actual,
            "site_url": "https://stag.sngroup.workers.dev",
            "uri_allow_list": ",".join(auth["additional_redirect_urls"][1:]),
        }
        self.assertEqual(apply.differences(old, self.desired), {
            "site_url": "https://stag.snara.id",
            "uri_allow_list": ",".join(auth["additional_redirect_urls"]),
        })

    def test_apply_and_verify(self):
        before = {**self.actual, "hook_before_user_created_enabled": False, "unrelated": True}
        before["external_google_enabled"] = False
        environment = {"STAGING_PROJECT_REF": self.ref, "SUPABASE_ACCESS_TOKEN": "fixture",
                       "SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID": "fixture-client",
                       "SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET": "fixture-secret"}
        expected = {"hook_before_user_created_enabled": True, "external_google_enabled": True,
                    "external_google_client_id": "fixture-client", "external_google_secret": "fixture-secret"}
        for reads in ([self.actual], [before, self.actual], [TimeoutError(), self.actual], [before] * 5):
            with patch.dict(os.environ, environment, clear=True), \
                    patch("apply.subprocess.run", return_value=subprocess.CompletedProcess([], 0, json.dumps(self.plan))), \
                    patch("apply.auth_api", side_effect=[before, None, *reads]) as api, \
                    patch("apply.time.sleep") as sleep, \
                    redirect_stdout(io.StringIO()) as stdout, redirect_stderr(io.StringIO()) as stderr:
                if reads[-1] is before:
                    with self.assertRaisesRegex(ValueError, "Baca ulang gagal"):
                        apply.main()
                else:
                    apply.main()
                self.assertEqual([item.args for item in sleep.call_args_list], [(3,)] * (len(reads) - 1))
                self.assertEqual([item.args for item in api.call_args_list[2:]], [(self.ref,)] * len(reads))
                self.assertEqual(api.call_args_list[1].args, (self.ref, expected))
                for field in ("external_google_client_id", "external_google_secret"):
                    self.assertNotIn(expected[field], stdout.getvalue() + stderr.getvalue())
                self.assertEqual(api.call_args_list[2].args, (self.ref,))
