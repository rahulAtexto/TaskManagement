"""
Who is who, and who may see what.

Roles
  superadmin  top level, sees everything (older rows: user_type "admin")
  member      a Tionix member (older rows: user_type "user")
  engineer    field engineer ("staff")
  client      customer (row in the Client table)

Every endpoint that returns projects or tasks goes through these helpers, so
the rules live in one place.
"""
from fastapi import HTTPException
from sqlalchemy.orm import Session

import models

SUPERADMIN = "superadmin"
MEMBER = "member"
ENGINEER = "engineer"
CLIENT = "client"

ACTIVE = "active"
PENDING = "pending"
REJECTED = "rejected"


def role_of(user) -> str:
    if isinstance(user, models.Client):
        return CLIENT
    t = (getattr(user, "user_type", "") or "").lower()
    if t in ("superadmin", "admin"):
        return SUPERADMIN
    if t == "engineer":
        return ENGINEER
    return MEMBER


def status_of(account) -> str:
    return (getattr(account, "status", None) or ACTIVE).lower()


def require_role(user, *roles):
    if role_of(user) not in roles:
        raise HTTPException(status_code=403, detail="You don't have access to this.")


# ───────────────────────── projects ─────────────────────────
def projects_query(db: Session, user):
    """Projects this person may see."""
    q = db.query(models.Project)
    role = role_of(user)
    if role == SUPERADMIN:
        return q
    if role == MEMBER:
        return q.filter(models.Project.member_id == user.id)
    if role == CLIENT:
        return q.filter(models.Project.client_id == user.client_id)
    # engineer: only projects that have an assignment given to them
    mine = db.query(models.TaskAssignment.project_id).filter(
        models.TaskAssignment.engineer_id == user.id
    )
    return q.filter(models.Project.project_id.in_(mine))


def can_see_project(db: Session, user, project) -> bool:
    if project is None:
        return False
    return projects_query(db, user).filter(models.Project.id == project.id).first() is not None


# ───────────────────────── task assignments ─────────────────────────
def assignments_query(db: Session, user):
    """Task assignments this person may see. Customers never see assignments."""
    q = db.query(models.TaskAssignment)
    role = role_of(user)
    if role == SUPERADMIN:
        return q
    if role == MEMBER:
        return q.filter(models.TaskAssignment.member_id == user.id)
    if role == ENGINEER:
        return q.filter(models.TaskAssignment.engineer_id == user.id)
    raise HTTPException(status_code=403, detail="Customers cannot view task assignments")


def get_assignment(db: Session, user, task_id: int, roles=None):
    """The assignment if this person may see it, otherwise 404 (do not reveal that it exists)."""
    if roles and role_of(user) not in roles:
        raise HTTPException(status_code=403, detail="You don't have access to this.")
    task = assignments_query(db, user).filter(models.TaskAssignment.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


def stage_of(task) -> str:
    return task.stage or "approved"


# ───────────────────────── people ─────────────────────────
def users_query(db: Session, user):
    """Users (staff and engineers) this person may see."""
    q = db.query(models.User).filter(models.User.deleted == False)  # noqa: E712
    role = role_of(user)
    if role == SUPERADMIN:
        return q
    if role == MEMBER:
        return q.filter((models.User.manager_id == user.id) | (models.User.id == user.id))
    if role == ENGINEER:
        return q.filter(models.User.id == user.id)
    raise HTTPException(status_code=403, detail="Customers cannot view staff")


def clients_query(db: Session, user):
    """Customers this person may see."""
    q = db.query(models.Client).filter(models.Client.deleted == False)  # noqa: E712
    role = role_of(user)
    if role == SUPERADMIN:
        return q
    if role == MEMBER:
        mine = db.query(models.Project.client_id).filter(models.Project.member_id == user.id)
        # customers of their projects, plus customers they added themselves
        return q.filter(models.Client.client_id.in_(mine) | (models.Client.created_by == user.id))
    if role == CLIENT:
        return q.filter(models.Client.client_id == user.client_id)
    raise HTTPException(status_code=403, detail="You don't have access to this.")


def default_organization_id(db: Session):
    org = db.query(models.Organization).order_by(models.Organization.id).first()
    return org.id if org else None
