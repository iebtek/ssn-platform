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

    def test_foreign_and_default_diff(self):
        for kind in ("update", "local_only", "remote_only"):
            self.plan["changes"] = [{"path": ["auth", "enable_signup"], "class": kind, "local": True}]
            with self.assertRaisesRegex(ValueError, "auth.enable_signup"):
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

    def test_apply_and_verify(self):
        before = {**self.actual, "hook_before_user_created_enabled": False, "unrelated": True}
        for after in (self.actual, before):
            with patch.dict(os.environ, {"STAGING_PROJECT_REF": self.ref, "SUPABASE_ACCESS_TOKEN": "fixture"}), \
                    patch("apply.subprocess.run", return_value=subprocess.CompletedProcess([], 0, json.dumps(self.plan))), \
                    patch("apply.auth_api", side_effect=[before, None, after]) as api:
                if after is before:
                    with self.assertRaisesRegex(ValueError, "Baca ulang gagal"):
                        apply.main()
                else:
                    apply.main()
                self.assertEqual(api.call_args_list[1].args, (self.ref, {"hook_before_user_created_enabled": True}))
                self.assertEqual(api.call_args_list[2].args, (self.ref,))
