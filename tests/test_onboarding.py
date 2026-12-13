"""Provider boundary and budget checks for the first run."""

import unittest
from datetime import datetime, timezone
from tempfile import TemporaryDirectory
from unittest.mock import patch

from hooklab.apify import (
    ACTOR_ID,
    FALLBACK,
    Apify,
    Problem,
    estimate,
    estimate_items,
    plan,
    run_reference,
)
from hooklab.service import Workspace


class Onboarding(unittest.TestCase):
    def test_console_reference_strips_tab_and_query(self):
        for suffix in ("", "/", "?view=1", "/log#view", "/output?tab=1", "#input"):
            self.assertEqual(
                run_reference(
                    " https://console.apify.com/actors/runs/Run123" + suffix + " "
                ),
                "Run123",
            )
        self.assertEqual(run_reference("  Run123 "), "Run123")

    def test_only_console_run_links_or_ids(self):
        for bad in (
            "",
            "   ",
            None,
            123,
            [],
            "not an id",
            "https://example.org/actors/runs/Run123",
            "https://console.apify.com/storage/datasets/Run123",
            "https://api.apify.com/v2/actor-runs/Run123",
            "http://console.apify.com/actors/runs/Run123",
        ):
            with self.subTest(bad=bad), self.assertRaises(Problem):
                run_reference(bad)

    def test_link_requires_apify_and_matching_actor_and_owner(self):
        with TemporaryDirectory() as folder:
            workspace = Workspace(directory=folder)
            link = {"run": "https://console.apify.com/actors/runs/Run123?view=output"}
            with self.assertRaises(Problem):
                workspace.dispatch("sync", link)
            with patch.object(Apify, "request", return_value={"data": {"id": "mine"}}):
                workspace.connect("test-only")
                for actor, owner in ((ACTOR_ID, "other"), ("other", "mine")):
                    with patch.object(
                        workspace.client,
                        "request",
                        side_effect=[
                            {"data": {"id": "mine"}},
                            {
                                "data": {
                                    "id": "Run123",
                                    "userId": owner,
                                    "actId": actor,
                                    "status": "SUCCEEDED",
                                }
                            },
                        ],
                    ) as request:
                        with self.assertRaises(Problem):
                            workspace.dispatch("sync", link, workspace.nonce)
                        self.assertEqual(request.call_count, 2)
                        self.assertEqual(
                            request.call_args.args[0], "/actor-runs/Run123"
                        )

    def test_same_link_and_id_store_one_observation(self):
        profile = {"data": {"id": "mine"}}
        now = datetime.now(timezone.utc).isoformat()
        run = {
            "data": {
                "id": "Run123",
                "userId": "mine",
                "actId": ACTOR_ID,
                "finishedAt": now,
                "defaultDatasetId": "Results123",
                "status": "SUCCEEDED",
            }
        }
        rows = [
            {"shortCode": "Reel123", "ownerUsername": "example", "videoPlayCount": 19}
        ]
        with (
            TemporaryDirectory() as folder,
            patch.object(
                Apify,
                "request",
                side_effect=[profile, profile, run, rows, profile, run],
            ) as request,
        ):
            workspace = Workspace(directory=folder)
            workspace.connect("test-only")
            for ref in [
                "https://console.apify.com/actors/runs/Run123/output?tab=1",
                "Run123",
            ]:
                result = workspace.dispatch("sync", {"run": ref}, workspace.nonce)
                self.assertEqual(result["id"], "Run123")
                self.assertEqual(result["stored"], 1)
            sample = workspace.dispatch("study", {"post": "Reel123"}, workspace.nonce)
            self.assertEqual(len(sample["series"]), 1)
            urls = [event.args[0] for event in request.call_args_list]
            self.assertFalse(any("tab=1" in u for u in urls))
            self.assertEqual(sum(p.startswith("/datasets/") for p in urls), 1)

    def test_quote_itemizes_only_selected_add_ons(self):
        for speech in [False, True]:
            for shares in [False, True]:
                payload, _ = plan(
                    {
                        "targets": "example",
                        "limit": 6,
                        "cap": "1.00",
                        "transcripts": speech,
                        "shares": shares,
                    }
                )
                items = estimate_items(payload, FALLBACK)
                self.assertEqual("Speech transcripts" in items, speech)
                self.assertEqual("Share counts" in items, shares)
                if speech:
                    self.assertAlmostEqual(
                        items["Speech transcripts"], 6 * FALLBACK["transcript"]
                    )
                self.assertAlmostEqual(sum(items.values()), estimate(payload, FALLBACK))
