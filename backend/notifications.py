"""
Automatic emails, sent through Twilio SendGrid.

An endpoint saves its change first, then calls one of the functions below. They
only queue the email: it goes out after the response, so a slow or broken email
service never delays or fails the user's action.

Settings in backend/.env (nothing is sent until the first two are set):
  SENDGRID_API_KEY   SendGrid API key with only the "Mail Send" permission
  EMAIL_FROM         sender on the domain verified in SendGrid, e.g. notify@tionixone.com
  ADMIN_EMAIL        who hears about new sign-ups (default: the email of every Super Admin account)
  APP_URL            link used in the emails (default https://tionixone.com)
"""
import html
import json
import logging
import os
import time
import urllib.error
import urllib.request

from sqlalchemy import func

import access
import models

log = logging.getLogger("uvicorn.error")

# SENDGRID_API_URL is only for tests (a fake server); normally SendGrid itself
SENDGRID_URL = os.getenv("SENDGRID_API_URL", "").strip() or "https://api.sendgrid.com/v3/mail/send"
SENDER_NAME = "Tionix"
ATTEMPTS = 3
RETRY_WAIT_S = 2
TIMEOUT_S = 10


# ───────────────────────── the emails ─────────────────────────
def task_assigned(background, db, task):
    """New task, or a task moved to another engineer -> the engineer."""
    _queue(background, "assigned", lambda: (
        _staff(db, task.engineer_id),
        f"New task: project {task.project_id}",
        [f"You have been assigned a task on project {task.project_id}.",
         "Please sign in to see the details."],
    ))


def task_submitted(background, db, task):
    """Engineer pressed "I have completed" -> the Tionix member."""
    _queue(background, "submitted", lambda: (
        _staff(db, task.member_id),
        f"Ready for review: project {task.project_id}",
        [f"{task.engineer_name or 'The engineer'} has completed the work on project {task.project_id}. "
         "It is waiting for your review."]
        + ([f"Note: {task.completion_note}"] if task.completion_note else []),
    ))


def task_sent_back(background, db, task):
    """Work rejected by the member or the Super Admin -> the engineer."""
    _queue(background, "sent-back", lambda: (
        _staff(db, task.engineer_id),
        f"Correction needed: project {task.project_id}",
        [f"Your work on project {task.project_id} was sent back for correction.",
         f"Reason: {task.review_note}"],
    ))


def task_approved(background, db, task):
    """Final approval by the Super Admin -> the engineer and the member."""
    _queue(background, "approved", lambda: (
        _staff(db, task.engineer_id, task.member_id),
        f"Task completed: project {task.project_id}",
        [f"The work on project {task.project_id} has received the final approval. The task is completed."],
    ))


def account_approved(background, account):
    """Sign-up approved -> the new customer or engineer."""
    _queue(background, "account-approved", lambda: (
        [(_account_name(account), account.email)],
        "Your Tionix account is approved",
        ["Your account has been approved. You can now sign in."],
    ))


def login_help(background, email, logins, code, minutes):
    """Forgot password / username -> the person who asked, with a code and their login ID(s)."""
    _queue(background, "login-help", lambda: (
        [(None, email)],
        "Your Tionix login code",
        [f"Your code is: {code}",
         f"It works for {minutes} minutes. Enter it on the website to choose a new password.",
         ("Your login ID: " if len(logins) == 1 else "Your login IDs: ") + ", ".join(logins),
         "Never give this code to anyone. If you did not ask for it, you can ignore this email; "
         "your password stays the same."],
    ))


def password_changed(background, email, login):
    """Password changed with an emailed code -> that person."""
    _queue(background, "password-changed", lambda: (
        [(None, email)],
        "Your Tionix password was changed",
        [f"The password of {login} was just changed.",
         "If this was not you, please contact Tionix right away."],
    ))


def signup_received(background, db, account):
    """New sign-up -> a confirmation to that person, and an alert to the Super Admin."""
    # Anyone can type any address on the public form, so the confirmation
    # repeats nothing they typed. Otherwise it could be used to send spam.
    _queue(background, "signup-received", lambda: (
        [(None, account.email)],
        "We received your Tionix sign-up",
        ["Thank you for signing up. Your account is waiting for approval.",
         "We will email you when it has been reviewed.",
         "If you did not sign up, you can ignore this email."],
    ))
    kind = "customer" if isinstance(account, models.Client) else "engineer"
    mobile = getattr(account, "mobile", None) or getattr(account, "mobile_number", None)
    _queue(background, "signup-alert", lambda: (
        _super_admins(db),
        f"New {kind} sign-up waiting for approval",
        [f"A new {kind} has signed up and is waiting for your approval.",
         f"Name: {_account_name(account)}\nEmail: {account.email}\nMobile: {mobile or '-'}",
         "Open Menu > Sign-up approvals to approve or reject it."],
    ))


def account_rejected(background, account):
    """Sign-up rejected -> that customer or engineer."""
    _queue(background, "account-rejected", lambda: (
        [(_account_name(account), account.email)],
        "Your Tionix sign-up was not approved",
        ["Thank you for your interest. We are not able to approve your sign-up at this time.",
         "If you think this is a mistake, please contact us."],
    ))


def project_on_hold(background, db, project):
    """Deadline passed on a project set to stop -> the customer, its member and the Super Admin."""
    when = project.deadline.strftime("%d %b %Y")
    _queue(background, "on-hold-customer", lambda: (
        _customer(db, project.client_id),
        f"Project {project.project_id}: deadline passed, work on hold",
        [f"The deadline of your project {project.project_id} was {when}.",
         "The work is now on hold. To continue, please sign in and choose a new deadline "
         "(Project List > Extend deadline)."],
    ))
    _queue(background, "on-hold-staff", lambda: (
        _staff(db, project.member_id) + _super_admins(db),
        f"On hold: project {project.project_id} (deadline {when} passed)",
        [f"The customer's deadline for project {project.project_id} passed on {when}.",
         "The project is on hold: no work can be done until the customer or the Super Admin "
         "sets a new deadline. Running time limits were paused."],
    ))


def project_released(background, db, project, by_customer):
    """A new deadline was set on a project on hold -> the member and the Super Admin (and the
    customer when Tionix set it)."""
    when = project.deadline.strftime("%d %b %Y")
    who = "The customer" if by_customer else "Tionix"
    why = (f"{who} set a new deadline for project {project.project_id}: {when}."
           if project.hold_on_deadline else
           f"Tionix switched off the deadline hold for project {project.project_id}.")
    _queue(background, "released-staff", lambda: (
        _staff(db, project.member_id) + _super_admins(db),
        f"Work can continue: project {project.project_id}",
        [why,
         "The project is no longer on hold. Press Start in Manage Task to continue."],
    ))
    if not by_customer:
        _queue(background, "released-customer", lambda: (
            _customer(db, project.client_id),
            f"Project {project.project_id}: new deadline {when}",
            [f"The deadline of your project {project.project_id} is now {when}. The work continues."],
        ))


# ───────────────────────── device return ─────────────────────────
def return_requested(background, db, ret):
    """Super Admin unlocked the return -> the engineer."""
    _queue(background, "return-requested", lambda: (
        _staff(db, ret.engineer_id),
        f"Please return the devices: project {ret.project_id}",
        [f"The work on project {ret.project_id} is completed. Please return the devices you collected.",
         f"Return to: {ret.contact_name}, {ret.contact_mobile}\n{ret.return_address}"]
        + ([f"Note: {ret.note}"] if ret.note else [])
        + ["Sign in and press Return devices on your dashboard to record the return proof."],
    ))


def return_submitted(background, db, ret, member_id):
    """Engineer recorded the return proof -> the Tionix member (and the Super Admin)."""
    _queue(background, "return-submitted", lambda: (
        _staff(db, member_id) + _super_admins(db),
        f"Device return to check: project {ret.project_id}",
        [f"The engineer recorded the device return for project {ret.project_id}.",
         "Open Device proofs to check and approve it."],
    ))


def return_member_approved(background, db, ret):
    """Tionix member approved the return -> the Super Admin."""
    _queue(background, "return-member-approved", lambda: (
        _super_admins(db),
        f"Device return waiting for final approval: project {ret.project_id}",
        [f"The Tionix member approved the device return for project {ret.project_id}.",
         "It is waiting for your final approval in Device proofs."],
    ))


def return_rejected(background, db, ret):
    """Return proof rejected -> the engineer."""
    _queue(background, "return-rejected", lambda: (
        _staff(db, ret.engineer_id),
        f"Device return needs correction: project {ret.project_id}",
        [f"Your device return proof for project {ret.project_id} was not accepted.",
         f"Reason: {ret.review_note}",
         "Please record the return proof again."],
    ))


def return_approved(background, db, ret):
    """Final approval -> the engineer: ready to dispatch."""
    _queue(background, "return-approved", lambda: (
        _staff(db, ret.engineer_id),
        f"Ready to dispatch: project {ret.project_id}",
        [f"The device return for project {ret.project_id} is approved. You can dispatch the devices now.",
         f"Send to: {ret.contact_name}, {ret.contact_mobile}\n{ret.return_address}",
         "After sending them, press Mark as dispatched on your dashboard and enter the courier "
         "company and tracking number (or who received them, if by hand)."],
    ))


def return_dispatched(background, db, ret, client_id, member_id, how=None):
    """Engineer dispatched the devices -> the customer, the member and the Super Admin."""
    lines = [f"The devices for project {ret.project_id} have been dispatched to {ret.contact_name}."]
    if how:
        lines.append(how)
    _queue(background, "return-dispatched-customer", lambda: (
        _customer(db, client_id), f"Your devices are on the way: project {ret.project_id}", lines))
    _queue(background, "return-dispatched-staff", lambda: (
        _staff(db, member_id) + _super_admins(db), f"Devices dispatched: project {ret.project_id}", lines))


# ───────────────────────── accounts and projects ─────────────────────────
def account_created(background, db, account):
    """Tionix made an account for someone -> that person. Never contains the password."""
    is_client = isinstance(account, models.Client)
    login = account.username if is_client else account.user_id
    _queue(background, "account-created", lambda: (
        _customer(db, account.client_id) if is_client else _staff(db, account.id),
        "Your Tionix account is ready",
        ["An account has been created for you.",
         f"Login ID: {login}",
         "Please ask your Tionix contact for the password."],
    ))


def project_created(background, db, project):
    """New project -> the Super Admin, and a confirmation to the customer."""
    _queue(background, "project-created-customer", lambda: (
        _customer(db, project.client_id),
        f"Project created: {project.project_id}",
        [f"Your project {project.project_id} (service number {project.service}) has been created.",
         "We will email you when the work is completed."],
    ))
    _queue(background, "project-created-admin", lambda: (
        _super_admins(db),
        f"New project: {project.project_id}",
        [f"A new project was created: {project.project_id} (service number {project.service}).",
         f"Deadline: {_day(project.deadline)}",
         "Open the Project inbox to give it to a Tionix member."],
    ))


def project_given(background, db, project):
    """The Super Admin gave a project to a member -> that member."""
    _queue(background, "project-given", lambda: (
        _staff(db, project.member_id),
        f"New project for you: {project.project_id}",
        [f"You are now responsible for project {project.project_id}.",
         f"Deadline: {_day(project.deadline)}"],
    ))


def deadline_changed(background, db, project, tasks, released):
    """The deadline was moved -> the engineers still working and their members.
    A project released from hold already told its member (project_released)."""
    _queue(background, "deadline-changed", lambda: (
        _staff(db, *(t.engineer_id for t in tasks), *([] if released else _members(project, tasks))),
        f"New deadline: project {project.project_id}",
        [f"The deadline of project {project.project_id} is now {_day(project.deadline)}."],
    ))


def project_completed(background, db, project):
    """Every task has the final approval -> the customer."""
    _queue(background, "project-completed", lambda: (
        _customer(db, project.client_id),
        f"Your project is completed: {project.project_id}",
        [f"All the work on your project {project.project_id} is completed and approved.",
         "Sign in to see the details and documents."],
    ))


# ───────────────────────── tasks and device proof ─────────────────────────
def task_taken_away(background, db, task, old_engineer_id):
    """Task moved to someone else -> the engineer who had it."""
    _queue(background, "task-taken-away", lambda: (
        _staff(db, old_engineer_id),
        f"Task moved: project {task.project_id}",
        [f"Your task on project {task.project_id} was given to another engineer. "
         "You don't need to do anything more for it."],
    ))


def task_new_member(background, db, task):
    """Task moved to another Tionix member -> the new member."""
    _queue(background, "task-new-member", lambda: (
        _staff(db, task.member_id),
        f"New task for you to manage: project {task.project_id}",
        [f"You now manage the task of {task.engineer_name or 'the engineer'} on project {task.project_id}."],
    ))


def proof_submitted(background, db, task):
    """Engineer recorded the device collection -> the member."""
    _queue(background, "proof-submitted", lambda: (
        _staff(db, task.member_id),
        f"Device proof to check: project {task.project_id}",
        [f"{task.engineer_name or 'The engineer'} submitted the device proof for project {task.project_id}.",
         "Open Device proofs to approve or reject it."],
    ))


def proof_reviewed(background, db, task, proof):
    """Device proof approved or rejected -> the engineer who recorded it."""
    if proof.status == "approved":
        subject, lines = f"Device proof approved: project {task.project_id}", [
            f"Your device proof for project {task.project_id} was approved."]
    else:
        subject, lines = f"Device proof rejected: project {task.project_id}", [
            f"Your device proof for project {task.project_id} was not accepted.",
            f"Reason: {proof.review_note}", "Please submit the proof again."]
    _queue(background, "proof-" + proof.status, lambda: (_staff(db, proof.engineer_id), subject, lines))


def task_member_approved(background, db, task):
    """Member approved the work -> the Super Admin, for the final approval."""
    _queue(background, "member-approved", lambda: (
        _super_admins(db),
        f"Final approval needed: project {task.project_id}",
        [f"The Tionix member approved the work of {task.engineer_name or 'the engineer'} "
         f"on project {task.project_id}.",
         "It is waiting for your final approval in Deadlines & reviews."],
    ))


def completion_cancelled(background, db, task):
    """Engineer took back "I have completed" -> the member."""
    _queue(background, "completion-cancelled", lambda: (
        _staff(db, task.member_id),
        f"Review no longer needed: project {task.project_id}",
        [f"{task.engineer_name or 'The engineer'} took back \"I have completed\" for project {task.project_id}. "
         "You will get a new email when the work is ready."],
    ))


def time_changed(background, db, task, left):
    """The time limit was extended or set again -> the engineer."""
    _queue(background, "time-changed", lambda: (
        _staff(db, task.engineer_id),
        f"Your time limit changed: project {task.project_id}",
        [f"Your time limit for project {task.project_id} was changed. You now have {left} of working time left."],
    ))


# ───────────────────────── reminders (sent by reminders.py) ─────────────────────────
def deadline_tomorrow(background, db, project, tasks):
    """-> the engineers still working, and their members."""
    _queue(background, "deadline-tomorrow", lambda: (
        _staff(db, *(t.engineer_id for t in tasks), *_members(project, tasks)),
        f"Deadline tomorrow: project {project.project_id}",
        [f"The deadline of project {project.project_id} is tomorrow, {_day(project.deadline)}. "
         "The work is not finished yet."],
    ))


def deadline_passed(background, db, project, tasks):
    """-> the engineers still working, their members and the Super Admin. A project
    that stops at its deadline already told the last two (project_on_hold)."""
    hold = project.hold_on_deadline
    _queue(background, "deadline-passed", lambda: (
        _staff(db, *(t.engineer_id for t in tasks), *([] if hold else _members(project, tasks)))
        + ([] if hold else _super_admins(db)),
        f"Deadline passed: project {project.project_id}",
        [f"The deadline of project {project.project_id} was {_day(project.deadline)} and the work is not finished."]
        + (["The project is on hold until a new deadline is set."] if hold else []),
    ))


def time_low(background, db, task, left):
    """-> the engineer."""
    _queue(background, "time-low", lambda: (
        _staff(db, task.engineer_id),
        f"{left} left: project {task.project_id}",
        [f"You have about {left} of working time left on project {task.project_id}."],
    ))


def time_out(background, db, task):
    """-> the engineer and the member."""
    _queue(background, "time-out", lambda: (
        _staff(db, task.engineer_id, task.member_id),
        f"Time limit reached: project {task.project_id}",
        [f"The time limit of {task.engineer_name or 'the engineer'} on project {task.project_id} has run out "
         "and the work is not finished.",
         "The work can continue. The member can give more time in Deadlines & reviews."],
    ))


class RunNow:
    """Stands in for FastAPI's background tasks outside a request (the deadline check)."""

    def add_task(self, fn, *args, **kwargs):
        fn(*args, **kwargs)


def _customer(db, client_id):
    c = db.query(models.Client).filter(models.Client.client_id == client_id).first() if client_id else None
    if not c or getattr(c, "deleted", False) or access.status_of(c) != access.ACTIVE:
        return []
    if c.email:
        return [(c.client_name, c.email)]
    # customers added by Tionix have no email of their own, only their contact persons
    for person in sorted(c.contacts, key=lambda x: x.contact_id):
        if (person.email_id or "").strip():
            return [(person.person_name or c.client_name, person.email_id)]
    return []


def _members(project, tasks):
    return [project.member_id, *(t.member_id for t in tasks)]


def _day(d):
    return d.strftime("%d %b %Y") if d else "not set"


# ───────────────────────── sending ─────────────────────────
def _settings():
    key, sender = (os.getenv(n, "").strip() for n in ("SENDGRID_API_KEY", "EMAIL_FROM"))
    return (key, sender) if key and sender else None


def enabled():
    return _settings() is not None


def _account_name(account):
    return account.client_name if isinstance(account, models.Client) else account.name


def _super_admins(db):
    admin_email = os.getenv("ADMIN_EMAIL", "").strip()
    if admin_email:
        return [(None, admin_email)]
    ids = db.query(models.User.id).filter(
        func.lower(models.User.user_type).in_([access.SUPERADMIN, "admin"])).all()
    return _staff(db, *(i for i, in ids))


def _staff(db, *user_ids):
    """[(name, email)] of these users, without inactive or deleted ones."""
    ids = {i for i in user_ids if i}
    if not ids:
        return []
    users = db.query(models.User).filter(models.User.id.in_(ids)).all()
    return [(u.name, u.email) for u in users
            if u.is_active is not False and not u.deleted and access.status_of(u) == access.ACTIVE]


def _queue(background, event, build):
    """Queue one email per person. Never raises: the change is already saved."""
    try:
        settings = _settings()
        if not settings:
            return
        people, subject, lines = build()
        seen = set()
        for name, email in people:
            email = (email or "").strip()
            if not email or email.lower() in seen:
                continue
            seen.add(email.lower())
            background.add_task(_send, settings[0], event, _message(settings[1], email, name, subject, lines))
    except Exception:
        log.exception("Email %s could not be prepared", event)


def _message(sender, email, name, subject, lines):
    app_url = os.getenv("APP_URL", "").strip() or "https://tionixone.com"
    lines = [f"Hello {name}," if name else "Hello,"] + lines
    body = "".join("<p>" + html.escape(x).replace("\n", "<br>") + "</p>" for x in lines)
    link = html.escape(app_url)
    return {
        "personalizations": [{"to": [{"email": email}]}],
        "from": {"email": sender, "name": SENDER_NAME},
        "subject": " ".join(subject.split())[:200],
        "content": [        # SendGrid wants plain text first
            {"type": "text/plain", "value": "\n\n".join(lines + [app_url])},
            {"type": "text/html", "value": f'{body}<p><a href="{link}">Open Tionix</a></p>'},
        ],
        "tracking_settings": {"click_tracking": {"enable": False}, "open_tracking": {"enable": False}},
    }


def _send(api_key, event, message):
    for attempt in range(1, ATTEMPTS + 1):
        try:
            request = urllib.request.Request(SENDGRID_URL, data=json.dumps(message).encode(), method="POST", headers={
                "Content-Type": "application/json",
                "Authorization": f"Bearer {api_key}",
            })
            with urllib.request.urlopen(request, timeout=TIMEOUT_S):
                return
        except urllib.error.HTTPError as e:
            problem = f"HTTP {e.code} {e.read(300).decode(errors='replace')}"
            retry = e.code == 429 or e.code >= 500
        except urllib.error.URLError as e:  # could not connect, so nothing was sent
            problem, retry = repr(e), True
        except Exception as e:              # e.g. no answer in time: it may have been sent, so no retry
            problem, retry = repr(e), False
        if not retry:
            break
        if attempt < ATTEMPTS:
            time.sleep(RETRY_WAIT_S * attempt)
    log.error("Email %s was not sent: %s", event, problem)
