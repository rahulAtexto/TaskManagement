"""
Automatic emails, sent through the Texto email app (POST /api/v1/emails).

An endpoint saves its change first, then calls one of the functions below. They
only queue the email: it goes out after the response, so a slow or broken email
app never delays or fails the user's action.

Settings in backend/.env (nothing is sent until the first three are set):
  EMAIL_API_URL   address of the email app, e.g. https://email-api.example.com
  EMAIL_API_KEY   LIVE API key with the email:send scope
  EMAIL_FROM      verified sender, e.g. notify@tionixone.com
  APP_URL         link used in the emails (default https://tionixone.com)
"""
import html
import json
import logging
import os
import time
import urllib.error
import urllib.request
import uuid

import access
import models

log = logging.getLogger("uvicorn.error")

ATTEMPTS = 3
RETRY_WAIT_S = 2
TIMEOUT_S = 10


# ───────────────────────── the five emails ─────────────────────────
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
        [(getattr(account, "name", None) or getattr(account, "client_name", None), account.email)],
        "Your Tionix account is approved",
        ["Your account has been approved. You can now sign in."],
    ))


# ───────────────────────── sending ─────────────────────────
def _settings():
    url, key, sender = (os.getenv(n, "").strip() for n in ("EMAIL_API_URL", "EMAIL_API_KEY", "EMAIL_FROM"))
    return (url.rstrip("/") + "/api/v1/emails", key, sender) if url and key and sender else None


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
            # The same key on every retry, so the email app never sends it twice
            key = f"taskmanagement-{event}-{uuid.uuid4()}"
            background.add_task(_send, settings, event, key, _message(settings[2], email, name, subject, lines))
    except Exception:
        log.exception("Email %s could not be prepared", event)


def _message(sender, email, name, subject, lines):
    app_url = os.getenv("APP_URL", "").strip() or "https://tionixone.com"
    lines = [f"Hello {name}," if name else "Hello,"] + lines
    body = "".join("<p>" + html.escape(x).replace("\n", "<br>") + "</p>" for x in lines)
    link = html.escape(app_url)
    return {
        "from": sender,
        "to": [email],
        "subject": " ".join(subject.split())[:200],
        "text": "\n\n".join(lines + [app_url]),
        "html": f'{body}<p><a href="{link}">Open Tionix</a></p>',
    }


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    """A redirected POST would become a GET and look successful without sending."""

    def redirect_request(self, *args, **kwargs):
        return None


_opener = urllib.request.build_opener(_NoRedirect)


def _send(settings, event, key, message):
    url, api_key, _ = settings
    for attempt in range(1, ATTEMPTS + 1):
        try:
            request = urllib.request.Request(url, data=json.dumps(message).encode(), method="POST", headers={
                "Content-Type": "application/json",
                "X-Api-Key": api_key,
                "Idempotency-Key": key,
                "User-Agent": "TaskManagement/1.0",
            })
            with _opener.open(request, timeout=TIMEOUT_S):
                return
        except urllib.error.HTTPError as e:
            problem = f"HTTP {e.code} {e.read(300).decode(errors='replace')}"
            retry = e.code == 429 or e.code >= 500
        except OSError as e:                # not reachable, timeout ...
            problem, retry = repr(e), True
        except Exception as e:              # e.g. a wrong EMAIL_API_URL
            problem, retry = repr(e), False
        if not retry:
            break
        if attempt < ATTEMPTS:
            time.sleep(RETRY_WAIT_S * attempt)
    log.error("Email %s was not sent: %s", event, problem)
