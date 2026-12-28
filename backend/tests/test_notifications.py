"""Sending rules of notifications.py, against a small fake email app. No database needed."""
import json
import os
import sys
import threading
import unittest
from http.server import BaseHTTPRequestHandler, HTTPServer
from types import SimpleNamespace
from unittest import mock

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.environ.setdefault("DATABASE_URL", "postgresql://test:test@localhost/unused")

from fastapi import BackgroundTasks  # noqa: E402

import notifications  # noqa: E402


class NotificationTests(unittest.TestCase):
    def setUp(self):
        self.requests, self.replies = [], []
        test = self

        class Handler(BaseHTTPRequestHandler):
            def do_POST(self):
                body = self.rfile.read(int(self.headers["Content-Length"]))
                test.requests.append((self.path, dict(self.headers), json.loads(body)))
                self.send_response(test.replies.pop(0) if test.replies else 200)
                self.send_header("Location", "/elsewhere")
                self.end_headers()

            def do_GET(self):
                test.fail("redirect was followed")

            def log_message(self, *args):
                pass

        self.server = HTTPServer(("127.0.0.1", 0), Handler)
        threading.Thread(target=self.server.serve_forever, daemon=True).start()
        self.addCleanup(self.server.server_close)
        self.addCleanup(self.server.shutdown)
        for patch in (
            mock.patch.dict(os.environ, {
                "EMAIL_API_URL": f"http://127.0.0.1:{self.server.server_port}/",
                "EMAIL_API_KEY": "secret-key", "EMAIL_FROM": "notify@tionixone.com"}),
            mock.patch.object(notifications, "RETRY_WAIT_S", 0),
        ):
            patch.start()
            self.addCleanup(patch.stop)

    def send(self, account=None):
        background = BackgroundTasks()
        notifications.account_approved(
            background, account or SimpleNamespace(name="A <b>", email="a@example.com"))
        for task in background.tasks:
            task.func(*task.args, **task.kwargs)

    def test_request_matches_the_email_app(self):
        self.send()
        (path, headers, body), = self.requests
        self.assertEqual(path, "/api/v1/emails")
        self.assertEqual(headers["X-Api-Key"], "secret-key")
        self.assertEqual((body["from"], body["to"]), ("notify@tionixone.com", ["a@example.com"]))
        self.assertIn("A &lt;b&gt;", body["html"])

    def test_retry_keeps_the_same_key(self):
        self.replies = [503, 429, 200]
        self.send()
        self.assertEqual(len(self.requests), 3)
        self.assertEqual(len({h["Idempotency-Key"] for _, h, _ in self.requests}), 1)

    def test_rejections_and_redirects_are_logged_once_without_the_key(self):
        for code in (403, 302):
            self.requests.clear()
            self.replies = [code]
            with self.assertLogs("uvicorn.error", "ERROR") as logs:
                self.send()
            self.assertEqual(len(self.requests), 1)
            self.assertNotIn("secret-key", " ".join(logs.output))

    def test_nothing_is_sent_without_settings_or_address(self):
        self.send(SimpleNamespace(name="A", email=None))
        with mock.patch.dict(os.environ, {"EMAIL_API_KEY": ""}):
            self.send()
        self.assertEqual(self.requests, [])

    def test_unexpected_errors_never_reach_the_caller(self):
        with self.assertLogs("uvicorn.error", "ERROR"):
            self.send(SimpleNamespace(name="A"))       # no email attribute


if __name__ == "__main__":
    unittest.main()
