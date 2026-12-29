"""Deadline and time-limit reminder emails.

Called by the background check in deadline_hold.py every few minutes. Each
reminder is claimed with one row in email_reminders before it is sent, so it
goes out once, also with several server processes or after a restart. A new
deadline or a new time limit gives a new key, so its reminders go out again.
"""
from datetime import datetime, timedelta

from sqlalchemy import func
from sqlalchemy.dialects.postgresql import insert

import models
import notifications
import task_logic as tl

SEND_FROM_HOUR = 9                      # project reminders go out from 9 in the morning (APP_TIMEZONE)
LOW_TIME = timedelta(hours=2)           # warn the engineer when this much working time is left
# Older than this is not reported any more, so the first start on an existing
# database (or a long stop) does not send a pile of old reminders.
PASSED_DAYS = 3
RAN_OUT_WITHIN = timedelta(days=1)
LIMIT_EVENTS = ("timer_start", "timer_extend", "timer_set")


def project_event(deadline, now):
    """"soon" | "passed" | None for a project deadline at this local time."""
    if not deadline or now.hour < SEND_FROM_HOUR:
        return None
    days = (deadline - now.date()).days
    if days == 1:
        return "soon"
    return "passed" if -PASSED_DAYS <= days < 0 else None


def timer_event(left):
    """"low" | "out" | None for the working time left."""
    if left > LOW_TIME or left < -RAN_OUT_WITHIN:
        return None
    return "low" if left > timedelta(0) else "out"


def claim(db, key):
    """True for the first caller only."""
    done = db.execute(insert(models.EmailReminder).values(key=key, created_at=datetime.utcnow())
                      .on_conflict_do_nothing(index_elements=["key"])).rowcount
    db.commit()
    return bool(done)


def _limit_key(db, event, task):
    """Changes when the time limit is changed or the task moves, not when it is paused and resumed."""
    last = db.query(func.max(models.TaskEvent.id)).filter(
        models.TaskEvent.assignment_id == task.id, models.TaskEvent.action.in_(LIMIT_EVENTS)).scalar()
    return f"timer-{event}:{task.id}:{task.engineer_id}:{last or 0}"


def limit_changed(db, task):
    """The member set a limit that is short from the start: no "little time left" email for it."""
    info = tl.timer_info(task)
    if info and info["remaining_seconds"] <= LOW_TIME.total_seconds():
        claim(db, _limit_key(db, "low", task))


def check(db):
    if not notifications.enabled():
        return
    background = notifications.RunNow()
    now = tl.local_now()
    today = now.date()
    for p in db.query(models.Project).filter(
            models.Project.deadline >= today - timedelta(days=PASSED_DAYS),
            models.Project.deadline <= today + timedelta(days=1)).all():
        event = project_event(p.deadline, now)
        if not event:
            continue
        open_tasks = tl.working_tasks(db, p)
        if not open_tasks and db.query(models.TaskAssignment.id).filter(
                models.TaskAssignment.project_id == p.project_id).first():
            continue                    # finished, or waiting for review
        if claim(db, f"deadline-{event}:{p.id}:{p.deadline.isoformat()}"):
            send = notifications.deadline_tomorrow if event == "soon" else notifications.deadline_passed
            send(background, db, p, open_tasks)

    for t in db.query(models.TaskAssignment).filter(
            models.TaskAssignment.timer_status == "running",
            models.TaskAssignment.timeline_end.isnot(None)).all():
        left = t.timeline_end - datetime.utcnow()
        event = timer_event(left)
        if event and t.completion_status not in tl.IN_REVIEW and not tl.progress(db, t)["is_completed"] \
                and claim(db, _limit_key(db, event, t)):
            if event == "low":
                notifications.time_low(background, db, t, tl.describe_delta(left))
            else:
                notifications.time_out(background, db, t)
