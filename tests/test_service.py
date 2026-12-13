from __future__ import annotations

import os
import threading
import unittest
from contextlib import closing
from http.client import HTTPConnection
from unittest.mock import patch

from hooklab import coach
from hooklab.apify import Apify, Problem
from hooklab.research import normalize
from hooklab.server import LocalHTTP
from hooklab.service import Workspace


class Loopback(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.app = LocalHTTP(Workspace())
        cls.worker = threading.Thread(target=cls.app.serve_forever, daemon=True)
        cls.worker.start()

    @classmethod
    def tearDownClass(cls):
        cls.app.shutdown()
        cls.worker.join(timeout=3)
        cls.app.server_close()

    def send(self, path, method="POST", extra=None):
        with closing(HTTPConnection(self.app.host, timeout=15)) as http:
            headers = {
                "Origin": self.app.origin,
                "X-Hook-Lab": "1",
                "Content-Type": "application/json",
                **(extra or {}),
            }
            # Match browser GETs. Leaving an unread body on the socket can
            # interrupt a large response when a loopback connection closes.
            http.request(method, path, b"{}" if method == "POST" else None, headers)
            r = http.getresponse()
            return r.status, r.read(), dict(r.headers)

    def test_document_only(self):
        status, _, headers = self.send("/", "GET")
        self.assertEqual(status, 200)
        self.assertEqual(headers["Cache-Control"], "no-store")
        self.assertIn("frame-ancestors 'none'", headers["Content-Security-Policy"])
        for p in (
            "/hooklab/store.py",
            "/data",
            "/api/workspace",
            "/.env",
            "/../LICENSE",
        ):
            self.assertEqual(self.send(p, "GET")[0], 404)

    def test_origin_and_host(self):
        for change in (
            {"Origin": "null"},
            {"Origin": "https://example.com"},
            {"Host": "example.com"},
            {"X-Hook-Lab": "0"},
            {"Content-Type": "text/plain"},
        ):
            self.assertEqual(self.send("/api/status", extra=change)[0], 403)
        self.assertEqual(self.send("/api/status")[0], 200)

    def test_no_session(self):
        for command in (
            "workspace",
            "owners",
            "profile",
            "save",
            "voice",
            "ai",
            "notes",
            "study",
            "sync",
            "outcome",
            "quote",
            "start",
        ):
            with self.subTest(command):
                self.assertEqual(self.send("/api/" + command)[0], 401)

    def test_entry_has_no_personal_data(self):
        content = self.send("/", "GET")[1]
        self.assertNotIn(b"apify_api_", content)
        self.assertNotIn(b"/Users/", content)


class Dependencies(unittest.TestCase):
    def test_captions_and_spoken_sources(self):
        r = normalize(
            {
                "shortCode": "test123",
                "owner": {"username": "AnOwner"},
                "transcript": {
                    "segments": [{"text": "Can this work?"}, {"text": "We tried it."}]
                },
            },
            "2026-02-01T20:22:00Z",
        )
        self.assertEqual(r["transcript"], "Can this work? We tried it.")

    def test_read_only_listing_filters_other_actors(self):
        api = Apify("test-no-network")
        api.account = "me"
        with patch.object(
            api,
            "request",
            return_value={"data": {"items": [{"actId": "other", "id": "run123"}]}},
        ):
            self.assertEqual(api.recent(), [])

    def test_no_model_credentials_without_configuration(self):
        with patch.dict(os.environ, {}, clear=True), self.assertRaises(Problem):
            coach.generate(None, {})

    def test_missing_proof_retries_have_a_limit(self):
        from unittest.mock import Mock

        db = Mock()
        db.posts.return_value = []
        db.get_pref.return_value = {}
        db.list_all.return_value = []
        draft = {"line": "My best reel got 10,000 saves."}
        with (
            patch.object(coach, "configured", return_value=True),
            patch.object(
                coach,
                "_request",
                side_effect=lambda _: [draft.copy() for _ in range(3)],
            ) as generate,
        ):
            result = coach.generate(
                db,
                {
                    "idea": "Films",
                    "viewer": "editors",
                    "reference": "",
                    "proof": "",
                    "payoff": "Read the result",
                },
            )
        self.assertEqual(generate.call_count, 3)
        self.assertEqual(len(result), 3)
