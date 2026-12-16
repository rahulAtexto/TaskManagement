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
"""
from datetime import datetime, timedelta

import models

SUBMITTED = "submitted"
ACCEPTED = "accepted"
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


def work_status(db, task, prog=None):
    """not_started | in_progress | submitted | rework | completed"""
    prog = prog or progress(db, task)
    if prog["is_completed"]:
        return "completed"
    if task.completion_status == SUBMITTED:
        return "submitted"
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
    if task.completion_status in (SUBMITTED, ACCEPTED):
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


# ───────────────────────── billing ─────────────────────────
HOURS_PER_DAY = 8


def billed_days(hours):
    """Days charged for the hours worked: an 8-hour day, exact (6 h = 0.75 day)."""
    return round((hours or 0) / HOURS_PER_DAY, 4)


def amount(hours, rate_per_day):
    return round(billed_days(hours) * (rate_per_day or 0), 2)


# ───────────────────────── timer ─────────────────────────
def _iso(dt):
    return dt.isoformat() + "Z" if dt else None


def timer_info(task):
    """What every screen needs to show the countdown. None when no timer is set."""
    status = task.timer_status
    if not status:
        return None
    now = datetime.utcnow()
    if status in ("paused", "done"):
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
    if unit == "hours":
        return timedelta(hours=amount)
    if unit == "days":
        return timedelta(days=amount)
    raise ValueError("Unit must be hours or days")


def start_timer(task, delta):
    now = datetime.utcnow()
    task.timeline_start = now
    task.timeline_end = now + delta
    task.timer_status = "running"
    task.timer_remaining_s = None


def freeze_timer(task, status):
    """Pause (status='paused') or finish (status='done'), keeping the time left."""
    if task.timer_status == "running" and task.timeline_end:
        task.timer_remaining_s = int((task.timeline_end - datetime.utcnow()).total_seconds())
    task.timer_status = status


def describe_delta(delta):
    hours = delta.total_seconds() / 3600
    if hours >= 24 and hours % 24 == 0:
        return f"{int(hours // 24)} day(s)"
    return f"{hours:g} hour(s)"


# ───────────────────────── history ─────────────────────────
def log(db, task, action, user=None, detail=None):
    db.add(models.TaskEvent(
        assignment_id=task.id, action=action, detail=detail,
        by_user_id=getattr(user, "id", None) if not hasattr(user, "client_id") else None,
    ))


def customer_deadline(db, project_id):
    project = db.query(models.Project).filter(models.Project.project_id == project_id).first()
    return project.deadline.isoformat() if project and project.deadline else None
