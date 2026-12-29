"""When the reminder emails are due (reminders.py). No database needed."""
import os
import sys
import unittest
from datetime import date, datetime, timedelta

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.environ.setdefault("DATABASE_URL", "postgresql://test:test@localhost/unused")

import reminders  # noqa: E402

NINE = datetime(2026, 12, 29, 9, 0)


class ProjectDeadline(unittest.TestCase):
    def test_day_before_from_nine(self):
        tomorrow = date(2026, 12, 30)
        self.assertIsNone(reminders.project_event(tomorrow, NINE - timedelta(minutes=1)))
        self.assertEqual(reminders.project_event(tomorrow, NINE), "soon")

    def test_nothing_on_the_deadline_day(self):
        self.assertIsNone(reminders.project_event(date(2026, 12, 29), NINE))

    def test_passed_but_not_for_old_projects(self):
        self.assertEqual(reminders.project_event(date(2026, 12, 28), NINE), "passed")
        self.assertIsNone(reminders.project_event(date(2026, 12, 20), NINE))

    def test_no_deadline(self):
        self.assertIsNone(reminders.project_event(None, NINE))


class TimeLimit(unittest.TestCase):
    def test_events(self):
        for left, event in ((timedelta(hours=3), None), (timedelta(hours=2), "low"), (timedelta(minutes=1), "low"),
                            (timedelta(0), "out"), (timedelta(hours=-5), "out"), (timedelta(days=-2), None)):
            self.assertEqual(reminders.timer_event(left), event, left)


if __name__ == "__main__":
    unittest.main()
