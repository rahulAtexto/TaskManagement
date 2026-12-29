"""Deadline hold: puts projects on hold when their deadline passes and notices
when they are released (see task_logic.hold_state for the rule itself).

The hold is worked out live on every action, so it starts and ends exactly on
time. This module only does the follow-up: pause running time limits, write
the history and send the emails. It runs every few minutes in the background,
and right away when a new deadline is set. Several server processes can run
it at once: each project is claimed with one UPDATE, so emails go out once.
"""
import logging
import os
import threading
import time
from datetime import datetime

import models
import notifications
import reminders
import task_logic as tl
from database import SessionLocal

log = logging.getLogger("uvicorn.error")
CHECK_EVERY_S = int(os.getenv("DEADLINE_CHECK_SECONDS", "300") or 300)


def _tasks(db, project):
    return db.query(models.TaskAssignment).filter(
        models.TaskAssignment.project_id == project.project_id).all()


def put_on_hold(db, project, background):
    """The deadline has passed: pause time limits, log it, email once."""
    claimed = db.query(models.Project).filter(
        models.Project.id == project.id, models.Project.on_hold_since.is_(None),
    ).update({models.Project.on_hold_since: datetime.utcnow()}, synchronize_session=False)
    db.commit()
    if not claimed:
        return False
    for t in _tasks(db, project):
        if tl.progress(db, t)["is_completed"]:
            continue
        if t.timer_status == "running":
            tl.freeze_timer(t, "paused")
        tl.log(db, t, "deadline_hold", None, project.deadline.isoformat())
    db.commit()
    db.refresh(project)
    notifications.project_on_hold(background, db, project)
    return True


def release(db, project, background, by_customer, user=None):
    """No longer on hold (new deadline, setting switched off or completed)."""
    if project.on_hold_since is None or tl.hold_state(db, project):
        return False
    claimed = db.query(models.Project).filter(
        models.Project.id == project.id, models.Project.on_hold_since.isnot(None),
    ).update({models.Project.on_hold_since: None}, synchronize_session=False)
    db.commit()
    if not claimed:
        return False
    tasks = _tasks(db, project)
    if tasks and tl.project_status(db, tasks)["is_completed"]:
        return True                                 # finished: nothing to tell
    for t in tasks:
        if not tl.progress(db, t)["is_completed"]:
            tl.log(db, t, "deadline_released", user,
                   project.deadline.isoformat() if project.deadline else None)
    db.commit()
    db.refresh(project)
    if project.deadline:
        notifications.project_released(background, db, project, by_customer)
    return True


def check(db):
    today = tl.local_today()
    due = db.query(models.Project).filter(
        models.Project.hold_on_deadline == True,             # noqa: E712
        models.Project.deadline < today,
        models.Project.on_hold_since.is_(None)).all()
    for p in due:
        if tl.hold_state(db, p):
            put_on_hold(db, p, notifications.RunNow())
    for p in db.query(models.Project).filter(models.Project.on_hold_since.isnot(None)).all():
        release(db, p, notifications.RunNow(), by_customer=False)


def _loop():
    time.sleep(20)                                  # let the server finish starting
    while True:
        db = SessionLocal()
        try:
            for job in (check, reminders.check):
                try:
                    job(db)
                except Exception:
                    log.exception("Deadline check failed")
                    db.rollback()
        finally:
            db.close()
        time.sleep(CHECK_EVERY_S)


def start():
    threading.Thread(target=_loop, name="deadline-hold", daemon=True).start()
