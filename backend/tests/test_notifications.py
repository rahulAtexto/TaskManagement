"""Sending rules of notifications.py, against a small fake SendGrid. No database needed."""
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

import models  # noqa: E402
import notifications  # noqa: E402


class NotificationTests(unittest.TestCase):
    def setUp(self):
        self.requests, self.replies = [], []
        test = self

        class Handler(BaseHTTPRequestHandler):
            def do_POST(self):
                body = self.rfile.read(int(self.headers["Content-Length"]))
                test.requests.append((self.path, dict(self.headers), json.loads(body)))
                self.send_response(test.replies.pop(0) if test.replies else 202)
                self.end_headers()

            def log_message(self, *args):
                pass

        self.server = HTTPServer(("127.0.0.1", 0), Handler)
        threading.Thread(target=self.server.serve_forever, daemon=True).start()
        self.addCleanup(self.server.server_close)
        self.addCleanup(self.server.shutdown)
        for patch in (
            mock.patch.dict(os.environ, {
                "SENDGRID_API_KEY": "secret-key", "EMAIL_FROM": "notify@tionixone.com"}),
            mock.patch.object(notifications, "SENDGRID_URL", f"http://127.0.0.1:{self.server.server_port}/v3/mail/send"),
            mock.patch.object(notifications, "RETRY_WAIT_S", 0),
        ):
            patch.start()
            self.addCleanup(patch.stop)

    def send(self, account=None):
        background = BackgroundTasks()
        notifications.account_approved(
            background, account or models.User(name="A <b>", email="a@example.com"))
        for task in background.tasks:
            task.func(*task.args, **task.kwargs)

    def test_request_matches_sendgrid(self):
        self.send()
        (path, headers, body), = self.requests
        self.assertEqual(path, "/v3/mail/send")
        self.assertEqual(headers["Authorization"], "Bearer secret-key")
        self.assertEqual(body["from"]["email"], "notify@tionixone.com")
        self.assertEqual(body["personalizations"], [{"to": [{"email": "a@example.com"}]}])
        self.assertEqual([c["type"] for c in body["content"]], ["text/plain", "text/html"])
        self.assertIn("A &lt;b&gt;", body["content"][1]["value"])

    def test_retries_when_sendgrid_is_busy(self):
        self.replies = [503, 429, 202]
        self.send()
        self.assertEqual(len(self.requests), 3)

    def test_rejection_is_logged_once_without_the_key(self):
        self.replies = [403]
        with self.assertLogs("uvicorn.error", "ERROR") as logs:
            self.send()
        self.assertEqual(len(self.requests), 1)
        self.assertNotIn("secret-key", " ".join(logs.output))

    def test_no_retry_when_the_answer_is_late(self):
        with mock.patch.object(notifications.urllib.request, "urlopen", side_effect=TimeoutError) as urlopen, \
                self.assertLogs("uvicorn.error", "ERROR"):
            self.send()
        self.assertEqual(urlopen.call_count, 1)

    def test_nothing_is_sent_without_settings_or_address(self):
        self.send(models.User(name="A", email=None))
        with mock.patch.dict(os.environ, {"SENDGRID_API_KEY": ""}):
            self.send()
        self.assertEqual(self.requests, [])

    def test_signup_confirmation_repeats_nothing_from_the_public_form(self):
        background = BackgroundTasks()
        with mock.patch.dict(os.environ, {"ADMIN_EMAIL": "admin@example.com"}):
            notifications.signup_received(background, None, models.Client(
                client_name="Buy at spam.example", email="c@example.com", mobile="1"))
        for task in background.tasks:
            task.func(*task.args, **task.kwargs)
        sent = {b["personalizations"][0]["to"][0]["email"]: json.dumps(b) for _, _, b in self.requests}
        self.assertEqual(set(sent), {"c@example.com", "admin@example.com"})
        self.assertNotIn("spam.example", sent["c@example.com"])
        self.assertIn("spam.example", sent["admin@example.com"])

    def test_unexpected_errors_never_reach_the_caller(self):
        with self.assertLogs("uvicorn.error", "ERROR"):
            self.send(SimpleNamespace(name="A"))       # no email attribute


if __name__ == "__main__":
    unittest.main()
