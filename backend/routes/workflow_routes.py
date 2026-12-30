"""
New workflow endpoints (rushi/renewtaskmanagement):

  Sign-up        POST /api/signup/customer, POST /api/signup/engineer   (public, stays pending)
  Approvals      GET  /api/signups, POST /api/signups/{kind}/{id}/approve|reject   (Super Admin)
  Project inbox  GET  /api/members, POST /api/projects/{id}/member     (Super Admin gives a project to a member)
  Device proof   POST /api/tasks/{id}/proof (engineer), GET /api/tasks/{id}/proofs,
                 POST /api/proofs/{id}/review (member / Super Admin), GET /api/proofs/{id}/file/{which}
  Location       POST /api/tasks/{id}/location (engineer), GET /api/tasks/{id}/locations
  Language       PUT  /api/me/language

Every rule about "who may see what" comes from access.py.
"""
import os
import re
import uuid
from datetime import datetime, timedelta, timezone
from typing import List, Optional

from fastapi import APIRouter, BackgroundTasks, Depends, File, Form, HTTPException, Request, UploadFile
from fastapi.responses import FileResponse
from pydantic import BaseModel
from sqlalchemy import func
from sqlalchemy.orm import Session

import access
import models
import notifications
import reminders
import task_logic as tl
import deadline_hold
from datetime import date as date_type
from watermark import add_watermark
from access import CLIENT, ENGINEER, MEMBER, SUPERADMIN, role_of
from routes.user_routes import (
    check_user_id_username_conflict,
    get_current_user,
    get_db,
    limiter,
    pwd_context,
    UPLOAD_DIR as USER_UPLOAD_DIR,   # the Documents folder, served at /Documents/
    validate_member,
)

router = APIRouter(prefix="/api", tags=["Workflow"])

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# Private folders: NOT mounted as static files, only served through checked endpoints
PROOF_DIR = os.path.join(os.path.dirname(BASE_DIR), "PrivateFiles", "Proofs")
SIGNUP_DIR = os.path.join(os.path.dirname(BASE_DIR), "PrivateFiles", "Signups")
os.makedirs(PROOF_DIR, exist_ok=True)
os.makedirs(SIGNUP_DIR, exist_ok=True)
TASKDOC_DIR = os.path.join(os.path.dirname(BASE_DIR), "PrivateFiles", "TaskDocs")
os.makedirs(TASKDOC_DIR, exist_ok=True)

IMAGE_TYPES = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "image/heic": ".heic"}
DOC_TYPES = {**IMAGE_TYPES, "application/pdf": ".pdf"}
RESUME_TYPES = {
    "application/pdf": ".pdf",
    "application/msword": ".doc",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
}
RESUME_EXTS = {".pdf": "application/pdf", ".doc": "application/msword",
               ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document"}
MAX_FILE_BYTES = 8 * 1024 * 1024  # 8 MB


# ───────────────────────── helpers ─────────────────────────
def _save_upload(upload: Optional[UploadFile], folder: str, allowed: dict, label: str, required=True,
                 content_type: Optional[str] = None):
    if upload is None or not upload.filename:
        if required:
            raise HTTPException(400, f"{label} is required")
        return None
    ext = allowed.get((content_type or upload.content_type or "").lower())
    if not ext:
        raise HTTPException(400, f"{label}: this file type is not allowed")
    data = upload.file.read(MAX_FILE_BYTES + 1)
    if len(data) > MAX_FILE_BYTES:
        raise HTTPException(400, f"{label}: file is larger than 8 MB")
    if not data:
        raise HTTPException(400, f"{label} is empty")
    name = f"{uuid.uuid4().hex}{ext}"
    with open(os.path.join(folder, name), "wb") as fh:
        fh.write(data)
    return name


def _check_password(pw: str):
    if len(pw) < 8 or not any(c.isupper() for c in pw) or not any(c.isdigit() for c in pw):
        raise HTTPException(400, "Password needs at least 8 characters, one capital letter and one number")


def _check_login_id(value: str) -> str:
    value = (value or "").strip()
    if not re.fullmatch(r"[A-Za-z0-9_.\-]{3,50}", value):
        raise HTTPException(400, "Login ID: 3–50 letters, numbers, dot, dash or underscore")
    return value


def _next_client_code(db: Session) -> str:
    last = db.query(models.Client).order_by(models.Client.client_id.desc()).first()
    try:
        num = int((last.client_code or "CL0").replace("CL", "")) + 1 if last else 1
    except ValueError:
        num = (last.client_id or 0) + 1
    return f"CL{num:04d}"


def _lat_lng(latitude, longitude):
    if latitude is None or longitude is None:
        return None, None
    if not (-90 <= latitude <= 90 and -180 <= longitude <= 180):
        raise HTTPException(400, "Location is not valid")
    return latitude, longitude


# ───────────────────────── sign-up (public) ─────────────────────────
@router.post("/signup/customer", status_code=201)
@limiter.limit("5/minute")
def signup_customer(
    request: Request,
    background: BackgroundTasks,
    company_name: str = Form(...),
    contact_name: str = Form(...),
    email: str = Form(...),
    mobile: str = Form(...),
    country: str = Form(""),
    city: str = Form(""),
    address: str = Form(""),
    username: str = Form(...),
    password: str = Form(...),
    language: str = Form("en"),
    db: Session = Depends(get_db),
):
    username = _check_login_id(username)
    _check_password(password)
    if not company_name.strip() or not contact_name.strip():
        raise HTTPException(400, "Company name and contact name are required")
    if not re.fullmatch(r"\S+@\S+\.\S+", email.strip()):
        raise HTTPException(400, "Please enter a valid email")
    if not mobile.strip():
        raise HTTPException(400, "Mobile Number is required")
    if len(mobile.strip()) > 20:
        raise HTTPException(400, "Phone number is too long (max 20 characters)")
    check_user_id_username_conflict(db, username)

    client = models.Client(
        client_code=_next_client_code(db),
        client_name=company_name.strip(),
        username=username,
        password=pwd_context.hash(password),
        address=address.strip() or None,
        city=city.strip() or None,
        country=country.strip() or None,
        email=email.strip(),
        mobile=mobile.strip(),
        language="zh" if language == "zh" else "en",
        status=access.PENDING,
    )
    db.add(client)
    db.flush()
    db.add(models.ClientContactPerson(
        client_id=client.client_id, person_name=contact_name.strip(),
        mobile_no=mobile.strip(), email_id=email.strip(),
    ))
    db.commit()
    notifications.signup_received(background, db, client)
    return {"message": "Thank you. Your account is waiting for approval."}


@router.post("/signup/engineer", status_code=201)
@limiter.limit("5/minute")
def signup_engineer(
    request: Request,
    background: BackgroundTasks,
    name: str = Form(...),
    email: str = Form(...),
    mobile: str = Form(...),
    country: str = Form(...),
    city: str = Form(""),
    skills: str = Form(""),
    user_id: str = Form(...),
    password: str = Form(...),
    language: str = Form("en"),
    resume: Optional[UploadFile] = File(None),  # CV: PDF or Word (required, checked below)
    db: Session = Depends(get_db),
):
    user_id = _check_login_id(user_id)
    _check_password(password)
    if not name.strip():
        raise HTTPException(400, "Name is required")
    if not re.fullmatch(r"\S+@\S+\.\S+", email.strip()):
        raise HTTPException(400, "Please enter a valid email")
    if not mobile.strip():
        raise HTTPException(400, "Mobile Number is required")
    if len(mobile.strip()) > 20:
        raise HTTPException(400, "Phone number is too long (max 20 characters)")
    check_user_id_username_conflict(db, user_id)
    if db.query(models.User).filter(models.User.email == email.strip()).first():
        raise HTTPException(400, "Email already exists")

    # Some browsers send Word files without a clear type: then go by the file ending
    resume_type = (resume.content_type or "").lower() if resume else ""
    if resume and resume.filename and resume_type not in RESUME_TYPES:
        resume_type = RESUME_EXTS.get(os.path.splitext(resume.filename)[1].lower(), resume_type)
    resume_file = _save_upload(resume, SIGNUP_DIR, RESUME_TYPES, "Resume", content_type=resume_type)

    engineer = models.User(
        name=name.strip(),
        user_id=user_id,
        password=pwd_context.hash(password),
        email=email.strip(),
        mobile_number=mobile.strip(),
        user_type=ENGINEER,
        is_active=True,
        status=access.PENDING,
        country=country.strip(),
        city=city.strip() or None,
        skills=skills.strip()[:255] or None,
        resume_file=resume_file,
        language="zh" if language == "zh" else "en",
        organization_id=access.default_organization_id(db),
        ft_test_rate_per_day=0,
        retest_rate_per_day=0,
    )
    db.add(engineer)
    db.commit()
    notifications.signup_received(background, db, engineer)
    return {"message": "Thank you. Your account is waiting for approval."}


# ───────────────────────── approvals (Super Admin) ─────────────────────────
@router.get("/signups")
def list_signups(status: str = "pending", db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    access.require_role(current_user, SUPERADMIN)
    if status not in (access.PENDING, access.REJECTED):
        raise HTTPException(400, "status must be pending or rejected")

    customers = db.query(models.Client).filter(
        models.Client.status == status, models.Client.deleted.isnot(True)
    ).order_by(models.Client.client_id.desc()).all()
    engineers = db.query(models.User).filter(
        models.User.status == status, models.User.deleted.isnot(True)
    ).order_by(models.User.id.desc()).all()

    return {
        "customers": [{
            "id": c.client_id, "company_name": c.client_name, "username": c.username,
            "email": c.email, "mobile": c.mobile, "country": c.country, "city": c.city,
            "created_at": c.created_at,
        } for c in customers],
        "engineers": [{
            "id": u.id, "name": u.name, "user_id": u.user_id, "email": u.email,
            "mobile": u.mobile_number, "country": u.country, "city": u.city, "skills": u.skills,
            "has_resume": bool(u.resume_file),
            "has_id_proof": bool(u.id_proof_file), "has_photo": bool(u.photo_file),
            "created_at": u.created_at,
        } for u in engineers],
    }


@router.get("/signups/engineer/{user_pk}/file/{which}")
def signup_file(user_pk: int, which: str, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    """Resume (or, for older sign-ups, ID proof / photo) of an engineer.
    Super Admin, or the engineer's own member."""
    role = role_of(current_user)
    eng = db.query(models.User).filter(models.User.id == user_pk).first()
    if not eng or which not in ("resume", "id_proof", "photo"):
        raise HTTPException(404, "Not found")
    allowed = role == SUPERADMIN or (role == MEMBER and eng.manager_id == current_user.id) \
        or (role == ENGINEER and eng.id == current_user.id)
    if not allowed:
        raise HTTPException(404, "Not found")
    name = {"resume": eng.resume_file, "id_proof": eng.id_proof_file, "photo": eng.photo_file}[which]
    path = os.path.join(SIGNUP_DIR, os.path.basename(name or ""))
    if not name or not os.path.isfile(path):
        raise HTTPException(404, "Not found")
    if which == "resume":
        ext = os.path.splitext(name)[1]
        return FileResponse(path, filename=f"resume-{eng.user_id}{ext}",
                            headers={"Cache-Control": "private, no-store"})
    return FileResponse(path)


class EngineerApproval(BaseModel):
    manager_id: int
    ft_test_rate_per_day: float
    retest_rate_per_day: float
    rate_currency: Optional[str] = None
    rate_currency_symbol: Optional[str] = None


@router.post("/signups/customer/{client_id}/approve")
def approve_customer(client_id: int, background: BackgroundTasks, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    access.require_role(current_user, SUPERADMIN)
    c = db.query(models.Client).filter(models.Client.client_id == client_id).first()
    if not c:
        raise HTTPException(404, "Not found")
    newly_approved = access.status_of(c) != access.ACTIVE
    c.status = access.ACTIVE
    db.commit()
    if newly_approved:
        notifications.account_approved(background, c)
    return {"message": "Customer approved"}


@router.post("/signups/engineer/{user_pk}/approve")
def approve_engineer(user_pk: int, body: EngineerApproval, background: BackgroundTasks, db: Session = Depends(get_db),
                     current_user=Depends(get_current_user)):
    access.require_role(current_user, SUPERADMIN)
    u = db.query(models.User).filter(models.User.id == user_pk, models.User.user_type == ENGINEER).first()
    if not u:
        raise HTTPException(404, "Not found")
    member = db.query(models.User).filter(models.User.id == body.manager_id).first()
    if not member or role_of(member) != MEMBER:
        raise HTTPException(400, "Please choose a valid Tionix member")
    if body.ft_test_rate_per_day <= 0 or body.retest_rate_per_day <= 0:
        raise HTTPException(400, "Rates must be greater than 0")
    u.manager_id = member.id
    u.ft_test_rate_per_day = body.ft_test_rate_per_day
    u.retest_rate_per_day = body.retest_rate_per_day
    # rates are in the currency of the engineer's country pricing (if set)
    price = db.query(models.CountryPricing).filter(
        func.lower(models.CountryPricing.country) == (u.country or "").strip().lower()).first() if u.country else None
    if body.rate_currency:
        u.rate_currency = body.rate_currency.strip().upper()[:10]
        u.rate_currency_symbol = (body.rate_currency_symbol or "").strip()[:10] or None
    elif price:
        u.rate_currency, u.rate_currency_symbol = price.currency, price.currency_symbol
    newly_approved = access.status_of(u) != access.ACTIVE
    u.status = access.ACTIVE
    u.is_active = True
    db.commit()
    if newly_approved:
        notifications.account_approved(background, u)
    return {"message": "Engineer approved"}


@router.post("/signups/{kind}/{pk}/reject")
def reject_signup(kind: str, pk: int, background: BackgroundTasks, db: Session = Depends(get_db),
                  current_user=Depends(get_current_user)):
    access.require_role(current_user, SUPERADMIN)
    if kind == "customer":
        row = db.query(models.Client).filter(models.Client.client_id == pk).first()
    elif kind == "engineer":
        row = db.query(models.User).filter(models.User.id == pk).first()
    else:
        raise HTTPException(404, "Not found")
    if not row:
        raise HTTPException(404, "Not found")
    newly_rejected = access.status_of(row) != access.REJECTED
    row.status = access.REJECTED
    db.commit()
    if newly_rejected:
        notifications.account_rejected(background, row)
    return {"message": "Sign-up rejected"}


# ───────────────────────── project inbox (Super Admin) ─────────────────────────
@router.get("/members")
def list_members(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    access.require_role(current_user, SUPERADMIN)
    rows = db.query(models.User).filter(
        models.User.deleted.isnot(True),
        models.User.user_type.in_(["member", "user"]),
    ).order_by(models.User.name).all()
    return [{"id": u.id, "name": u.name, "user_id": u.user_id, "is_active": u.is_active} for u in rows
            if access.status_of(u) == access.ACTIVE]


@router.get("/project-inbox")
def project_inbox(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    """All projects with their customer and member, newest first (Super Admin)."""
    access.require_role(current_user, SUPERADMIN)
    projects = db.query(models.Project).order_by(models.Project.id.desc()).all()
    clients = {c.client_id: c.client_name for c in db.query(models.Client).all()}
    members = {u.id: u.name for u in db.query(models.User).all()}
    return [{
        "id": p.id, "project_id": p.project_id, "service": p.service,
        "project_type": p.project_type, "country": p.country, "city": p.city,
        "start_date": p.start_date, "deadline": p.deadline,
        "client_id": p.client_id, "client_name": clients.get(p.client_id),
        "member_id": p.member_id, "member_name": members.get(p.member_id),
        "member_assigned_at": p.member_assigned_at,
        "created_by_admin": bool(p.created_by_admin),
        "hold_on_deadline": bool(p.hold_on_deadline),
        "on_hold": tl.hold_state(db, p),
    } for p in projects]


def _project_form(db, p):
    client = db.query(models.Client).filter(models.Client.client_id == p.client_id).first()
    return {
        "id": p.id, "project_id": p.project_id, "service": p.service,
        "project_type": p.project_type, "other_description": p.other_description,
        "project_date": p.project_date, "start_date": p.start_date, "deadline": p.deadline,
        "total_days_assigned": p.total_days_assigned,
        "pickup_type": p.pickup_type, "contact_person": p.contact_person, "phone": p.phone,
        "address": p.address, "country": p.country, "state": p.state, "city": p.city,
        "description": p.description,
        "client_id": p.client_id, "client_name": client.client_name if client else None,
        "created_by_admin": bool(p.created_by_admin),
        "documents": tl.documents(p.attachments),
        "hold_on_deadline": bool(p.hold_on_deadline),
        "on_hold": tl.hold_state(db, p),
    }


@router.get("/project-inbox/{project_pk}")
def project_for_edit(project_pk: int, db: Session = Depends(get_db),
                     current_user=Depends(get_current_user)):
    """Everything the project form shows, to edit it (Super Admin)."""
    access.require_role(current_user, SUPERADMIN)
    p = db.query(models.Project).filter(models.Project.id == project_pk).first()
    if not p:
        raise HTTPException(404, "Project not found")
    return _project_form(db, p)


@router.put("/project-inbox/{project_pk}")
async def update_project(
    project_pk: int,
    project_id: str = Form(...),
    project_type: str = Form(...),
    service: str = Form(...),
    client_id: int = Form(...),
    other_description: Optional[str] = Form(None),
    project_date: Optional[str] = Form(None),
    start_date: Optional[str] = Form(None),
    deadline: Optional[str] = Form(None),
    total_days_assigned: Optional[str] = Form(None),
    pickup_type: str = Form(...),
    contact_person: str = Form(...),
    phone: str = Form(...),
    address: Optional[str] = Form(None),
    country: Optional[str] = Form(None),
    state: Optional[str] = Form(None),
    city: Optional[str] = Form(None),
    description: Optional[str] = Form(None),
    remove_documents: Optional[str] = Form(None),      # JSON list of stored paths to unlink
    attachments: list[UploadFile] = File([]),
    hold_on_deadline: Optional[str] = Form(None),      # stop the work when the deadline passes
    background: BackgroundTasks = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """The Super Admin corrects a project (also one a customer made from sign-up)
    and adds or removes its documents. A changed title is carried over to the
    tasks already assigned on it, so nothing loses its project."""
    import json as _json
    from datetime import date as _date
    access.require_role(current_user, SUPERADMIN)
    p = db.query(models.Project).filter(models.Project.id == project_pk).first()
    if not p:
        raise HTTPException(404, "Project not found")

    def day(v, label, required=True):
        if not v:
            if required:
                raise HTTPException(400, f"{label} is required")
            return None
        try:
            return _date.fromisoformat(v[:10])
        except ValueError:
            raise HTTPException(400, f"{label} is not a valid date")

    title = (project_id or "").strip()
    service = (service or "").strip()
    if not title:
        raise HTTPException(400, "Project Title is required")
    if not service or len(service) > 100:
        raise HTTPException(400, "Service number is required (max 100 characters)")
    if db.query(models.Project).filter(models.Project.service == service, models.Project.id != p.id).first():
        raise HTTPException(400, "This service number is already used. Please choose another.")
    if len((phone or "").strip()) > 20:
        raise HTTPException(400, "Phone number is too long (max 20 characters)")
    if not db.query(models.Client).filter(models.Client.client_id == client_id).first():
        raise HTTPException(400, "Please choose a valid customer")
    if project_type == "other" and not (other_description or "").strip():
        raise HTTPException(400, "Other description is required")
    pd, sd, dl = day(project_date, "Project date"), day(start_date, "Start date"), day(deadline, "Deadline")
    if dl <= sd:
        raise HTTPException(400, "Deadline must be after start date")

    # documents: unlink the removed ones (files stay on the server), add the new ones
    try:
        removed = set(_json.loads(remove_documents)) if remove_documents else set()
    except ValueError:
        raise HTTPException(400, "Invalid document list")
    kept = [x.strip() for x in (p.attachments or "").split(",") if x.strip() and x.strip() not in removed]
    os.makedirs(USER_UPLOAD_DIR, exist_ok=True)
    for f in attachments:
        if f.filename:
            name = f"{uuid.uuid4()}_{os.path.basename(f.filename)}"
            path = os.path.join(USER_UPLOAD_DIR, name)
            with open(path, "wb") as out:
                out.write(await f.read())
            kept.append(path)

    old_title = p.project_id
    if title != old_title:
        # tasks point at the project by its title
        db.query(models.TaskAssignment).filter(models.TaskAssignment.project_id == old_title).update(
            {models.TaskAssignment.project_id: title}, synchronize_session=False)
    deadline_moved = p.deadline != dl
    if deadline_moved:
        # the customer's "extended" note is about the customer's own change
        if p.deadline_original and p.deadline_original == dl:
            p.deadline_original = None

    p.project_id = title
    p.service = service
    p.project_type = project_type
    p.other_description = other_description if project_type == "other" else None
    p.project_date, p.start_date, p.deadline = pd, sd, dl
    if hold_on_deadline is not None:                   # older forms don't send it: keep as is
        p.hold_on_deadline = hold_on_deadline.lower() in ("1", "true", "yes", "on")
    p.no_of_days = max((dl - sd).days + 1, 1)
    try:
        p.total_days_assigned = int(total_days_assigned) if total_days_assigned else None
    except ValueError:
        raise HTTPException(400, "Total days assigned must be a number")
    p.pickup_type = pickup_type
    p.contact_person = contact_person.strip()
    p.phone = phone.strip()
    p.address = address
    p.country, p.state, p.city = country or None, state or None, city or None
    p.description = description
    p.client_id = client_id
    p.attachments = ",".join(kept) or None
    db.commit()
    db.refresh(p)
    released = deadline_hold.release(db, p, background, by_customer=False, user=current_user)
    if deadline_moved:
        notifications.deadline_changed(background, db, p, tl.working_tasks(db, p), released)
    return {"message": "Project updated", "project": _project_form(db, p)}


class NewDeadline(BaseModel):
    deadline: date_type


@router.post("/projects/{project_pk}/deadline")
def set_project_deadline(project_pk: int, body: NewDeadline, background: BackgroundTasks,
                         db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    """Super Admin sets a new deadline (e.g. to release a project on hold)."""
    access.require_role(current_user, SUPERADMIN)
    p = db.query(models.Project).filter(models.Project.id == project_pk).first()
    if not p:
        raise HTTPException(404, "Project not found")
    if body.deadline < tl.local_today():
        raise HTTPException(400, "The new deadline cannot be in the past")
    old = p.deadline
    p.deadline = body.deadline
    if p.start_date:
        p.no_of_days = max((body.deadline - p.start_date).days + 1, 1)
    for t in db.query(models.TaskAssignment).filter(models.TaskAssignment.project_id == p.project_id):
        tl.log(db, t, "deadline_changed", current_user,
               f"{old.isoformat() if old else '-'} -> {body.deadline.isoformat()}")
    db.commit()
    db.refresh(p)
    released = deadline_hold.release(db, p, background, by_customer=False, user=current_user)
    if p.deadline != old:
        notifications.deadline_changed(background, db, p, tl.working_tasks(db, p), released)
    return {"message": "Deadline saved", "deadline": p.deadline.isoformat(), "released": released,
            "on_hold": tl.hold_state(db, p)}


class MemberAssign(BaseModel):
    member_id: int


@router.post("/projects/{project_pk}/member")
def assign_project_member(project_pk: int, body: MemberAssign, background: BackgroundTasks, db: Session = Depends(get_db),
                          current_user=Depends(get_current_user)):
    access.require_role(current_user, SUPERADMIN)
    project = db.query(models.Project).filter(models.Project.id == project_pk).first()
    if not project:
        raise HTTPException(404, "Project not found")
    member = db.query(models.User).filter(models.User.id == body.member_id).first()
    if not member or role_of(member) != MEMBER or access.status_of(member) != access.ACTIVE:
        raise HTTPException(400, "Please choose a valid Tionix member")
    changed = project.member_id != member.id
    project.member_id = member.id
    project.member_assigned_at = datetime.utcnow()
    # assignments already made on this project move with it
    db.query(models.TaskAssignment).filter(
        models.TaskAssignment.project_id == project.project_id
    ).update({models.TaskAssignment.member_id: member.id}, synchronize_session=False)
    db.commit()
    if changed:
        notifications.project_given(background, db, project)
    return {"message": "Project given to member", "member_id": member.id}


# ───────────────────────── device proof ─────────────────────────
def _proof_devices(db, proofs):
    """{proof id: [devices]}. Older proofs have one device in device_proofs itself."""
    ids = [p.id for p in proofs]
    items = {}
    if ids:
        for it in db.query(models.DeviceProofItem).filter(
                models.DeviceProofItem.proof_id.in_(ids)).order_by(
                models.DeviceProofItem.proof_id, models.DeviceProofItem.position, models.DeviceProofItem.id):
            items.setdefault(it.proof_id, []).append({
                "id": it.id, "model_number": it.model_number, "imei": it.imei,
                "photo": f"/api/proofs/{it.proof_id}/device/{it.id}",
            })
    out = {}
    for p in proofs:
        out[p.id] = items.get(p.id) or [{
            "id": None, "model_number": p.model_number, "imei": p.imei,
            "photo": f"/api/proofs/{p.id}/file/device_photo",
        }]
    return out


def _proof_out(p: models.DeviceProof, names: dict, devices=None):
    return {
        "devices": devices or [{"id": None, "model_number": p.model_number, "imei": p.imei,
                                "photo": f"/api/proofs/{p.id}/file/device_photo"}],
        "id": p.id, "assignment_id": p.assignment_id, "kind": p.kind,
        "engineer_id": p.engineer_id, "engineer_name": names.get(p.engineer_id),
        "model_number": p.model_number, "imei": p.imei, "signer_name": p.signer_name,
        "latitude": p.latitude, "longitude": p.longitude, "accuracy_m": p.accuracy_m,
        "captured_at": p.captured_at, "status": p.status, "review_note": p.review_note,
        "reviewed_at": p.reviewed_at, "reviewed_by_name": names.get(p.reviewed_by),
        "files": {k: f"/api/proofs/{p.id}/file/{k}" for k in ("device_photo", "selfie", "signature")},
        "return_id": p.return_id, "method": p.method, "courier_company": p.courier_company,
        "tracking_number": p.tracking_number, "receiver_name": p.receiver_name,
    }


@router.post("/tasks/{task_id}/proof", status_code=201)
def submit_proof(
    task_id: int,
    model_number: List[str] = Form(...),      # one per device (several devices allowed)
    imei: List[str] = Form(...),
    signer_name: str = Form(...),
    kind: str = Form("collection"),
    latitude: Optional[float] = Form(None),
    longitude: Optional[float] = Form(None),
    accuracy_m: Optional[float] = Form(None),
    device_photo: List[UploadFile] = File(...),
    selfie: UploadFile = File(...),
    signature: UploadFile = File(...),
    # return proofs: the unlocked return, and how the devices go back
    return_id: Optional[int] = Form(None),
    method: Optional[str] = Form(None),               # courier | hand
    courier_company: Optional[str] = Form(None),
    tracking_number: Optional[str] = Form(None),
    receiver_name: Optional[str] = Form(None),
    background: BackgroundTasks = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    task = access.get_assignment(db, current_user, task_id, roles=(ENGINEER,))
    if kind not in ("collection", "return"):
        raise HTTPException(400, "kind must be collection or return")
    ret, delivery = None, {}
    if kind == "return":
        from routes import return_routes
        ret, delivery = return_routes.attach_return_proof(
            db, task, current_user, return_id, method, courier_company, tracking_number, receiver_name)
    if kind == "collection" and access.stage_of(task) not in ("collection", "proof_rejected"):
        raise HTTPException(400, "Collection proof was already submitted for this task")
    if kind == "collection":
        tl.ensure_not_on_hold(db, task.project_id)        # returning devices stays allowed
    # Several devices: model number, IMEI and photo for each; selfie, signature
    # and location are shared by all of them.
    photos = [f for f in (device_photo or []) if f and f.filename]
    if not (len(model_number) == len(imei) == len(photos)) or not photos:
        raise HTTPException(400, "Each device needs a model number, an IMEI and a photo")
    if len(photos) > 20:
        raise HTTPException(400, "Up to 20 devices in one proof")
    imeis = []
    for i, (m, im) in enumerate(zip(model_number, imei), start=1):
        im = re.sub(r"\s", "", im or "")
        label = f"Device {i}: " if len(photos) > 1 else ""
        if not (m or "").strip():
            raise HTTPException(400, f"{label}model number is required")
        if not re.fullmatch(r"\d{14,17}", im):
            raise HTTPException(400, f"{label}IMEI must be 14–17 digits")
        if im in imeis:
            raise HTTPException(400, f"{label}the same IMEI is entered twice")
        imeis.append(im)
    if not signer_name.strip():
        raise HTTPException(400, "The name of the person handing over is required")
    latitude, longitude = _lat_lng(latitude, longitude)
    if latitude is None:
        raise HTTPException(400, "Location is required. Please allow location access.")

    device_files = []
    for i, f in enumerate(photos, start=1):
        name = _save_upload(f, PROOF_DIR, IMAGE_TYPES, f"Device {i} photo" if len(photos) > 1 else "Device photo")
        add_watermark(os.path.join(PROOF_DIR, name))      # Tionix logo on device photos only
        device_files.append(name)
    proof = models.DeviceProof(
        assignment_id=task.id,
        engineer_id=current_user.id,
        kind=kind,
        model_number=model_number[0].strip()[:100],       # first device also here, for older pages
        imei=imeis[0],
        signer_name=signer_name.strip()[:150],
        device_photo=device_files[0],
        selfie=_save_upload(selfie, PROOF_DIR, IMAGE_TYPES, "Selfie"),
        signature=_save_upload(signature, PROOF_DIR, IMAGE_TYPES, "Signature"),
        latitude=latitude, longitude=longitude, accuracy_m=accuracy_m,
        captured_at=datetime.utcnow(),
        status="submitted",
        return_id=ret.id if ret else None,
        **delivery,
    )
    db.add(proof)
    db.flush()
    for i, (m, im, fname) in enumerate(zip(model_number, imeis, device_files)):
        db.add(models.DeviceProofItem(proof_id=proof.id, position=i, model_number=m.strip()[:100],
                                      imei=im, device_photo=fname))
    db.add(models.LocationPing(
        assignment_id=task.id, engineer_id=current_user.id,
        event="collection" if kind == "collection" else "return",
        latitude=latitude, longitude=longitude, accuracy_m=accuracy_m,
    ))
    if kind == "collection":
        task.stage = "proof_submitted"
    db.commit()
    db.refresh(proof)
    if ret is not None:
        from routes import return_routes
        return_routes.return_proof_saved(background, db, ret, proof)
    else:
        notifications.proof_submitted(background, db, task)
    return {"message": "Proof submitted. Your member will check it.", "id": proof.id, "stage": task.stage}


@router.get("/tasks/{task_id}/proofs")
def list_proofs(task_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    task = access.get_assignment(db, current_user, task_id)
    proofs = db.query(models.DeviceProof).filter(
        models.DeviceProof.assignment_id == task.id
    ).order_by(models.DeviceProof.id.desc()).all()
    ids = {p.engineer_id for p in proofs} | {p.reviewed_by for p in proofs if p.reviewed_by}
    names = {u.id: u.name for u in db.query(models.User).filter(models.User.id.in_(ids)).all()} if ids else {}
    devs = _proof_devices(db, proofs)
    return {
        "stage": access.stage_of(task),
        "timeline_start": task.timeline_start,
        "timeline_end": task.timeline_end,
        "proofs": [_proof_out(p, names, devs.get(p.id)) for p in proofs],
    }


@router.get("/proofs/pending")
def pending_proofs(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    """Proofs waiting for review, for the member (or Super Admin)."""
    access.require_role(current_user, SUPERADMIN, MEMBER)
    visible = access.assignments_query(db, current_user).with_entities(models.TaskAssignment.id)
    proofs = db.query(models.DeviceProof).filter(
        models.DeviceProof.status == "submitted",
        models.DeviceProof.assignment_id.in_(visible),
    ).order_by(models.DeviceProof.id.desc()).all()
    tasks = {t.id: t for t in db.query(models.TaskAssignment).filter(
        models.TaskAssignment.id.in_([p.assignment_id for p in proofs] or [0])).all()}
    names = {u.id: u.name for u in db.query(models.User).all()}
    devs = _proof_devices(db, proofs)
    from routes import return_routes
    rets = {r.id: r for r in db.query(models.DeviceReturn).filter(
        models.DeviceReturn.id.in_([p.return_id for p in proofs if p.return_id] or [0]))}
    out = []
    for p in proofs:
        row = _proof_out(p, names, devs.get(p.id))
        row["project_id"] = tasks[p.assignment_id].project_id if p.assignment_id in tasks else None
        ret = rets.get(p.return_id)
        if ret is not None:
            stage = return_routes.review_stage(db, ret, current_user)
            if stage is None:
                continue                    # e.g. the member already approved: Super Admin's turn
            row["return"] = {"id": ret.id, "status": ret.status, "my_review": stage,
                             "return_address": ret.return_address, "contact_name": ret.contact_name,
                             "contact_mobile": ret.contact_mobile,
                             "member_reviewed_by_name": names.get(ret.member_reviewed_by)}
        out.append(row)
    return out


class ProofReview(BaseModel):
    decision: str                       # approve | reject
    note: Optional[str] = None
    timeline_start: Optional[datetime] = None
    timeline_end: Optional[datetime] = None


@router.post("/proofs/{proof_id}/review")
def review_proof(proof_id: int, body: ProofReview, background: BackgroundTasks, db: Session = Depends(get_db),
                 current_user=Depends(get_current_user)):
    access.require_role(current_user, SUPERADMIN, MEMBER)
    proof = db.query(models.DeviceProof).filter(models.DeviceProof.id == proof_id).first()
    if not proof:
        raise HTTPException(404, "Not found")
    task = access.get_assignment(db, current_user, proof.assignment_id)
    if proof.status != "submitted":
        raise HTTPException(400, "This proof was already reviewed")
    if proof.kind == "return" and proof.return_id:
        # device return after completion: Tionix member, then the Super Admin
        from routes import return_routes
        ret = db.query(models.DeviceReturn).filter(models.DeviceReturn.id == proof.return_id).with_for_update().first()
        if ret is None or ret.proof_id != proof.id:
            raise HTTPException(400, "This return proof was replaced by a newer one")
        ret = return_routes.review_return(db, ret, current_user, body.decision, body.note, background)
        return {"message": "Saved", "stage": access.stage_of(task), "status": proof.status,
                "return_status": ret.status}

    if body.decision == "approve":
        if proof.kind == "collection":
            # The time limit is now set by the member's timer (when assigning or later
            # on the Deadlines page), so approving no longer asks for a timeline.
            task.stage = "approved"
            # The time limit does not start here: it counts only while the
            # member's session is open (Start / End in Manage Task).
            tl.log(db, task, "proof_approved", current_user)
        proof.status = "approved"
    elif body.decision == "reject":
        if not (body.note or "").strip():
            raise HTTPException(400, "Please say why the proof is rejected")
        proof.status = "rejected"
        if proof.kind == "collection":
            task.stage = "proof_rejected"
    else:
        raise HTTPException(400, "decision must be approve or reject")

    proof.review_note = (body.note or "").strip() or None
    proof.reviewed_by = current_user.id
    proof.reviewed_at = datetime.utcnow()
    db.commit()
    notifications.proof_reviewed(background, db, task, proof)
    return {"message": "Saved", "stage": access.stage_of(task), "status": proof.status}


@router.get("/proofs/{proof_id}/file/{which}")
def proof_file(proof_id: int, which: str, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    if which not in ("device_photo", "selfie", "signature"):
        raise HTTPException(404, "Not found")
    proof = db.query(models.DeviceProof).filter(models.DeviceProof.id == proof_id).first()
    if not proof:
        raise HTTPException(404, "Not found")
    access.get_assignment(db, current_user, proof.assignment_id)   # customers get 403, others 404
    name = getattr(proof, which)
    path = os.path.join(PROOF_DIR, os.path.basename(name or ""))
    if not name or not os.path.isfile(path):
        raise HTTPException(404, "Not found")
    return FileResponse(path, headers={"Cache-Control": "private, no-store"})


@router.get("/proofs/{proof_id}/device/{item_id}")
def proof_device_photo(proof_id: int, item_id: int, db: Session = Depends(get_db),
                       current_user=Depends(get_current_user)):
    item = db.query(models.DeviceProofItem).filter(
        models.DeviceProofItem.id == item_id, models.DeviceProofItem.proof_id == proof_id).first()
    proof = db.query(models.DeviceProof).filter(models.DeviceProof.id == proof_id).first()
    if not item or not proof:
        raise HTTPException(404, "Not found")
    access.get_assignment(db, current_user, proof.assignment_id)
    path = os.path.join(PROOF_DIR, os.path.basename(item.device_photo or ""))
    if not item.device_photo or not os.path.isfile(path):
        raise HTTPException(404, "Not found")
    return FileResponse(path, headers={"Cache-Control": "private, no-store"})


# ───────────────────────── country pricing ─────────────────────────
class CountryPriceIn(BaseModel):
    country: str
    currency: str
    currency_symbol: Optional[str] = None
    ft_test_rate: float
    retest_rate: float


def _price_out(p):
    return {"id": p.id, "country": p.country, "currency": p.currency, "currency_symbol": p.currency_symbol,
            "ft_test_rate": p.ft_test_rate, "retest_rate": p.retest_rate, "updated_at": tl._iso(p.updated_at)}


@router.get("/country-pricing")
def list_country_pricing(country: Optional[str] = None, db: Session = Depends(get_db),
                         current_user=Depends(get_current_user)):
    """Default engineer rates per country. Members read them to fill in a new
    engineer's rates; only the Super Admin changes them."""
    access.require_role(current_user, SUPERADMIN, MEMBER)
    q = db.query(models.CountryPricing)
    if country:
        q = q.filter(func.lower(models.CountryPricing.country) == country.strip().lower())
    return [_price_out(p) for p in q.order_by(models.CountryPricing.country).all()]


@router.put("/country-pricing")
def save_country_pricing(body: CountryPriceIn, db: Session = Depends(get_db),
                         current_user=Depends(get_current_user)):
    """Add a country or change its rates. Engineers created earlier keep their own rates."""
    access.require_role(current_user, SUPERADMIN)
    country = body.country.strip()[:100]
    currency = body.currency.strip().upper()[:10]
    if not country:
        raise HTTPException(400, "Please choose the country")
    if not re.fullmatch(r"[A-Z]{2,10}", currency):
        raise HTTPException(400, "Currency must be a code like INR, CNY or USD")
    if not (body.ft_test_rate > 0 and body.retest_rate > 0):
        raise HTTPException(400, "Both rates must be more than 0")
    row = db.query(models.CountryPricing).filter(
        func.lower(models.CountryPricing.country) == country.lower()).first()
    if not row:
        row = models.CountryPricing(country=country)
        db.add(row)
    row.currency = currency
    row.currency_symbol = (body.currency_symbol or "").strip()[:10] or None
    row.ft_test_rate = round(body.ft_test_rate, 2)
    row.retest_rate = round(body.retest_rate, 2)
    row.updated_by = current_user.id
    row.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(row)
    return _price_out(row)


@router.delete("/country-pricing/{price_id}")
def delete_country_pricing(price_id: int, db: Session = Depends(get_db),
                           current_user=Depends(get_current_user)):
    access.require_role(current_user, SUPERADMIN)
    row = db.query(models.CountryPricing).filter(models.CountryPricing.id == price_id).first()
    if not row:
        raise HTTPException(404, "Not found")
    db.delete(row)
    db.commit()
    return {"message": "Deleted"}


# ───────────────────────── live location ─────────────────────────
class LocationIn(BaseModel):
    latitude: float
    longitude: float
    accuracy_m: Optional[float] = None
    event: str = "ping"


LOCATION_EVENTS = {"ping", "task_start", "subtask_start", "subtask_end", "task_end", "collection", "return"}


@router.post("/tasks/{task_id}/location", status_code=201)
@limiter.limit("60/minute")
def add_location(request: Request, task_id: int, body: LocationIn, db: Session = Depends(get_db),
                 current_user=Depends(get_current_user)):
    task = access.get_assignment(db, current_user, task_id, roles=(ENGINEER,))
    if body.event not in LOCATION_EVENTS:
        raise HTTPException(400, "Unknown event")
    lat, lng = _lat_lng(body.latitude, body.longitude)
    db.add(models.LocationPing(
        assignment_id=task.id, engineer_id=current_user.id, event=body.event,
        latitude=lat, longitude=lng, accuracy_m=body.accuracy_m,
    ))
    db.commit()
    return {"message": "ok"}


@router.get("/tasks/{task_id}/locations")
def list_locations(task_id: int, limit: int = 200, db: Session = Depends(get_db),
                   current_user=Depends(get_current_user)):
    task = access.get_assignment(db, current_user, task_id)
    rows = db.query(models.LocationPing).filter(
        models.LocationPing.assignment_id == task.id
    ).order_by(models.LocationPing.id.desc()).limit(max(1, min(limit, 1000))).all()
    return [{
        "event": r.event, "latitude": r.latitude, "longitude": r.longitude,
        "accuracy_m": r.accuracy_m, "created_at": r.created_at,
    } for r in rows]


# ───────────────────────── language ─────────────────────────
class LanguageIn(BaseModel):
    language: str


@router.put("/me/language")
def set_language(body: LanguageIn, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    if body.language not in ("en", "zh"):
        raise HTTPException(400, "language must be en or zh")
    current_user.language = body.language
    db.commit()
    return {"language": body.language}


# ───────────────────────── deadlines, timer and completion ─────────────────────────
def _names(db, ids):
    ids = {i for i in ids if i}
    if not ids:
        return {}
    return {u.id: u.name for u in db.query(models.User).filter(models.User.id.in_(ids)).all()}


def _task_summary(db, task, names=None):
    prog = tl.progress(db, task)
    names = dict(names) if names is not None else {}
    missing = [i for i in (task.engineer_id, task.member_id, task.member_reviewed_by, task.admin_reviewed_by)
               if i and i not in names]
    if missing:
        names.update(_names(db, missing))
    project = db.query(models.Project).filter(models.Project.project_id == task.project_id).first()
    subtasks = []
    if prog["ids"]:
        for st in db.query(models.SubTask).filter(models.SubTask.id.in_(prog["ids"])).all():
            subtasks.append({
                "id": st.id, "name": st.subtask_name, "test_type": st.test_type,
                "done": st.id in prog["done_ids"],
                "rework": st.id in tl.rework_ids(task) and task.completion_status == tl.REWORK,
            })
    return {
        "id": task.id,
        "project_id": task.project_id,
        "project_type": project.project_type if project else None,
        "engineer_id": task.engineer_id,
        "engineer_name": names.get(task.engineer_id) or task.engineer_name,
        "member_name": names.get(task.member_id),
        "stage": access.stage_of(task),
        "customer_deadline": tl.customer_deadline(db, task.project_id),
        "customer_deadline_was": tl.customer_deadline_was(db, task.project_id),
        "on_hold": tl.hold_for(db, task.project_id),   # deadline passed, work stopped
        "project_pk": getattr(tl.project_by_title(db, task.project_id), "id", None),
        "timer": tl.timer_info(task),
        "work_status": tl.work_status(db, task, prog),
        "completion_status": task.completion_status,
        "completion_note": task.completion_note,
        "completed_at": tl._iso(task.completed_at),
        "review_note": task.review_note,
        "review": tl.review_state(task, prog["is_completed"]),
        "member_review_note": task.member_review_note,
        "member_reviewed_at": tl._iso(task.member_reviewed_at),
        "member_reviewed_by": names.get(task.member_reviewed_by),
        "admin_review_note": task.admin_review_note,
        "admin_reviewed_at": tl._iso(task.admin_reviewed_at),
        "admin_reviewed_by": names.get(task.admin_reviewed_by),
        "engineer_documents": task_documents(db, [task.id]).get(task.id, []),
        "total_subtasks": prog["total_subtasks"],
        "completed_subtasks": prog["completed_subtasks"],
        "all_subtasks_done": prog["all_subtasks_done"],
        "subtasks": sorted(subtasks, key=lambda x: x["id"]),
    }


@router.get("/task-board")
def task_board(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    """Deadlines & reviews page: every task the member (or Super Admin) can see."""
    access.require_role(current_user, SUPERADMIN, MEMBER)
    tasks = access.assignments_query(db, current_user).order_by(models.TaskAssignment.id.desc()).all()
    names = _names(db, [t.engineer_id for t in tasks] + [t.member_id for t in tasks]
                   + [t.member_reviewed_by for t in tasks] + [t.admin_reviewed_by for t in tasks])
    out = []
    for t in tasks:
        row = _task_summary(db, t, names)
        row["my_review"] = review_stage_for(t, current_user)   # "member" | "admin" | None
        out.append(row)
    return out


@router.get("/tasks/{task_id}/overview")
def task_overview(task_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    """Deadline, timer, progress, completion state and history of one task."""
    access.require_role(current_user, SUPERADMIN, MEMBER, ENGINEER)
    task = access.get_assignment(db, current_user, task_id)
    out = _task_summary(db, task)
    out["my_review"] = review_stage_for(task, current_user)
    events = db.query(models.TaskEvent).filter(
        models.TaskEvent.assignment_id == task.id).order_by(models.TaskEvent.id.desc()).limit(50).all()
    names = _names(db, [e.by_user_id for e in events])
    out["events"] = [{
        "action": e.action, "detail": e.detail, "by": names.get(e.by_user_id),
        "at": tl._iso(e.created_at),
    } for e in events]
    # documents for the work: the project's files and the member's files for this task
    project = db.query(models.Project).filter(models.Project.project_id == task.project_id).first()
    out["documents"] = tl.documents(project.attachments if project else None)
    out["task_documents"] = tl.documents(task.additional_attachments)
    return out


class TimerAction(BaseModel):
    action: str                         # start | pause | resume | extend | set
    amount: Optional[float] = None      # for start / extend
    unit: Optional[str] = "hours"       # minutes | hours | days
    end_at: Optional[datetime] = None   # for set (any timezone; stored as UTC)


@router.post("/tasks/{task_id}/timer")
def task_timer(task_id: int, body: TimerAction, background: BackgroundTasks, db: Session = Depends(get_db),
               current_user=Depends(get_current_user)):
    access.require_role(current_user, SUPERADMIN, MEMBER)
    task = access.get_assignment(db, current_user, task_id)
    if tl.progress(db, task)["is_completed"]:
        raise HTTPException(400, "This task is already completed")
    on_hold = tl.hold_for(db, task.project_id)
    if on_hold and body.action == "resume":
        tl.ensure_not_on_hold(db, task.project_id)

    def delta():
        try:
            return tl.duration(body.amount, body.unit or "hours")
        except ValueError as e:
            raise HTTPException(400, str(e))

    now = datetime.utcnow()
    act = body.action
    live = tl.timer_can_run(db, task) and not on_hold    # on hold: the time limit does not count
    if act == "start":
        d = delta()
        tl.start_timer(task, d, running=live)
        detail = tl.describe_delta(d)
    elif act == "pause":
        if task.timer_status != "running":
            raise HTTPException(400, "The timer is not running")
        tl.freeze_timer(task, "paused")
        detail = None
    elif act == "resume":
        if task.timer_status != "paused":
            raise HTTPException(400, "The timer is not paused")
        if not live:
            raise HTTPException(400, "The timer counts only during a session. "
                                     "Press Start in Manage Task to resume it.")
        task.timeline_end = now + timedelta(seconds=task.timer_remaining_s or 0)
        task.timer_status = "running"
        task.timer_remaining_s = None
        detail = None
    elif act == "extend":
        d = delta()
        if task.timer_status == "running":
            # Overdue tasks get the extra time from now, not from the old end
            task.timeline_end = max(task.timeline_end or now, now) + d
        elif task.timer_status in ("paused", "waiting"):
            task.timer_remaining_s = max(task.timer_remaining_s or 0, 0) + int(d.total_seconds())
        else:
            tl.start_timer(task, d, running=live)
        detail = "+" + tl.describe_delta(d)
    elif act == "set":
        if not body.end_at:
            raise HTTPException(400, "Please choose the new end date and time")
        end = body.end_at
        if end.tzinfo is not None:
            end = end.astimezone(timezone.utc).replace(tzinfo=None)
        if end <= now:
            raise HTTPException(400, "The new end must be in the future")
        if not live:
            # no session open: keep the time, it counts from the next Start
            tl.start_timer(task, end - now)
            tl.log(db, task, "timer_" + act, current_user, tl._iso(end))
            db.commit()
            _limit_changed(background, db, task, act)
            return {"message": "Saved", "timer": tl.timer_info(task)}
        if not task.timer_status:
            task.timeline_start = now
        task.timeline_end = end
        task.timer_status = "running"
        task.timer_remaining_s = None
        detail = tl._iso(end)
    else:
        raise HTTPException(400, "Unknown timer action")

    tl.log(db, task, "timer_" + act, current_user, detail)
    db.commit()
    _limit_changed(background, db, task, act)
    return {"message": "Saved", "timer": tl.timer_info(task)}


def _limit_changed(background, db, task, action):
    """After start / extend / set. The engineer hears about a change of an existing limit."""
    if action not in ("start", "extend", "set"):
        return
    reminders.limit_changed(db, task)
    if action != "start":
        left = timedelta(seconds=max(tl.timer_info(task)["remaining_seconds"], 0))
        notifications.time_changed(background, db, task, tl.describe_delta(left))


class CompleteBody(BaseModel):
    note: Optional[str] = None


@router.post("/tasks/{task_id}/complete")
def complete_task(task_id: int, body: CompleteBody, background: BackgroundTasks, db: Session = Depends(get_db),
                  current_user=Depends(get_current_user)):
    """The engineer says "I have completed". Every subtask must be done first."""
    access.require_role(current_user, ENGINEER)
    task = access.get_assignment(db, current_user, task_id)
    if task.completion_status in tl.IN_REVIEW:
        raise HTTPException(400, "Already sent for review")
    tl.ensure_not_on_hold(db, task.project_id)
    prog = tl.progress(db, task)
    if prog["is_completed"]:
        raise HTTPException(400, "This task is already completed")
    if not prog["all_subtasks_done"]:
        raise HTTPException(400, "Finish every subtask before marking the task completed")
    if tl.running_subtask(db, task.id):
        raise HTTPException(400, "End the running subtask first")

    # Close the open shift, if any
    open_exec = db.query(models.ProjectExecution).filter(
        models.ProjectExecution.task_assignment_id == task.id,
        models.ProjectExecution.end_time.is_(None)).first()
    if open_exec:
        open_exec.end_time = datetime.now()
    tl.session_ended(task)      # the session is over, so the time limit pauses

    task.completion_status = tl.SUBMITTED
    task.member_review = "pending"          # stage 1: the Tionix member checks first
    task.completion_note = (body.note or "").strip()[:2000] or None
    task.completed_at = datetime.utcnow()
    tl.log(db, task, "completed", current_user, task.completion_note)
    db.commit()
    notifications.task_submitted(background, db, task)
    return {"message": "Sent to your member for review", "work_status": "submitted"}


@router.post("/tasks/{task_id}/complete/cancel")
def cancel_completion(task_id: int, background: BackgroundTasks, db: Session = Depends(get_db),
                      current_user=Depends(get_current_user)):
    """The engineer takes back his "I have completed" while the member has not
    reviewed it yet. The task goes back to him (or back to rework)."""
    access.require_role(current_user, ENGINEER)
    task = access.get_assignment(db, current_user, task_id)
    if task.completion_status != tl.SUBMITTED:
        raise HTTPException(400, "This task is not waiting for review, so there is nothing to cancel")
    task.completion_status = tl.REWORK if task.rework_since else None
    if task.completion_status is None:
        task.member_review = None
    else:   # back to the rejection it came from
        task.member_review = "approved" if task.admin_review == "rejected" else "rejected"
    task.completed_at = None
    tl.log(db, task, "completion_cancelled", current_user)
    db.commit()
    notifications.completion_cancelled(background, db, task)
    return {"message": "Completion cancelled. The task is back with you.",
            "work_status": tl.work_status(db, task)}


class CompletionReview(BaseModel):
    decision: str                        # approve | reject  (old names: accept | rework)
    note: Optional[str] = None
    subtask_ids: Optional[list] = None   # for reject: subtasks to do again (optional)


def review_stage_for(task, user):
    """Which approval stage this user may decide now: "member", "admin" or None.

    Normal order: stage 1 the task's Tionix member, stage 2 the Super Admin.
    The Super Admin may also decide directly while the task still waits for
    the member (direct approval or rejection, the member step is skipped)."""
    role = role_of(user)
    if role == SUPERADMIN and task.completion_status in tl.IN_REVIEW:
        return "admin"
    if task.completion_status == tl.SUBMITTED and role == MEMBER and task.member_id == user.id:
        return "member"
    return None


@router.post("/tasks/{task_id}/completion-review")
def review_completion(task_id: int, body: CompletionReview, background: BackgroundTasks, db: Session = Depends(get_db),
                      current_user=Depends(get_current_user)):
    """Two-level approval: Tionix member first, then Super Admin.
    The task counts as completed only after the Super Admin approves."""
    access.require_role(current_user, SUPERADMIN, MEMBER)
    task = access.get_assignment(db, current_user, task_id)
    db.refresh(task, with_for_update=True)      # one decision at a time: no double counting
    if task.completion_status not in tl.IN_REVIEW:
        raise HTTPException(400, "This task is not waiting for review")
    stage = review_stage_for(task, current_user)
    if stage is None:
        raise HTTPException(403, "Only the Super Admin can give the final approval")

    decision = {"accept": "approve", "rework": "reject"}.get(body.decision, body.decision)
    member_step_open = task.completion_status == tl.SUBMITTED   # member has not decided yet
    note = (body.note or "").strip()[:2000] or None
    now = datetime.utcnow()

    if decision == "approve":
        if stage == "member":
            task.completion_status = tl.MEMBER_APPROVED
            task.member_review, task.member_reviewed_by, task.member_reviewed_at = "approved", current_user.id, now
            task.member_review_note = note
            task.admin_review = "pending"
            tl.log(db, task, "member_approved", current_user, note)
            msg = "Approved. Sent to the Super Admin for the final approval."
        else:
            direct = task.completion_status == tl.SUBMITTED     # member step skipped by the Super Admin
            if direct:
                task.member_review = "skipped"
            task.completion_status = tl.ACCEPTED
            task.admin_review, task.admin_reviewed_by, task.admin_reviewed_at = "approved", current_user.id, now
            task.admin_review_note = note
            task.reviewed_at = now
            tl.freeze_timer(task, "done") if task.timer_status else None
            tl.log(db, task, "accepted", current_user,          # the moment it counts as completed
                   ("Direct approval by the Super Admin" + (f" — {note}" if note else "")) if direct else note)
            msg = "Approved. The task is completed."
    elif decision == "reject":
        if not note:
            raise HTTPException(400, "Please say what must be corrected")
        assigned = set(tl.assigned_subtask_ids(db, task.id))
        try:
            chosen = {int(x) for x in (body.subtask_ids or [])} & assigned
        except (TypeError, ValueError):
            raise HTTPException(400, "Invalid subtask list")
        task.completion_status = tl.REWORK
        task.review_note = note                     # the engineer sees this
        task.reviewed_at = now
        task.rework_since = datetime.now()          # same clock as subtask times
        task.rework_subtask_ids = ",".join(str(i) for i in sorted(chosen))
        if stage == "member":
            task.member_review, task.member_reviewed_by, task.member_reviewed_at = "rejected", current_user.id, now
            task.member_review_note = note
            task.admin_review = None
            action = "member_rejected"
        else:
            if member_step_open:                 # Super Admin rejected directly
                task.member_review = "skipped"
            task.admin_review, task.admin_reviewed_by, task.admin_reviewed_at = "rejected", current_user.id, now
            task.admin_review_note = note
            action = "admin_rejected"
        detail = note
        if chosen:
            names = {x.id: x.subtask_name for x in db.query(models.SubTask).filter(models.SubTask.id.in_(chosen))}
            detail += " — " + ", ".join(names.get(i, str(i)) for i in sorted(chosen))
        tl.log(db, task, action, current_user, detail)
        msg = "Sent back to the engineer"
    else:
        raise HTTPException(400, "decision must be approve or reject")
    db.commit()
    if task.completion_status == tl.REWORK:
        notifications.task_sent_back(background, db, task)
    elif task.completion_status == tl.ACCEPTED:
        notifications.task_approved(background, db, task)
        _tell_customer_if_done(background, db, task.project_id)
    elif task.completion_status == tl.MEMBER_APPROVED:
        notifications.task_member_approved(background, db, task)
    return {"message": msg, "work_status": tl.work_status(db, task),
            "review": tl.review_state(task)}


def _tell_customer_if_done(background, db, project_id):
    projects = db.query(models.Project).filter(models.Project.project_id == project_id).all()
    if len(projects) != 1:
        return      # tasks know their project only by title: never tell the wrong customer
    tasks = db.query(models.TaskAssignment).filter(models.TaskAssignment.project_id == project_id).all()
    if tl.project_status(db, tasks)["is_completed"]:
        notifications.project_completed(background, db, projects[0])


# ───────────────────────── engineer's documents ─────────────────────────
TASKDOC_EXTS = {
    ".pdf": "application/pdf",
    ".doc": "application/msword",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".xls": "application/vnd.ms-excel",
    ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ".csv": "text/csv",
    ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png",
}
MAX_DOCS_PER_UPLOAD = 10


def _doc_out(d, names=None):
    ext = os.path.splitext(d.original_name or "")[1].lower().lstrip(".")
    return {
        "id": d.id, "assignment_id": d.assignment_id, "name": d.original_name,
        "type": ext.upper() or "FILE", "content_type": d.content_type, "size_bytes": d.size_bytes,
        "uploaded_at": tl._iso(d.uploaded_at),
        "engineer_name": (names or {}).get(d.engineer_id),
        "url": f"/api/task-documents/{d.id}/file",
    }


def task_documents(db, task_ids):
    """{task id: [document rows]} oldest first."""
    out = {}
    if not task_ids:
        return out
    docs = db.query(models.TaskDocument).filter(
        models.TaskDocument.assignment_id.in_(list(task_ids))).order_by(models.TaskDocument.id).all()
    names = _names(db, [d.engineer_id for d in docs])
    for d in docs:
        out.setdefault(d.assignment_id, []).append(_doc_out(d, names))
    return out


@router.post("/tasks/{task_id}/documents", status_code=201)
def upload_task_documents(task_id: int, files: List[UploadFile] = File(...),
                          db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    """The engineer adds files to his work (PDF, Word, Excel, CSV, JPG, PNG; 8 MB each).
    Earlier files are kept. Not while the task is being reviewed or once completed."""
    task = access.get_assignment(db, current_user, task_id, roles=(ENGINEER,))
    tl.ensure_not_on_hold(db, task.project_id)
    if task.completion_status in tl.IN_REVIEW:
        raise HTTPException(400, "The task is being reviewed. Cancel 'I have completed' to add files.")
    if tl.progress(db, task)["is_completed"]:
        raise HTTPException(400, "This task is already completed")
    files = [f for f in (files or []) if f and f.filename]
    if not files:
        raise HTTPException(400, "Please choose at least one file")
    if len(files) > MAX_DOCS_PER_UPLOAD:
        raise HTTPException(400, f"Up to {MAX_DOCS_PER_UPLOAD} files at a time")
    saved = []
    try:
        for f in files:
            original = os.path.basename(f.filename.replace("\\", "/"))[:200] or "file"
            ext = os.path.splitext(original)[1].lower()
            if ext not in TASKDOC_EXTS:
                raise HTTPException(400, f"{original}: only PDF, Word, Excel, CSV, JPG and PNG files are allowed")
            data = f.file.read(MAX_FILE_BYTES + 1)
            if len(data) > MAX_FILE_BYTES:
                raise HTTPException(400, f"{original}: file is larger than 8 MB")
            if not data:
                raise HTTPException(400, f"{original}: the file is empty")
            stored = f"{uuid.uuid4().hex}{ext}"
            with open(os.path.join(TASKDOC_DIR, stored), "wb") as out:
                out.write(data)
            saved.append(stored)
            db.add(models.TaskDocument(
                assignment_id=task.id, engineer_id=current_user.id, file_name=stored,
                original_name=original, content_type=TASKDOC_EXTS[ext], size_bytes=len(data),
            ))
        tl.log(db, task, "documents_uploaded", current_user, ", ".join(
            os.path.basename(f.filename) for f in files)[:1000])
        db.commit()
    except Exception:
        db.rollback()
        for name in saved:              # nothing half-saved
            try:
                os.remove(os.path.join(TASKDOC_DIR, name))
            except OSError:
                pass
        raise
    return {"message": f"{len(files)} file(s) uploaded",
            "documents": task_documents(db, [task.id]).get(task.id, [])}


@router.get("/tasks/{task_id}/documents")
def list_task_documents(task_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    access.require_role(current_user, SUPERADMIN, MEMBER, ENGINEER)
    task = access.get_assignment(db, current_user, task_id)
    return task_documents(db, [task.id]).get(task.id, [])


def _client_may_see(db, user, task):
    """Customers see a task's documents only after the final (Super Admin) approval."""
    if not getattr(user, "client_id", None):
        return False
    project = db.query(models.Project).filter(models.Project.project_id == task.project_id).first()
    return bool(project and project.client_id == user.client_id
                and task.completion_status == tl.ACCEPTED)


@router.get("/task-documents/{doc_id}/file")
def task_document_file(doc_id: int, download: bool = False, db: Session = Depends(get_db),
                       current_user=Depends(get_current_user)):
    doc = db.query(models.TaskDocument).filter(models.TaskDocument.id == doc_id).first()
    if not doc:
        raise HTTPException(404, "Not found")
    task = db.query(models.TaskAssignment).filter(models.TaskAssignment.id == doc.assignment_id).first()
    if not task:
        raise HTTPException(404, "Not found")
    if getattr(current_user, "client_id", None):
        if not _client_may_see(db, current_user, task):
            raise HTTPException(404, "Not found")
    else:
        access.get_assignment(db, current_user, task.id)    # staff and the engineer who owns it
    path = os.path.join(TASKDOC_DIR, os.path.basename(doc.file_name or ""))
    if not os.path.isfile(path):
        raise HTTPException(404, "Not found")
    return FileResponse(path, media_type=doc.content_type or "application/octet-stream",
                        filename=doc.original_name,
                        content_disposition_type="attachment" if download else "inline",
                        headers={"Cache-Control": "private, no-store"})


# ───────────────────────── change the engineer of a task ─────────────────────────
class TaskReassign(BaseModel):
    engineer_id: Optional[int] = None    # new engineer (leave empty to keep him)
    member_id: Optional[int] = None      # new Tionix member: Super Admin only
    return_mode: Optional[str] = None
    return_address: Optional[str] = None
    return_contact: Optional[str] = None
    return_mobile: Optional[str] = None
    return_email: Optional[str] = None


def _rate_for(engineer, project):
    t = (getattr(project, "project_type", None) or "").strip().lower()
    field = t == "test" or "field" in t or "ft" in t
    return (engineer.ft_test_rate_per_day if field else engineer.retest_rate_per_day) or 0


def _device_done(db, project_id, engineer_id):
    sibling_ids = [r[0] for r in db.query(models.TaskAssignment.id).filter(
        models.TaskAssignment.project_id == project_id)]
    return bool(sibling_ids) and db.query(models.DeviceProof).filter(
        models.DeviceProof.assignment_id.in_(sibling_ids),
        models.DeviceProof.engineer_id == engineer_id,
        models.DeviceProof.kind != "return",
        models.DeviceProof.status == "approved",
    ).first() is not None


@router.post("/tasks/{task_id}/reassign")
def reassign_task(task_id: int, body: TaskReassign, background: BackgroundTasks, db: Session = Depends(get_db),
                  current_user=Depends(get_current_user)):
    """Give a task that has not started to another engineer and/or (Super
    Admin only) to another Tionix member.

    Only while the engineer has not begun any subtask. Once work has begun
    the task (and its billing) stays with that engineer. The new engineer
    collects the device first, unless he already had his own collection
    proof approved on this project."""
    access.require_role(current_user, SUPERADMIN, MEMBER)
    task = access.get_assignment(db, current_user, task_id)
    if task.completion_status in tl.IN_REVIEW + (tl.ACCEPTED,):
        raise HTTPException(400, "This task is already completed, so it can't be moved")
    tl.ensure_not_on_hold(db, task.project_id)
    if tl.subtask_begun(db, task.id):
        raise HTTPException(400, f"{task.engineer_name or 'The engineer'} has already started this task, "
                                 "so it stays with them. Only tasks that have not started can be moved.")
    member = None
    if body.member_id and body.member_id != task.member_id:
        if role_of(current_user) != SUPERADMIN:
            raise HTTPException(403, "Only the Super Admin can change the Tionix member")
        member = validate_member(db, body.member_id)
    if body.engineer_id in (None, task.engineer_id):
        if member is None:
            raise HTTPException(400, "Please choose a new engineer or a new Tionix member")
        old_member = db.query(models.User).filter(models.User.id == task.member_id).first()
        task.member_id = member.id
        tl.log(db, task, "member_changed", current_user,
               f"{getattr(old_member, 'name', None) or '-'} → {member.name}")
        db.commit()
        notifications.task_new_member(background, db, task)
        return {"message": f"Task moved to {member.name}", "id": task.id, "moved": "member"}
    new = access.users_query(db, current_user).filter(
        models.User.id == body.engineer_id,
        models.User.user_type == ENGINEER,
        models.User.is_active == True,  # noqa: E712
    ).first()
    if not new:
        raise HTTPException(400, "Please choose a valid active engineer")
    busy_on = tl.busy_engineers(db).get(new.id)
    if busy_on is not None:
        raise HTTPException(400, f"{new.name} is still working on project {busy_on}. "
                                 "Choose an engineer who is free.")
    project = db.query(models.Project).filter(models.Project.project_id == task.project_id).first()
    old_name, old_engineer_id = task.engineer_name or "engineer", task.engineer_id
    # The first engineer's open shift ends now (hours count only from subtask times)
    for ex in db.query(models.ProjectExecution).filter(
            models.ProjectExecution.task_assignment_id == task.id,
            models.ProjectExecution.end_time.is_(None)):
        ex.end_time = datetime.now()
    stage = "approved" if _device_done(db, task.project_id, new.id) else "collection"
    ret = {k: v for k, v in body.model_dump().items() if k != "engineer_id" and v is not None}

    for p in db.query(models.DeviceProof).filter(
            models.DeviceProof.assignment_id == task.id,
            models.DeviceProof.status == "submitted"):
        p.status = "rejected"
        p.review_note = "Task moved to another engineer"
    left = None
    if task.timer_status in ("running", "waiting", "paused"):
        if task.timer_status == "running" and task.timeline_end:
            left = (task.timeline_end - datetime.utcnow()).total_seconds()
        else:
            left = task.timer_remaining_s or 0
    task.engineer_id = new.id
    task.engineer_name = new.name
    task.test_rate = _rate_for(new, project)
    task.rate_currency, task.rate_currency_symbol = tl.engineer_currency(db, new) or (None, None)
    task.stage = stage
    for k, v in ret.items():
        setattr(task, k, v)
    if left is not None:
        tl.start_timer(task, timedelta(seconds=max(int(left), 0)))   # waits for the next Start
    tl.log(db, task, "reassigned", current_user, f"{old_name} → {new.name}")
    msg = f"Task moved to {new.name}"
    if member is not None:
        old_member = db.query(models.User).filter(models.User.id == task.member_id).first()
        task.member_id = member.id
        tl.log(db, task, "member_changed", current_user,
               f"{getattr(old_member, 'name', None) or '-'} → {member.name}")
        msg += f" (Tionix member: {member.name})"
    db.commit()
    notifications.task_assigned(background, db, task)
    notifications.task_taken_away(background, db, task, old_engineer_id)
    if member is not None:
        notifications.task_new_member(background, db, task)
    return {"message": msg, "id": task.id, "moved": "task"}

