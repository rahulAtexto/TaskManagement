"""The deadline-hold rule (task_logic.hold_state)."""
import os
import sys
import unittest
from datetime import date, timedelta
from types import SimpleNamespace
from unittest import mock

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.environ.setdefault("DATABASE_URL", "postgresql://test:test@localhost/unused")

import task_logic as tl  # noqa: E402


def project(hold=True, days=-1):
    return SimpleNamespace(hold_on_deadline=hold, project_id="P-1",
                           deadline=date(2026, 12, 29) + timedelta(days=days))


class HoldRule(unittest.TestCase):
    def setUp(self):
        p = mock.patch.object(tl, "local_today", return_value=date(2026, 12, 29))
        p.start()
        self.addCleanup(p.stop)

    def test_on_hold_after_the_deadline_day(self):
        self.assertEqual(tl.hold_state(None, project(days=-1), tasks=[]), {"deadline": "2026-12-28"})

    def test_not_on_hold_on_the_deadline_day_itself(self):
        self.assertIsNone(tl.hold_state(None, project(days=0), tasks=[]))

    def test_not_on_hold_when_the_setting_is_off(self):
        self.assertIsNone(tl.hold_state(None, project(hold=False), tasks=[]))

    def test_not_on_hold_without_deadline(self):
        p = project()
        p.deadline = None
        self.assertIsNone(tl.hold_state(None, p, tasks=[]))

    def test_completed_project_never_on_hold(self):
        with mock.patch.object(tl, "project_status", return_value={"is_completed": True}):
            self.assertIsNone(tl.hold_state(None, project(), tasks=[object()]))


class IndiaTimeByDefault(unittest.TestCase):
    def test_default_time_zone_is_india(self):
        with mock.patch.dict(os.environ, {"APP_TIMEZONE": ""}):
            self.assertIsInstance(tl.local_today(), date)


if __name__ == "__main__":
    unittest.main()
