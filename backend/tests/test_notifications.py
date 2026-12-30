"""Sending rules of notifications.py, against a small fake Amazon SES. No database needed."""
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

from botocore.exceptions import EndpointConnectionError, ReadTimeoutError  # noqa: E402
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
                status, error = test.replies.pop(0) if test.replies else (200, None)
                answer = json.dumps({"message": "details"} if error else {"MessageId": "1"}).encode()
                self.send_response(status)
                if error:
                    self.send_header("x-amzn-ErrorType", error)
                self.send_header("Content-Length", str(len(answer)))
                self.end_headers()
                self.wfile.write(answer)

            def log_message(self, *args):
                pass

        self.server = HTTPServer(("127.0.0.1", 0), Handler)
        threading.Thread(target=self.server.serve_forever, daemon=True).start()
        self.addCleanup(self.server.server_close)
        self.addCleanup(self.server.shutdown)
        for patch in (
            mock.patch.dict(os.environ, {
                "AWS_REGION": "ap-south-1", "EMAIL_FROM": "notify@tionixone.com",
                "AWS_ACCESS_KEY_ID": "key-id", "AWS_SECRET_ACCESS_KEY": "secret-key",
                "AWS_ENDPOINT_URL_SESV2": f"http://127.0.0.1:{self.server.server_port}",
                "NO_PROXY": "127.0.0.1"}),
            mock.patch.object(notifications, "_clients", {}),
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

    def test_request_matches_ses(self):
        self.send(models.User(name="Zoë <b>", email="a@example.com"))
        (path, headers, body), = self.requests
        self.assertEqual(path, "/v2/email/outbound-emails")
        self.assertIn("Credential=key-id/", headers["Authorization"])
        self.assertIn("/ap-south-1/ses/", headers["Authorization"])
        self.assertEqual(body["FromEmailAddress"], "Tionix <notify@tionixone.com>")
        self.assertEqual(body["Destination"], {"ToAddresses": ["a@example.com"]})
        content = body["Content"]["Simple"]
        self.assertEqual(set(content["Body"]), {"Text", "Html"})
        self.assertIn("Zoë &lt;b&gt;", content["Body"]["Html"]["Data"])
        for part in (content["Subject"], *content["Body"].values()):
            self.assertEqual(part["Charset"], "UTF-8")

    def test_retries_when_ses_is_busy(self):
        self.replies = [(503, "ServiceUnavailable"), (429, "TooManyRequestsException"), (200, None)]
        self.send()
        self.assertEqual(len(self.requests), 3)

    def test_gives_up_after_three_attempts(self):
        self.replies = [(503, "ServiceUnavailable")] * 5
        with self.assertLogs("uvicorn.error", "ERROR"):
            self.send()
        self.assertEqual(len(self.requests), 3)

    def test_rejection_is_logged_once_without_the_key(self):
        self.replies = [(400, "MessageRejected")]
        with self.assertLogs("uvicorn.error", "ERROR") as logs:
            self.send()
        self.assertEqual(len(self.requests), 1)
        self.assertIn("HTTP 400 MessageRejected: details", logs.output[0])
        self.assertNotIn("secret-key", " ".join(logs.output))

    def attempts_when(self, error):
        client = mock.Mock()
        client.send_email.side_effect = error
        with mock.patch.object(notifications, "_client", return_value=client), \
                self.assertLogs("uvicorn.error", "ERROR"):
            self.send()
        return client.send_email.call_count

    def test_no_retry_when_the_answer_is_late(self):
        self.assertEqual(self.attempts_when(ReadTimeoutError(endpoint_url="x")), 1)

    def test_retries_when_it_cannot_connect(self):
        self.assertEqual(self.attempts_when(EndpointConnectionError(endpoint_url="x")), 3)

    def test_nothing_is_sent_without_settings_or_address(self):
        self.send(models.User(name="A", email=None))
        for missing in ("AWS_REGION", "EMAIL_FROM"):
            with mock.patch.dict(os.environ, {missing: ""}):
                self.send()
        self.assertEqual(self.requests, [])

    def test_signup_confirmation_repeats_nothing_from_the_public_form(self):
        background = BackgroundTasks()
        with mock.patch.dict(os.environ, {"ADMIN_EMAIL": "admin@example.com"}):
            notifications.signup_received(background, None, models.Client(
                client_name="Buy at spam.example", email="c@example.com", mobile="1"))
        for task in background.tasks:
            task.func(*task.args, **task.kwargs)
        sent = {b["Destination"]["ToAddresses"][0]: json.dumps(b) for _, _, b in self.requests}
        self.assertEqual(set(sent), {"c@example.com", "admin@example.com"})
        self.assertNotIn("spam.example", sent["c@example.com"])
        self.assertIn("spam.example", sent["admin@example.com"])

    def test_unexpected_errors_never_reach_the_caller(self):
        with self.assertLogs("uvicorn.error", "ERROR"):
            self.send(SimpleNamespace(name="A"))       # no email attribute


if __name__ == "__main__":
    unittest.main()
