"""Prepares, logs and sends emails in the background, with retries."""
import html
import re
import time
import traceback
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime

import models
from database import SessionLocal

from . import config, events, templates
from .providers import get_provider

_pool = ThreadPoolExecutor(max_workers=2, thread_name_prefix="mailer")
RETRY_WAIT = (5, 30, 120)          # seconds between attempts (4 tries in all)
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
SENT = ("sent", "console")


class _Blank(dict):
    def __missing__(self, key):
        return ""


# ───────────────────────── public API ─────────────────────────
def notify(event, *, project_pk=None, project_id=None, task_id=None, client_id=None,
           to=None, extra=None, once_key=None):
    """Queue the email(s) for an event. Call after db.commit(). Never raises."""
    try:
        _pool.submit(_safe_process, event, dict(project_pk=project_pk, project_id=project_id,
                                                task_id=task_id, client_id=client_id),
                     to, extra or {}, once_key)
    except Exception:
        traceback.print_exc()


def send_test(to):
    """Send a test email now (not in the background). Returns the log row id."""
    db = SessionLocal()
    try:
        html_body, text = templates.render(
            "Test email from Tionix One",
            ["If you can read this, email sending is working.",
             f"Provider: <b>{html.escape(config.provider())}</b>, sender: {html.escape(config.mail_from())}"],
            ("Open Tionix One", "/"))
        log = _log(db, "test_email", to, "Tionix One test email", html_body, text, None, None, None)
        _deliver(db, log, retries=False)
        return log.id
    finally:
        db.close()


def resend(log_id):
    db = SessionLocal()
    try:
        log = db.get(models.EmailLog, log_id)
        if log:
            log.status, log.error = "queued", None
            db.commit()
            _pool.submit(_safe_deliver_id, log.id)
    finally:
        db.close()


def event_enabled(db, event):
    row = db.get(models.EmailSetting, event)
    return True if row is None else bool(row.enabled)


# ───────────────────────── internals ─────────────────────────
def _safe_process(*args):
    try:
        _process(*args)
    except Exception:
        traceback.print_exc()


def _safe_deliver_id(log_id):
    db = SessionLocal()
    try:
        log = db.get(models.EmailLog, log_id)
        if log:
            _deliver(db, log)
    except Exception:
        traceback.print_exc()
    finally:
        db.close()


def _process(event, ids, to, extra, once_key):
    spec = events.get(event)
    if not spec:
        print(f" [mail] unknown event {event!r}")
        return
    db = SessionLocal()
    try:
        if not event_enabled(db, event):
            return
        ctx, refs = build_context(db, ids, extra)
        recipients = [to] if to else _recipients(db, spec.get("to", []), refs)
        if spec.get("once") and not once_key:
            once_key = f"{event}:{refs.get('project_pk') or ''}:{refs.get('task_id') or ''}"
        safe = _Blank({k: html.escape(str(v)) for k, v in ctx.items()})
        plain = _Blank({k: str(v) for k, v in ctx.items()})
        subject = spec["subject"].format_map(plain)
        title = spec.get("title", subject).format_map(plain)
        lines = [line.format_map(safe) for line in spec.get("lines", [])]
        html_body, text = templates.render(title, lines, spec.get("button"))
        for addr in dict.fromkeys(a.strip() for a in recipients if a):
            if not EMAIL_RE.match(addr):
                continue
            if once_key and db.query(models.EmailLog.id).filter(
                    models.EmailLog.once_key == once_key, models.EmailLog.to_email == addr,
                    models.EmailLog.status.in_(SENT + ("queued", "sending"))).first():
                continue
            log = _log(db, event, addr, subject, html_body, text, refs.get("project_pk"),
                       refs.get("task_id"), once_key)
            _deliver(db, log)
    finally:
        db.close()


def build_context(db, ids, extra):
    """Values the email text can use, and the records they came from."""
    project = task = client = None
    if ids.get("task_id"):
        task = db.get(models.TaskAssignment, ids["task_id"])
    if ids.get("project_pk"):
        project = db.get(models.Project, ids["project_pk"])
    title = ids.get("project_id") or (task.project_id if task else None)
    if project is None and title:
        project = db.query(models.Project).filter(models.Project.project_id == title).order_by(
            models.Project.id.desc()).first()
    cid = ids.get("client_id") or (project.client_id if project else None)
    if cid:
        client = db.get(models.Client, cid)
    member_id = (project.member_id if project and getattr(project, "member_id", None) else None) or \
        (task.member_id if task and getattr(task, "member_id", None) else None)
    member = db.get(models.User, member_id) if member_id else None
    engineer = db.get(models.User, task.engineer_id) if task and task.engineer_id else None

    def d(v):
        return v.strftime("%d %b %Y") if v else "not set"

    ctx = {
        "project": project.project_id if project else (title or ""),
        "service": (project.service if project else "") or "",
        "client_name": (client.client_name if client else "") or "Customer",
        "engineer": (task.engineer_name if task else "") or (engineer.name if engineer else ""),
        "member": member.name if member else "Tionix",
        "deadline": d(project.deadline) if project else "not set",
        "app_url": config.app_url(),
    }
    ctx.update({k: v for k, v in (extra or {}).items() if v is not None})
    refs = {"project_pk": project.id if project else None, "task_id": task.id if task else None,
            "client": client, "engineer": engineer, "member": member}
    return ctx, refs


def _recipients(db, audiences, refs):
    out = []
    for who in audiences:
        if who == "client":
            c = refs.get("client")
            if c and not getattr(c, "deleted", False) and c.email:
                out.append(c.email)
        elif who in ("engineer", "member"):
            u = refs.get(who)
            if u and not getattr(u, "deleted", False) and u.email:
                out.append(u.email)
        elif who == "superadmin":
            for u in db.query(models.User).filter(models.User.user_type.in_(("superadmin", "admin")),
                                                  models.User.deleted == False).all():  # noqa: E712
                if u.email:
                    out.append(u.email)
    return out


def _log(db, event, to, subject, html_body, text, project_pk, task_id, once_key):
    log = models.EmailLog(event=event, to_email=to, subject=subject[:250], html=html_body, text=text,
                          project_pk=project_pk, task_id=task_id, once_key=once_key,
                          status="queued", attempts=0, created_at=datetime.utcnow())
    db.add(log)
    db.commit()
    db.refresh(log)
    return log


def _deliver(db, log, retries=True):
    real_to = config.redirect_to() or log.to_email
    subject = log.subject if real_to == log.to_email else f"[for {log.to_email}] {log.subject}"
    waits = RETRY_WAIT if retries else ()
    for attempt in range(len(waits) + 1):
        provider = None
        try:
            provider = get_provider()
            log.status, log.attempts, log.provider = "sending", (log.attempts or 0) + 1, provider.name
            db.commit()
            log.message_id = str(provider.send(real_to, subject, log.html, log.text))[:200]
            log.status = "console" if provider.name == "console" else "sent"
            log.sent_to = real_to
            log.sent_at, log.error = datetime.utcnow(), None
            db.commit()
            return True
        except Exception as e:  # keep the reason, try again a little later
            log.status, log.error = "failed", f"{type(e).__name__}: {e}"[:1000]
            db.commit()
            print(f" [mail] {log.event} to {log.to_email} failed (try {attempt + 1}): {log.error}")
            if attempt < len(waits):
                time.sleep(waits[attempt])
    return False
