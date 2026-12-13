"""The only network data source. Never send the token in URLs or error messages."""

from __future__ import annotations

import json
import math
import re
import socket
import ssl
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from decimal import Decimal, InvalidOperation

ACTOR = "apify~instagram-reel-scraper"
ACTOR_ID = "xMc5Ga1oCONPmWJIa"
BASE = "https://api.apify.com/v2"
MAX_ROWS = 1000
MAX_CAP = 25
TERMINAL = ("SUCCEEDED", "FAILED", "TIMED-OUT", "ABORTED")
FALLBACK = {
    "actor-start": 0.001,
    "reel": 0.0026,
    "transcript": 0.048,
    "shares-count": 0.007,
}


class Problem(Exception):
    def __init__(self, message: str, status: int = 400):
        super().__init__(message)
        self.status = status


def integer(v, name: str, low: int, high: int) -> int:
    if (
        isinstance(v, bool)
        or not re.fullmatch(r"[0-9]{1,10}", str(v))
        or not low <= int(v) <= high
    ):
        raise Problem(f"{name} must be a whole number from {low} to {high}.")
    return int(v)


def clean_id(v) -> str:
    if not isinstance(v, str) or not re.fullmatch(r"[A-Za-z0-9_-]{5,64}", v):
        raise Problem("Paste a valid Apify run ID from the Runs tab.")
    return v


def run_reference(value) -> str:
    """Extract an ID locally. Never follow a pasted URL or retain its query."""
    if isinstance(value, str):
        value = value.strip()
        if re.fullmatch(r"[A-Za-z0-9_-]{5,64}", value):
            return value
        match = re.fullmatch(
            r"https://console\.apify\.com/actors/runs/([A-Za-z0-9_-]{5,64})"
            r"(?:/(?:log|input|output|storage|stats))?/?(?:[?#][^\s]*)?",
            value,
        )
        if match:
            return match[1]
    raise Problem("Use a run ID or an Apify Console run link from the Runs tab.")


def instagram_target(value: str) -> str:
    # Only identifiers reach the Actor, never an arbitrary URL.
    handle = value.strip().lstrip("@")
    if re.match(r"^(?:www\.)?instagram\.com/", handle, flags=re.IGNORECASE):
        handle = "https://" + handle
    if handle.startswith(("https://", "http://")):
        u = urllib.parse.urlsplit(handle)
        if u.netloc.lower() not in (
            "instagram.com",
            "www.instagram.com",
            "m.instagram.com",
        ):
            raise Problem("Use an Instagram profile or direct Instagram reel link.")
        path = u.path.strip("/")
        reel = re.fullmatch(r"(?:reel|reels|p)/([A-Za-z0-9_-]{4,64})", path)
        if reel:
            return f"https://www.instagram.com/reel/{reel.group(1)}/"
        handle = path
    if (
        not re.fullmatch(r"[A-Za-z0-9_][A-Za-z0-9_.]{0,29}", handle)
        or ".." in handle
        or handle.endswith(".")
    ):
        raise Problem(
            "Use public Instagram handles separated by commas, or paste a reel URL."
        )
    return handle.lower()


def plan(spec: dict) -> tuple[dict, str]:
    raw = spec.get("targets")
    if not isinstance(raw, str) or not raw.strip() or len(raw) > 6000:
        raise Problem("Enter at least one creator or reel.")
    targets = list(
        dict.fromkeys(
            instagram_target(s) for s in re.split(r"[,\s]+", raw.strip()) if s
        )
    )
    if not 1 <= len(targets) <= 20:
        raise Problem("Choose 1–20 creators or direct links per run.")
    direct = sum(x.startswith("https://") for x in targets)
    if direct and direct != len(targets):
        raise Problem(
            "Run handles and direct links separately so the estimate is accurate."
        )
    limit = 1 if direct else integer(spec.get("limit"), "Reels per creator", 1, 50)
    try:
        cap = Decimal(str(spec.get("cap")))
        if (
            not cap.is_finite()
            or not Decimal("0.01") <= cap <= MAX_CAP
            or cap.as_tuple().exponent < -2
        ):
            raise InvalidOperation
    except (ValueError, InvalidOperation):
        raise Problem(
            f"Set a per-run cap from $0.01 to ${MAX_CAP}.00 in whole cents."
        ) from None
    return {
        "username": targets,
        "resultsLimit": limit,
        "skipPinnedPosts": True,
        "includeTranscript": spec.get("transcripts") is True,
        "includeSharesCount": spec.get("shares") is True,
    }, f"{cap:.2f}"


def estimate_items(body: dict, rates: dict) -> dict:
    """Assume one started minute per reel when transcription is enabled."""
    count = len(body["username"]) * body["resultsLimit"]
    parts = {"Run start": rates["actor-start"], "Reels": rates["reel"] * count}
    if body["includeTranscript"]:
        parts["Speech transcripts"] = rates["transcript"] * count
    if body["includeSharesCount"]:
        parts["Share counts"] = rates["shares-count"] * count
    return {k: round(v, 7) for k, v in parts.items()}


def estimate(body: dict, rates: dict) -> float:
    return round(sum(estimate_items(body, rates).values()), 5)


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


class Apify:
    def __init__(self, token: str):
        self._token = token.strip()
        if not self._token or not re.fullmatch(r"[!-~]{1,512}", self._token):
            raise Problem("Paste your Apify API token, then connect.", 401)
        self.account = ""
        self._http = urllib.request.build_opener(NoRedirect)

    def request(self, path: str, body: dict | None = None, authenticated=True):
        headers = {"Accept": "application/json", "User-Agent": "HookLab/1.0"}
        if authenticated:
            headers["Authorization"] = "Bearer " + self._token
        raw = None
        if body is not None:
            raw = json.dumps(body).encode()
            headers["Content-Type"] = "application/json"
        req = urllib.request.Request(BASE + path, data=raw, headers=headers)
        try:
            with self._http.open(req, timeout=32) as res:
                payload = res.read(12 * 1024 * 1024 + 1)
                if len(payload) > 12 * 1024 * 1024:
                    raise Problem(
                        "Apify returned a very large result. Try a smaller run.", 502
                    )
                return json.loads(payload)
        except urllib.error.HTTPError as e:
            messages = {
                400: "Apify rejected the settings. Check your handle, add-ons and spending cap.",
                401: "Apify could not verify this token. Check it in Apify Console and reconnect.",
                402: "Apify could not start the run. Check your usage and billing limits.",
                403: "This token or plan lacks access. Check its scopes or turn off the shares add-on.",
                404: "Run or dataset unavailable. Check the run ID, account and retention period.",
                429: "Apify is busy or rate limited. Wait a moment and try again.",
            }
            raise Problem(
                messages.get(
                    e.code, f"Apify returned HTTP {e.code}. Check the run in Console."
                ),
                e.code if e.code in messages else 502,
            ) from None
        except (
            socket.timeout,
            OSError,
            ValueError,
            ssl.SSLError,
            urllib.error.URLError,
        ):
            message = (
                "Could not reach Apify. Check your network and Python certificates."
            )
            if body is not None:
                message += " Check Apify Console before starting another run. This one may already be active."
            raise Problem(message, 502) from None

    def verify(self):
        profile = self.request("/users/me").get("data", {})
        uid = profile.get("id")
        if not uid or (self.account and uid != self.account):
            raise Problem(
                "Apify account verification failed. Reconnect to continue.", 401
            )
        self.account = str(uid)
        return str(profile.get("username") or "Connected")

    def pricing(self):
        try:
            infos = self.request(f"/acts/{ACTOR}", authenticated=False)["data"][
                "pricingInfos"
            ]
            now = datetime.now(timezone.utc).isoformat()
            latest = max(
                (p for p in infos if p.get("startedAt", "") <= now),
                key=lambda p: p["startedAt"],
            )
            events = latest["pricingPerEvent"]["actorChargeEvents"]
            rates = {
                k: float(
                    events[k]["eventTieredPricingUsd"]["FREE"]["tieredEventPriceUsd"]
                )
                for k in FALLBACK
            }
            if any(not math.isfinite(v) or v < 0 for v in rates.values()):
                raise ValueError
            return rates, True
        except (Problem, KeyError, ValueError, TypeError):
            return FALLBACK.copy(), False

    def start(self, body, cap):
        if not self.account:
            raise Problem("Connect to Apify first.", 401)
        run = self.request(f"/acts/{ACTOR}/runs?maxTotalChargeUsd={cap}", body).get(
            "data", {}
        )
        if not run.get("id"):
            raise Problem(
                "Apify did not return an ID. Check Console before retrying.", 502
            )
        return clean_id(run["id"])

    def recent(self):
        results = (
            self.request(f"/acts/{ACTOR}/runs?desc=1&limit=20")
            .get("data", {})
            .get("items", [])
        )
        return [
            {"id": r["id"], "status": r["status"], "at": r.get("startedAt", "")}
            for r in results
            if r.get("actId") == ACTOR_ID
            and r.get("userId", self.account) == self.account
        ]

    def run(self, run_id: str):
        r = self.request("/actor-runs/" + clean_id(run_id))["data"]
        if not self.account or r.get("userId") != self.account:
            raise Problem("Use a run owned by the connected Apify account.", 403)
        if r.get("actId") != ACTOR_ID or r.get("id") != run_id:
            raise Problem("Choose a run from apify/instagram-reel-scraper.")
        if r.get("status") == "SUCCEEDED" and not r.get("finishedAt"):
            raise Problem("The run has no capture time yet. Try again shortly.")
        return r

    def items(self, run):
        if run["status"] != "SUCCEEDED":
            raise Problem("Wait for the run to finish before reading its dataset.")
        dataset = clean_id(run["defaultDatasetId"])
        fields = (
            "shortCode,shortcode,code,url,inputUrl,ownerUsername,owner,timestamp,videoPlayCount,"
            "playCount,videoViewCount,likesCount,commentsCount,sharesCount,shareCount,reshareCount,"
            "videoDuration,caption,transcript,isPinned,paidPartnership,error,errorDescription"
        )
        rows = []
        while len(rows) < MAX_ROWS:
            page = self.request(
                f"/datasets/{dataset}/items?format=json&clean=true&fields={fields}"
                f"&offset={len(rows)}&limit=100"
            )
            if not isinstance(page, list):
                raise Problem(
                    "The Apify dataset format changed. Update Hook Lab before retrying.",
                    502,
                )
            rows.extend(page)
            if len(page) < 100:
                break
        return rows[:MAX_ROWS]
