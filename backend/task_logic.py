"""
Task progress, completion and timer rules, in one place.

Completion
  A subtask is "done" when it has an ended execution. After the member sends a
  task back for rework, the chosen subtasks only count as done again once they
  are ended after the rework started (rework_since).

  New tasks are completed only when the member accepts the engineer's
  "I have completed". Tasks assigned before this feature existed (stage is
  NULL) keep the old rule: completed when every subtask is done.

Timer
  The member sets a time limit when assigning, and can pause, resume, give
  more time or set a new end. Times are stored in UTC. While paused, the time
  left is kept in timer_remaining_s.
  The time limit counts only while a work session is open: from the
  member's "Start" in Manage Task until "End". Before the first session the
  timer waits ("waiting", also while the device is still being collected);
  "End" pauses it and the next "Start" resumes it. The time left is kept in
  timer_remaining_s while it is not running.
"""
from datetime import datetime, timedelta, timezone
import re
from urllib.parse import quote
from decimal import Decimal, ROUND_HALF_UP

from fastapi import HTTPException
from sqlalchemy import func

import models

SUBMITTED = "submitted"
ACCEPTED = "accepted"            # completed: Tionix member AND Super Admin approved
MEMBER_APPROVED = "member_approved"   # stage 1 done, waiting for the Super Admin
IN_REVIEW = ("submitted", "member_approved")
REWORK = "rework"


# ───────────────────────── subtasks ─────────────────────────
def assigned_subtask_ids(db, task_id):
    # Subtasks deleted after assigning no longer count
    rows = db.query(models.task_assignment_subtasks.c.subtask_id).join(
        models.SubTask, models.SubTask.id == models.task_assignment_subtasks.c.subtask_id
    ).filter(
        models.task_assignment_subtasks.c.assignment_id == task_id,
        models.SubTask.deleted == False,  # noqa: E712
    ).all()
    return [r[0] for r in rows]


def rework_ids(task):
    return {int(x) for x in (task.rework_subtask_ids or "").split(",") if x.strip().isdigit()}


def done_subtask_ids(db, task):
    """Subtasks of this task that count as done right now."""
    rows = db.query(
        models.ProjectSubtaskExecution.subtask_id,
        models.ProjectSubtaskExecution.subtask_end_time,
    ).join(
        models.ProjectExecution,
        models.ProjectSubtaskExecution.execution_id == models.ProjectExecution.execution_id,
    ).filter(
        models.ProjectExecution.task_assignment_id == task.id,
        models.ProjectSubtaskExecution.subtask_end_time.isnot(None),
    ).all()
    redo = rework_ids(task) if task.rework_since else set()
    done = set()
    for sid, ended in rows:
        if sid in redo and ended <= task.rework_since:
            continue          # finished before the rework: must be done again
        done.add(sid)
    return done


def subtask_begun(db, task_id):
    """True once the engineer has started any subtask of this task."""
    return db.query(models.ProjectSubtaskExecution.subtask_execution_id).join(
        models.ProjectExecution,
        models.ProjectSubtaskExecution.execution_id == models.ProjectExecution.execution_id,
    ).filter(models.ProjectExecution.task_assignment_id == task_id).first() is not None


def running_subtask(db, task_id):
    return db.query(models.ProjectSubtaskExecution).join(
        models.ProjectExecution,
        models.ProjectSubtaskExecution.execution_id == models.ProjectExecution.execution_id,
    ).filter(
        models.ProjectExecution.task_assignment_id == task_id,
        models.ProjectSubtaskExecution.subtask_end_time.is_(None),
    ).first()


def progress(db, task):
    ids = assigned_subtask_ids(db, task.id)
    done = done_subtask_ids(db, task) & set(ids)
    total = len(ids)
    all_done = total > 0 and len(done) >= total
    if task.stage is None and task.completion_status is None:
        is_completed = all_done                      # older tasks: old rule
    else:
        is_completed = task.completion_status == ACCEPTED
    return {
        "total_subtasks": total,
        "completed_subtasks": len(done),
        "all_subtasks_done": all_done,
        "is_completed": is_completed,
        "done_ids": done,
        "ids": ids,
    }


USD = ("USD", "$")                  # every rate is entered in US dollars
LEGACY_CURRENCY = ("INR", "₹")      # rates from before currencies were saved


def only_usd(code):
    """Refuses any currency but USD (empty is fine: it becomes USD)."""
    if code and code.strip().upper() != USD[0]:
        raise HTTPException(400, "Only US dollars (USD) are accepted")


def set_usd(db, engineer):
    """The engineer's rates are in USD from now on. His older tasks keep the
    currency they were agreed in, so their amounts stay right."""
    old = engineer_currency(db, engineer) or LEGACY_CURRENCY
    if engineer.id and old != USD:
        db.query(models.TaskAssignment).filter(
            models.TaskAssignment.engineer_id == engineer.id,
            models.TaskAssignment.rate_currency.is_(None),
        ).update({"rate_currency": old[0], "rate_currency_symbol": old[1]}, synchronize_session=False)
    engineer.rate_currency, engineer.rate_currency_symbol = USD


def ensure_usd_rates(db, engineer):
    """New work needs a USD rate. An old rate in rupees must not be read as dollars."""
    code = (engineer_currency(db, engineer) or LEGACY_CURRENCY)[0]
    if code != USD[0]:
        raise HTTPException(400, f"The rates of {engineer.name} are still in {code}. "
                                 "Please enter them in USD first (User List > Edit).")


def engineer_currency(db, user):
    """(code, symbol) an engineer is paid in: their saved currency, else their
    country's pricing, else their country's own currency. None if unknown."""
    if not user:
        return None
    if getattr(user, "rate_currency", None):
        return user.rate_currency, user.rate_currency_symbol or user.rate_currency
    country = (getattr(user, "country", None) or "").strip()
    if not country:
        return None
    from sqlalchemy import func
    price = db.query(models.CountryPricing).filter(
        func.lower(models.CountryPricing.country) == country.lower()).first()
    if price and price.currency:
        return price.currency, price.currency_symbol or price.currency
    from country_currency import COUNTRY_CURRENCY
    return COUNTRY_CURRENCY.get(country.lower())


def currency_of(task):
    """(code, symbol) of the task's rate: the engineer's currency."""
    code = getattr(task, "rate_currency", None)
    if code:
        return code, getattr(task, "rate_currency_symbol", None) or code
    # task saved before currencies were kept: use the engineer's currency
    from sqlalchemy.orm import object_session
    db = object_session(task)
    if db is not None and getattr(task, "engineer_id", None):
        cur = engineer_currency(db, db.get(models.User, task.engineer_id))
        if cur:
            return cur
    return LEGACY_CURRENCY


def currency_fields(task):
    code, sym = currency_of(task)
    return {"currency": code, "currency_symbol": sym}


def review_state(task, prog_completed=None):
    """The two approval stages of a task, for the pages.

    member / admin: none | pending | approved | rejected | locked
    label: none | submitted | tionix_approved | tionix_rejected | admin_rejected | completed
    """
    cs = task.completion_status
    skipped = task.member_review == "skipped"       # Super Admin decided directly
    if cs == ACCEPTED or (prog_completed and cs is None):
        return {"member": "skipped" if skipped else "approved", "admin": "approved", "label": "completed"}
    if cs == SUBMITTED:
        return {"member": "pending", "admin": "locked", "label": "submitted"}
    if cs == MEMBER_APPROVED:
        return {"member": "approved", "admin": "pending", "label": "tionix_approved"}
    if cs == REWORK:
        if task.admin_review == "rejected":
            return {"member": "skipped" if skipped else "approved", "admin": "rejected", "label": "admin_rejected"}
        return {"member": "rejected", "admin": "locked", "label": "tionix_rejected"}
    return {"member": "none", "admin": "none", "label": "none"}


def work_status(db, task, prog=None):
    """not_started | in_progress | submitted | rework | completed"""
    prog = prog or progress(db, task)
    if prog["is_completed"]:
        return "completed"
    if task.completion_status in IN_REVIEW:
        return "submitted"          # waiting for review (Tionix member or Super Admin)
    if task.completion_status == REWORK:
        return "rework"
    started = db.query(models.ProjectExecution).filter(
        models.ProjectExecution.task_assignment_id == task.id
    ).first()
    return "in_progress" if (started or prog["completed_subtasks"]) else "not_started"


def is_open(db, task):
    """True while the engineer is still on this task: from assignment until
    he presses "I have completed" (or all his subtasks are done and none is
    running). If the member sends it back for rework, it is open again."""
    if task.completion_status in IN_REVIEW + (ACCEPTED,):
        return False
    prog = progress(db, task)
    if prog["is_completed"]:
        return False
    if prog["all_subtasks_done"] and running_subtask(db, task.id) is None:
        return False
    return True


def busy_engineers(db, exclude_task_id=None):
    """{engineer_id: project_id} for engineers who still have an open task."""
    busy = {}
    q = db.query(models.TaskAssignment).filter(
        (models.TaskAssignment.completion_status.is_(None))
        | (models.TaskAssignment.completion_status != ACCEPTED)
    )
    for t in q.order_by(models.TaskAssignment.id):
        if t.engineer_id is None or t.id == exclude_task_id or t.engineer_id in busy:
            continue
        if is_open(db, t):
            busy[t.engineer_id] = t.project_id
    return busy


# ───────────────────────── project status ─────────────────────────
def project_status(db, tasks):
    """Status of a whole project from its engineers' tasks.

    not_assigned   - no engineer yet
    in_progress    - someone is still working (or doing rework)
    waiting_review - every engineer pressed "I have completed"; the member
                     (or the admin) still has to accept
    completed      - all the work is accepted
    Customers never see waiting_review: for them it is still in progress.
    """
    if not tasks:
        return {"status": "not_assigned", "is_completed": False, "waiting_review": 0, "tasks": 0}
    done = waiting = 0
    for t in tasks:
        prog = progress(db, t)
        if prog["is_completed"]:
            done += 1
        elif t.completion_status in IN_REVIEW:
            waiting += 1
    if done == len(tasks):
        status = "completed"
    elif done + waiting == len(tasks):
        status = "waiting_review"
    else:
        status = "in_progress"
    return {"status": status, "is_completed": status == "completed",
            "waiting_review": waiting, "tasks": len(tasks)}


def working_tasks(db, project):
    """Tasks of the project that are not finished and not waiting for review."""
    return [t for t in db.query(models.TaskAssignment).filter(
                models.TaskAssignment.project_id == project.project_id)
            if t.completion_status not in IN_REVIEW and not progress(db, t)["is_completed"]]


def tasks_by_project(db, project_ids):
    out = {pid: [] for pid in project_ids}
    if project_ids:
        for t in db.query(models.TaskAssignment).filter(models.TaskAssignment.project_id.in_(list(project_ids))):
            out.setdefault(t.project_id, []).append(t)
    return out


# ───────────────────────── billing ─────────────────────────
HOURS_PER_DAY = 8


def billed_days(hours):
    """Days charged for the hours worked: an 8-hour day, exact (6 h = 0.75 day)."""
    return round((hours or 0) / HOURS_PER_DAY, 4)


def amount(hours, rate_per_day):
    """Money for the hours worked, from the exact hours (not the rounded days),
    rounded to paise the usual way (0.005 goes up)."""
    value = Decimal(str(hours or 0)) / HOURS_PER_DAY * Decimal(str(rate_per_day or 0))
    return float(value.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP))


# ───────────────────────── timer ─────────────────────────
def _iso(dt):
    return dt.isoformat() + "Z" if dt else None


def timer_info(task):
    """What every screen needs to show the countdown. None when no timer is set."""
    status = task.timer_status
    if not status:
        return None
    now = datetime.utcnow()
    if status in ("paused", "done", "waiting"):
        remaining = task.timer_remaining_s or 0
    else:
        remaining = int((task.timeline_end - now).total_seconds()) if task.timeline_end else 0
    return {
        "status": status,
        "start": _iso(task.timeline_start),
        "end": _iso(task.timeline_end) if status == "running" else None,
        "remaining_seconds": remaining,
        "overdue": remaining < 0,
    }


def duration(amount, unit):
    if amount is None or amount <= 0:
        raise ValueError("Time must be more than 0")
    if unit == "minutes":
        return timedelta(minutes=amount)
    if unit == "hours":
        return timedelta(hours=amount)
    if unit == "days":
        return timedelta(days=amount)
    raise ValueError("Unit must be minutes, hours or days")


def device_pending(task):
    """True while the engineer must still collect the device (proof not approved)."""
    return (task.stage or "approved") != "approved"


def session_open(db, task_id):
    """True while the member's work session (Start ... End) is open."""
    return db.query(models.ProjectExecution.execution_id).filter(
        models.ProjectExecution.task_assignment_id == task_id,
        models.ProjectExecution.end_time.is_(None),
    ).first() is not None


def timer_can_run(db, task):
    """The time limit counts only during a session, once the device is collected."""
    return not device_pending(task) and session_open(db, task.id)


def start_timer(task, delta, running=False):
    """Set the time limit to delta. It counts down only when running is True
    (a session is open); otherwise the time is kept until the next Start."""
    if not running:
        # never ran yet -> "waiting"; ran before (session ended) -> "paused"
        task.timer_status = "paused" if task.timeline_start else "waiting"
        task.timeline_end = None
        task.timer_remaining_s = int(delta.total_seconds())
        return
    now = datetime.utcnow()
    task.timeline_start = task.timeline_start or now
    task.timeline_end = now + delta
    task.timer_status = "running"
    task.timer_remaining_s = None


def session_started(task):
    """The member pressed Start: a waiting or paused timer counts again."""
    if task.timer_status in ("waiting", "paused"):
        start_timer(task, timedelta(seconds=max(task.timer_remaining_s or 0, 0)), running=True)
        return True
    return False


def session_ended(task):
    """The member pressed End: a running timer pauses, keeping the time left."""
    if task.timer_status == "running":
        freeze_timer(task, "paused")
        return True
    return False


def freeze_timer(task, status):
    """Pause (status='paused') or finish (status='done'), keeping the time left."""
    if task.timer_status == "running" and task.timeline_end:
        task.timer_remaining_s = int((task.timeline_end - datetime.utcnow()).total_seconds())
    task.timer_status = status


def describe_delta(delta):
    """How much time, for the history: "2 day(s)", "1 h 30 min", "45 min"."""
    minutes = round(delta.total_seconds() / 60)
    if minutes >= 24 * 60 and minutes % (24 * 60) == 0:
        return f"{minutes // (24 * 60)} day(s)"
    h, m = divmod(minutes, 60)
    if h and m:
        return f"{h} h {m} min"
    return f"{h} h" if h else f"{m} min"


# ───────────────────────── history ─────────────────────────
def log(db, task, action, user=None, detail=None):
    db.add(models.TaskEvent(
        assignment_id=task.id, action=action, detail=detail,
        by_user_id=getattr(user, "id", None) if not hasattr(user, "client_id") else None,
    ))


def customer_deadline(db, project_id):
    project = db.query(models.Project).filter(models.Project.project_id == project_id).first()
    return project.deadline.isoformat() if project and project.deadline else None


# ───────────────────────── deadline hold ─────────────────────────
# A project with "hold when the deadline passes" ticked stops once its deadline
# day is over (in APP_TIMEZONE, default India time) and it is not completed.
# Engineers and members cannot add work until the customer or the Super Admin
# sets a later deadline. Reviews, device returns and reports stay open.
# The state is worked out live, so a new deadline releases it at once.
def local_now():
    import os
    try:
        from zoneinfo import ZoneInfo
        tz = ZoneInfo(os.getenv("APP_TIMEZONE", "").strip() or "Asia/Kolkata")
    except Exception:                       # no time-zone data: India time
        tz = timezone(timedelta(hours=5, minutes=30))
    return datetime.now(tz)


def local_today():
    return local_now().date()


def project_by_title(db, project_id):
    return db.query(models.Project).filter(models.Project.project_id == project_id).first()


def hold_state(db, project, tasks=None):
    """None, or {"deadline": "2026-12-28"} when the project is on hold."""
    if not project or not getattr(project, "hold_on_deadline", False) or not project.deadline:
        return None
    if project.deadline >= local_today():
        return None
    if tasks is None:
        tasks = db.query(models.TaskAssignment).filter(
            models.TaskAssignment.project_id == project.project_id).all()
    if tasks and project_status(db, tasks)["is_completed"]:
        return None
    return {"deadline": project.deadline.isoformat()}


def hold_for(db, project_id):
    return hold_state(db, project_by_title(db, project_id))


HOLD_MESSAGE = ("This project is on hold: the customer's deadline passed on {date}. "
                "Work can continue once the customer or the Super Admin sets a new deadline.")


def ensure_not_on_hold(db, project_id):
    """Stop an action that adds work to a project on hold."""
    hold = hold_for(db, project_id)
    if hold:
        d = datetime.strptime(hold["deadline"], "%Y-%m-%d").strftime("%d %b %Y")
        raise HTTPException(status_code=409, detail=HOLD_MESSAGE.format(date=d))


def customer_deadline_was(db, project_id):
    """The first deadline, when the customer has extended it (else None)."""
    project = db.query(models.Project).filter(models.Project.project_id == project_id).first()
    if project and project.deadline_original and project.deadline_original != project.deadline:
        return project.deadline_original.isoformat()
    return None


# ───────────────────────── dashboards ─────────────────────────
# Subtask start/end times are saved in the server's local time (datetime.now()),
# other times in UTC. The charts use the server's local time for both.
def _local(dt_utc):
    if not dt_utc:
        return None
    return dt_utc.replace(tzinfo=timezone.utc).astimezone().replace(tzinfo=None)


def assigned_at(db, task):
    """When the task was assigned (UTC); old rows fall back to the first work."""
    if task.created_at:
        return task.created_at
    if task.timeline_start:
        return task.timeline_start
    first = db.query(models.ProjectExecution).filter(
        models.ProjectExecution.task_assignment_id == task.id
    ).order_by(models.ProjectExecution.start_time).first()
    return first.start_time if first else None


def finished_at_local(db, task, prog=None):
    """When the task counted as completed, in local time (None if not completed)."""
    prog = prog or progress(db, task)
    if not prog["is_completed"]:
        return None
    ev = db.query(models.TaskEvent).filter(
        models.TaskEvent.assignment_id == task.id, models.TaskEvent.action == "accepted"
    ).order_by(models.TaskEvent.id.desc()).first()
    if ev:
        return _local(ev.created_at)
    if task.completed_at:
        return _local(task.completed_at)
    last = db.query(func.max(models.ProjectSubtaskExecution.subtask_end_time)).join(
        models.ProjectExecution,
        models.ProjectExecution.execution_id == models.ProjectSubtaskExecution.execution_id,
    ).filter(models.ProjectExecution.task_assignment_id == task.id).scalar()
    return last


def dashboard_week(db, tasks, week=0):
    """Mon–Sun of this week (week=0) or an earlier one (week=-1, -2 …):
    time worked per day (and per engineer), tasks assigned and completed."""
    now = datetime.now()
    monday = (now - timedelta(days=now.weekday())).date() + timedelta(weeks=week)
    days = [monday + timedelta(days=i) for i in range(7)]
    rows = {d: {"date": d.isoformat(), "label": d.strftime("%a"), "hours": 0.0,
                "engineers": {}, "subtasks": 0,
                "assigned": 0, "completed": 0,
                "assigned_projects": [], "completed_projects": []} for d in days}

    task_ids = [t.id for t in tasks]
    by_id = {t.id: t for t in tasks}
    if task_ids:
        q = db.query(models.ProjectSubtaskExecution, models.ProjectExecution.task_assignment_id).join(
            models.ProjectExecution,
            models.ProjectExecution.execution_id == models.ProjectSubtaskExecution.execution_id,
        ).filter(models.ProjectExecution.task_assignment_id.in_(task_ids))
        for se, tid in q:
            if not se.subtask_start_time:
                continue
            day = se.subtask_start_time.date()
            if day not in rows:
                continue
            end = se.subtask_end_time or now            # still running: count up to now
            h = max((end - se.subtask_start_time).total_seconds(), 0) / 3600
            r = rows[day]
            r["hours"] += h
            r["subtasks"] += 1
            name = by_id[tid].engineer_name or "Engineer"
            r["engineers"][name] = r["engineers"].get(name, 0) + h

    for t in tasks:
        a = _local(assigned_at(db, t))
        if a and a.date() in rows:
            rows[a.date()]["assigned"] += 1
            rows[a.date()]["assigned_projects"].append(t.project_id)
        f = finished_at_local(db, t)
        if f and f.date() in rows:
            rows[f.date()]["completed"] += 1
            rows[f.date()]["completed_projects"].append(t.project_id)

    out = []
    for d in days:
        r = rows[d]
        r["hours"] = round(r["hours"], 4)
        r["engineers"] = sorted(
            ({"name": n, "hours": round(h, 4)} for n, h in r["engineers"].items()),
            key=lambda x: -x["hours"])
        out.append(r)
    return {
        "week_start": monday.isoformat(),
        "week_end": days[-1].isoformat(),
        "days": out,
        "total_hours": round(sum(r["hours"] for r in out), 4),
        "total_assigned": sum(r["assigned"] for r in out),
        "total_completed": sum(r["completed"] for r in out),
    }


# ───────────────────────── documents ─────────────────────────
def _doc_name(stored):
    """'d4c1…-uuid_report.pdf' -> 'report.pdf' (files are saved with a unique prefix)."""
    base = re.split(r"[\\/]", stored or "")[-1]
    m = re.match(r"^[0-9a-fA-F-]{36}_(.+)$", base)
    return m.group(1) if m else base


def documents(stored_list):
    """Comma-separated stored file paths -> [{name, url, path}] for the page.
    Files live in the Documents folder, which is served at /Documents/."""
    out = []
    for p in [x.strip() for x in (stored_list or "").split(",") if x.strip()]:
        base = re.split(r"[\\/]", p)[-1]
        out.append({"name": _doc_name(p), "url": f"/Documents/{quote(base)}", "path": p})
    return out
