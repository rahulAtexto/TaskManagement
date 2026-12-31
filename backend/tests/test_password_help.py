"""Forgot password / username (password_routes.py) and the USD-only rules, on a small in-memory database."""
import os
import re
import sys
import unittest
from datetime import datetime, timedelta
from unittest import mock

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.environ.setdefault("DATABASE_URL", "postgresql://test:test@localhost/unused")
os.environ.setdefault("SECRET_KEY", "test-secret")

from fastapi import BackgroundTasks, HTTPException  # noqa: E402
from sqlalchemy import create_engine  # noqa: E402
from sqlalchemy.orm import sessionmaker  # noqa: E402

import convert_to_usd  # noqa: E402
import models  # noqa: E402
import notifications  # noqa: E402
import schemas  # noqa: E402
import task_logic as tl  # noqa: E402
from routes import password_routes as pr, user_routes, workflow_routes  # noqa: E402

NEW = "NewPass123"


class DbTest(unittest.TestCase):
    def setUp(self):
        engine = create_engine("sqlite://")
        models.Base.metadata.create_all(engine)
        self.db = sessionmaker(bind=engine)()
        self.addCleanup(engine.dispose)
        self.addCleanup(self.db.close)

    def add(self, *rows):
        self.db.add_all(rows)
        self.db.commit()
        return rows[0]

    def user(self, login, email=None, role="engineer", **more):
        return self.add(models.User(user_id=login, name=login, email=email, user_type=role, password="old", **more))

    def refused(self, status, fn, *args, **kwargs):
        with self.assertRaises(HTTPException) as e:
            fn(*args, **kwargs)
        self.assertEqual(e.exception.status_code, status)
        return e.exception.detail


class PasswordHelp(DbTest):
    def setUp(self):
        super().setUp()
        self.mails = []
        for patch in (
            mock.patch.object(notifications, "enabled", return_value=True),
            mock.patch.object(notifications, "_queue", side_effect=lambda _b, _e, build: self.mails.append(build())),
        ):
            patch.start()
            self.addCleanup(patch.stop)

    def ask(self, email):
        return pr.request_code.__wrapped__(None, pr.EmailIn(email=email), BackgroundTasks(), self.db)

    def code(self):
        return re.search(r"\b\d{6}\b", self.mails[-1][2][0]).group()

    def verify(self, email, code):
        return pr.verify_code.__wrapped__(None, pr.CodeIn(email=email, code=code), self.db)["accounts"]

    def reset(self, email, code, login, password=NEW):
        return pr.reset_password.__wrapped__(
            None, pr.ResetIn(email=email, code=code, login_id=login, new_password=password), BackgroundTasks(), self.db)

    def later(self, **delta):
        for row in self.db.query(models.PasswordResetCode):
            row.created_at -= timedelta(**delta)
            row.expires_at -= timedelta(**delta)
        self.db.commit()

    def test_every_kind_of_account_can_reset(self):
        for role in ("engineer", "member", "superadmin"):
            self.user(role, f"{role}@x.com", role)
        self.add(models.Client(client_code="CL1", client_name="C", username="cust", password="old", email="c@x.com"))
        for login, email in (("engineer", "engineer@x.com"), ("member", "member@x.com"),
                             ("superadmin", "superadmin@x.com"), ("cust", "c@x.com")):
            self.ask(f" {email.upper()} ")
            code = self.code()
            self.assertEqual([a["login_id"] for a in self.verify(email, code)], [login])
            self.reset(email, code, login)
            account = self.db.query(models.User).filter_by(user_id=login).first() \
                or self.db.query(models.Client).filter_by(username=login).first()
            self.assertTrue(user_routes.verify_password(NEW, account.password))
            self.assertEqual(self.mails[-1][0], [(None, email)])          # "password was changed"

    def test_customer_added_by_tionix_uses_the_contact_email(self):
        self.add(models.Client(client_code="CL1", client_name="C", username="cust", password="old", contacts=[
            models.ClientContactPerson(person_name="P", email_id="first@x.com"),
            models.ClientContactPerson(person_name="Q", email_id="second@x.com")]))
        self.ask("second@x.com")
        self.assertEqual(self.mails, [])
        self.ask("first@x.com")
        self.assertIn("cust", self.mails[-1][2][2])

    def test_unknown_email_gets_the_same_answer_and_no_email(self):
        self.user("a", "a@x.com")
        self.assertEqual(self.ask("nobody@x.com"), self.ask("a@x.com"))
        self.assertEqual(len(self.mails), 1)

    def test_blocked_accounts_get_nothing(self):
        self.user("p", "p@x.com", status="pending")
        self.user("i", "i@x.com", is_active=False)
        self.user("d", "d@x.com", deleted=True)
        for email in ("p@x.com", "i@x.com", "d@x.com", "", " "):
            self.ask(email)
        self.assertEqual(self.mails, [])

    def test_code_works_once_and_only_for_its_email(self):
        self.user("a", "a@x.com")
        self.user("b", "b@x.com")
        self.ask("a@x.com")
        code = self.code()
        self.refused(400, self.verify, "b@x.com", code)
        self.refused(400, self.reset, "a@x.com", code, "b")
        self.reset("a@x.com", code, "a")
        self.refused(400, self.reset, "a@x.com", code, "a")

    def test_code_expires(self):
        self.user("a", "a@x.com")
        self.ask("a@x.com")
        self.later(minutes=11)
        self.refused(400, self.verify, "a@x.com", self.code())

    def test_code_stops_after_five_wrong_tries(self):
        self.user("a", "a@x.com")
        self.ask("a@x.com")
        code = self.code()
        wrong = "000000" if code != "000000" else "111111"
        for _ in range(5):
            self.refused(400, self.verify, "a@x.com", wrong)
        self.refused(400, self.reset, "a@x.com", code, "a")

    def test_resend_limits_and_newest_code_only(self):
        self.user("a", "a@x.com")
        self.ask("a@x.com")
        first = self.code()
        self.ask("a@x.com")
        self.assertEqual(len(self.mails), 1)            # within a minute: not sent again
        self.later(minutes=2)
        self.ask("a@x.com")
        if self.code() != first:
            self.refused(400, self.verify, "a@x.com", first)
        for _ in range(6):
            self.later(minutes=2)
            self.ask("a@x.com")
        self.assertEqual(len(self.mails), 5)            # at most five an hour

    def test_weak_password_is_refused_and_the_code_still_works(self):
        self.user("a", "a@x.com")
        self.ask("a@x.com")
        for weak in ("short1A", "nocapital1", "NoNumber", " Space1234"):
            self.refused(400, self.reset, "a@x.com", self.code(), "a", weak)
        self.reset("a@x.com", self.code(), "a")

    def test_code_is_not_stored(self):
        self.user("a", "a@x.com")
        self.ask("a@x.com")
        self.assertNotIn(self.code(), self.db.query(models.PasswordResetCode).one().code_hash)

    def test_without_email_settings_it_says_so(self):
        with mock.patch.object(notifications, "enabled", return_value=False):
            self.refused(503, self.ask, "a@x.com")


class UsdOnly(DbTest):
    def setUp(self):
        super().setUp()
        self.admin = self.user("root", role="superadmin")

    def legacy(self):
        eng = self.user("e", ft_test_rate_per_day=1800, retest_rate_per_day=900,
                        rate_currency="INR", rate_currency_symbol="₹")
        self.add(models.TaskAssignment(project_id="P", engineer_id=eng.id, test_rate=1800))
        return eng

    def update(self, eng, **changes):
        return user_routes.update_user(eng.id, schemas.UserUpdate(**changes), self.db, self.admin)

    def test_pricing_is_always_usd(self):
        save = lambda **k: workflow_routes.save_country_pricing(  # noqa: E731
            workflow_routes.CountryPriceIn(country="India", ft_test_rate=20, retest_rate=10, **k), self.db, self.admin)
        self.assertEqual((save()["currency"], save(currency="usd")["currency_symbol"]), ("USD", "$"))
        self.refused(400, save, currency="INR")

    def test_old_rupee_rate_is_never_read_as_dollars(self):
        eng = self.legacy()
        self.refused(400, tl.ensure_usd_rates, self.db, eng)
        self.refused(400, self.update, eng, ft_test_rate_per_day=1800, retest_rate_per_day=900)
        self.refused(400, self.update, eng, ft_test_rate_per_day=20, rate_currency="USD")
        self.update(eng, name="New name")
        self.assertEqual((eng.name, eng.rate_currency), ("New name", "INR"))

    def test_entering_usd_keeps_old_tasks_in_their_currency(self):
        eng = self.legacy()
        self.update(eng, ft_test_rate_per_day=20, retest_rate_per_day=10, rate_currency="USD")
        tl.ensure_usd_rates(self.db, eng)
        task = self.db.query(models.TaskAssignment).one()
        self.db.refresh(task)
        self.assertEqual((task.test_rate, tl.currency_of(task)), (1800, ("INR", "₹")))

    def test_convert_script(self):
        eng = self.legacy()
        self.add(models.CountryPricing(country="China", currency="CNY", ft_test_rate=71, retest_rate=7.1))
        _, missing = convert_to_usd.convert(self.db, {"INR": 90.0})
        self.assertEqual(missing, {"CNY"})
        convert_to_usd.convert(self.db, {"INR": 90.0, "CNY": 7.1})
        task, price = self.db.query(models.TaskAssignment).one(), self.db.query(models.CountryPricing).one()
        self.assertEqual((eng.ft_test_rate_per_day, eng.retest_rate_per_day, eng.rate_currency), (20, 10, "USD"))
        self.assertEqual((task.test_rate, task.rate_currency), (20, "USD"))
        self.assertEqual((price.ft_test_rate, price.retest_rate, price.currency), (10, 1, "USD"))
        self.assertEqual(convert_to_usd.convert(self.db, {"INR": 90.0, "CNY": 7.1}), ([], set()))


if __name__ == "__main__":
    unittest.main()
