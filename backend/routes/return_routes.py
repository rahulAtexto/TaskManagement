"""Device return after the work is completed.

1. Super Admin: Deadlines & reviews -> picks an engineer whose every task on a
   project has the final approval -> enters where the devices go -> unlocks.
2. Engineer: Return devices -> the same proof as collecting (devices, IMEI,
   photos, selfie, signature, location) plus courier or by hand.
3. The Tionix member approves, then the Super Admin (who may also approve
   directly). A rejection sends it back to the engineer.
4. Engineer: Ready to dispatch -> Mark as dispatched.
"""
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

import access
import models
import notifications
import task_logic as tl
from access import ENGINEER, MEMBER, SUPERADMIN, role_of
from routes.user_routes import get_current_user, get_db

router = APIRouter(prefix="/api", tags=["device returns"])

OPEN_FOR_PROOF = ("requested", "rejected")      # the engineer may record the proof
IN_REVIEW = ("submitted", "member_approved")


# ───────────────────────── helpers ─────────────────────────
def _engineer_tasks(db, project_id, engineer_id):
    return db.query(models.TaskAssignment).filter(
        models.TaskAssignment.project_id == project_id,
        models.TaskAssignment.engineer_id == engineer_id,
    ).order_by(models.TaskAssignment.id.desc()).all()


def _collected_devices(db, task_ids):
    """Devices from the approved collection proofs of these tasks."""
    from routes.workflow_routes import _proof_devices
    proofs = db.query(models.DeviceProof).filter(
        models.DeviceProof.assignment_id.in_(task_ids or [0]),
        models.DeviceProof.kind == "collection",
        models.DeviceProof.status == "approved",
    ).all()
    out, seen = [], set()
    for devs in _proof_devices(db, proofs).values():
        for d in devs:
            key = d.get("imei") or d.get("id")
            if key not in seen:
                seen.add(key)
                out.append({"model_number": d.get("model_number"), "imei": d.get("imei")})
    return out


def _all_done(db, tasks):
    return bool(tasks) and all(t.completion_status == tl.ACCEPTED for t in tasks)


def _member_id(db, ret, tasks=None):
    project = tl.project_by_title(db, ret.project_id)
    if project and project.member_id:
        return project.member_id
    tasks = tasks if tasks is not None else _engineer_tasks(db, ret.project_id, ret.engineer_id)
    return next((t.member_id for t in tasks if t.member_id), None)


def review_stage(db, ret, user):
    """"member", "admin" or None: which approval this user may give now."""
    role = role_of(user)
    if role == SUPERADMIN and ret.status in IN_REVIEW:
        return "admin"
    if role == MEMBER and ret.status == "submitted" and _member_id(db, ret) == user.id:
        return "member"
    return None


def _visible(db, user):
    q = db.query(models.DeviceReturn)
    role = role_of(user)
    if role == SUPERADMIN:
        return q
    if role == ENGINEER:
        return q.filter(models.DeviceReturn.engineer_id == user.id)
    if role == MEMBER:
        titles = {p.project_id for p in db.query(models.Project).filter(models.Project.member_id == user.id)}
        titles |= {t.project_id for t in db.query(models.TaskAssignment).filter(
            models.TaskAssignment.member_id == user.id)}
        return q.filter(models.DeviceReturn.project_id.in_(titles or {""}))
    return q.filter(models.DeviceReturn.id == -1)


def _out(db, ret, user, names=None):
    from routes.workflow_routes import _proof_devices, _proof_out
    names = names or {}
    tasks = _engineer_tasks(db, ret.project_id, ret.engineer_id)
    proof = db.get(models.DeviceProof, ret.proof_id) if ret.proof_id else None
    proof_row = None
    if proof:
        proof_row = _proof_out(proof, names, _proof_devices(db, [proof]).get(proof.id))
    return {
        "id": ret.id, "project_id": ret.project_id, "status": ret.status,
        "engineer_id": ret.engineer_id, "engineer_name": names.get(ret.engineer_id),
        "task_id": tasks[0].id if tasks else None,              # the proof is recorded on this task
        "return_address": ret.return_address, "contact_name": ret.contact_name,
        "contact_mobile": ret.contact_mobile, "note": ret.note,
        "requested_at": tl._iso(ret.requested_at), "requested_by_name": names.get(ret.requested_by),
        "submitted_at": tl._iso(ret.submitted_at),
        "member_reviewed_at": tl._iso(ret.member_reviewed_at),
        "member_reviewed_by_name": names.get(ret.member_reviewed_by),
        "member_skipped": bool(ret.member_skipped),
        "admin_reviewed_at": tl._iso(ret.admin_reviewed_at),
        "admin_reviewed_by_name": names.get(ret.admin_reviewed_by),
        "review_note": ret.review_note,
        "dispatched_at": tl._iso(ret.dispatched_at), "dispatch_tracking": ret.dispatch_tracking,
        "dispatch_note": ret.dispatch_note,
        "devices": _collected_devices(db, [t.id for t in tasks]),
        "proof": proof_row,
        "method": proof.method if proof else None,
        "courier_company": proof.courier_company if proof else None,
        "tracking_number": proof.tracking_number if proof else None,
        "receiver_name": proof.receiver_name if proof else None,
        "my_review": review_stage(db, ret, user),
    }


def _names(db):
    return {u.id: u.name for u in db.query(models.User).all()}


# ───────────────────────── Super Admin: unlock ─────────────────────────
@router.get("/device-returns/candidates")
def return_candidates(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    """Engineers whose every task on a project has the final approval and who
    collected devices there, with no return unlocked yet."""
    access.require_role(current_user, SUPERADMIN)
    taken = {(r.project_id, r.engineer_id) for r in db.query(models.DeviceReturn).all()}
    groups = {}
    for t in db.query(models.TaskAssignment).filter(models.TaskAssignment.engineer_id.isnot(None)):
        groups.setdefault((t.project_id, t.engineer_id), []).append(t)
    names = _names(db)
    out = []
    for (pid, eid), tasks in groups.items():
        if (pid, eid) in taken or not _all_done(db, tasks):
            continue
        devices = _collected_devices(db, [t.id for t in tasks])
        if not devices:
            continue                                # nothing was collected, nothing to return
        project = tl.project_by_title(db, pid)
        out.append({"project_id": pid, "engineer_id": eid, "engineer_name": names.get(eid),
                    "devices": devices,
                    "default_address": project.address if project else None,
                    "default_contact": project.contact_person if project else None,
                    "default_mobile": project.phone if project else None})
    out.sort(key=lambda r: (r["project_id"] or "", r["engineer_name"] or ""))
    return out


class ReturnRequest(BaseModel):
    project_id: str
    engineer_id: int
    return_address: str
    contact_name: str
    contact_mobile: str
    note: Optional[str] = None


@router.post("/device-returns", status_code=201)
def unlock_return(body: ReturnRequest, background: BackgroundTasks, db: Session = Depends(get_db),
                  current_user=Depends(get_current_user)):
    access.require_role(current_user, SUPERADMIN)
    address, name, mobile = (body.return_address or "").strip(), (body.contact_name or "").strip(), \
        (body.contact_mobile or "").strip()
    if not address or not name or not mobile:
        raise HTTPException(400, "Return address, contact name and mobile are required")
    if len(mobile) > 30 or len(name) > 150 or len(address) > 1000:
        raise HTTPException(400, "Please shorten the return details")
    tasks = _engineer_tasks(db, body.project_id, body.engineer_id)
    if not _all_done(db, tasks):
        raise HTTPException(400, "The return can be unlocked only after all this engineer's "
                                 "tasks on the project are completed")
    if db.query(models.DeviceReturn).filter(models.DeviceReturn.project_id == body.project_id,
                                            models.DeviceReturn.engineer_id == body.engineer_id).first():
        raise HTTPException(400, "The return is already unlocked for this engineer")
    ret = models.DeviceReturn(project_id=body.project_id, engineer_id=body.engineer_id, status="requested",
                              requested_by=current_user.id, requested_at=datetime.utcnow(),
                              return_address=address, contact_name=name, contact_mobile=mobile,
                              note=(body.note or "").strip() or None)
    db.add(ret)
    for t in tasks:
        tl.log(db, t, "return_unlocked", current_user, f"{name}, {mobile}")
    db.commit()
    db.refresh(ret)
    notifications.return_requested(background, db, ret)
    return _out(db, ret, current_user, _names(db))


@router.get("/device-returns")
def list_returns(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    if hasattr(current_user, "client_id"):
        raise HTTPException(403, "Not allowed")
    names = _names(db)
    rows = _visible(db, current_user).order_by(models.DeviceReturn.id.desc()).all()
    return [_out(db, r, current_user, names) for r in rows]


# ───────────────────────── engineer: the proof ─────────────────────────
def attach_return_proof(db, task, user, return_id, method, courier_company, tracking_number, receiver_name):
    """Checks before a return proof is saved (called by submit_proof). Returns
    the DeviceReturn and the cleaned delivery fields."""
    if not return_id:
        raise HTTPException(400, "The device return has not been unlocked by the Super Admin yet")
    ret = db.get(models.DeviceReturn, return_id)
    if not ret or ret.engineer_id != user.id or ret.project_id != task.project_id:
        raise HTTPException(404, "Return not found")
    if ret.status not in OPEN_FOR_PROOF:
        raise HTTPException(400, "The return proof was already submitted")
    method = (method or "").strip().lower()
    if method not in ("courier", "hand"):
        raise HTTPException(400, "Please choose courier or by hand")
    # only the way is chosen now: the courier company and tracking number (or
    # who received the devices) are entered when dispatching, after approval
    return ret, {"method": method, "courier_company": None, "tracking_number": None, "receiver_name": None}


def return_proof_saved(background, db, ret, proof):
    ret.status = "submitted"
    ret.proof_id = proof.id
    ret.submitted_at = datetime.utcnow()
    ret.review_note = None
    ret.member_reviewed_by = ret.member_reviewed_at = None
    ret.admin_reviewed_by = ret.admin_reviewed_at = None
    ret.member_skipped = False
    db.commit()
    notifications.return_submitted(background, db, ret, _member_id(db, ret))


# ───────────────────────── review (member, then Super Admin) ─────────────────────────
class ReturnReview(BaseModel):
    decision: str                       # approve | reject
    note: Optional[str] = None


def review_return(db, ret, user, decision, note, background):
    stage = review_stage(db, ret, user)
    if stage is None:
        if ret.status not in IN_REVIEW:
            raise HTTPException(400, "This return is not waiting for a review")
        raise HTTPException(403, "Only the Super Admin can give the final approval")
    proof = db.get(models.DeviceProof, ret.proof_id) if ret.proof_id else None
    now = datetime.utcnow()
    tasks = _engineer_tasks(db, ret.project_id, ret.engineer_id)
    if decision == "approve":
        if stage == "member":
            ret.status = "member_approved"
            ret.member_reviewed_by, ret.member_reviewed_at = user.id, now
            action = "return_member_approved"
        else:
            if ret.status == "submitted":           # the Super Admin approved directly
                ret.member_skipped = True
            ret.status = "approved"
            ret.admin_reviewed_by, ret.admin_reviewed_at = user.id, now
            if proof:
                proof.status, proof.reviewed_by, proof.reviewed_at = "approved", user.id, now
            action = "return_approved"
    elif decision == "reject":
        note = (note or "").strip()
        if not note:
            raise HTTPException(400, "Please say why the return is rejected")
        ret.status, ret.review_note = "rejected", note
        if proof:
            proof.status, proof.review_note = "rejected", note
            proof.reviewed_by, proof.reviewed_at = user.id, now
        action = "return_rejected"
    else:
        raise HTTPException(400, "decision must be approve or reject")
    for t in tasks:
        tl.log(db, t, action, user, (note or None) if decision == "reject" else None)
    db.commit()
    db.refresh(ret)
    if ret.status == "member_approved":
        notifications.return_member_approved(background, db, ret)
    elif ret.status == "approved":
        notifications.return_approved(background, db, ret)
    else:
        notifications.return_rejected(background, db, ret)
    return ret


@router.post("/device-returns/{return_id}/review")
def review(return_id: int, body: ReturnReview, background: BackgroundTasks, db: Session = Depends(get_db),
           current_user=Depends(get_current_user)):
    access.require_role(current_user, SUPERADMIN, MEMBER)
    ret = _visible(db, current_user).filter(models.DeviceReturn.id == return_id).with_for_update().first()
    if not ret:
        raise HTTPException(404, "Return not found")
    ret = review_return(db, ret, current_user, body.decision, body.note, background)
    return _out(db, ret, current_user, _names(db))


# ───────────────────────── engineer: dispatched ─────────────────────────
class Dispatch(BaseModel):
    courier_company: Optional[str] = None     # courier: required
    tracking_number: Optional[str] = None     # courier: required
    receiver_name: Optional[str] = None       # by hand: required
    note: Optional[str] = None


@router.post("/device-returns/{return_id}/dispatch")
def dispatch(return_id: int, body: Dispatch, background: BackgroundTasks, db: Session = Depends(get_db),
             current_user=Depends(get_current_user)):
    access.require_role(current_user, ENGINEER)
    ret = db.query(models.DeviceReturn).filter(models.DeviceReturn.id == return_id,
                                               models.DeviceReturn.engineer_id == current_user.id).first()
    if not ret:
        raise HTTPException(404, "Return not found")
    if ret.status != "approved":
        raise HTTPException(400, "The devices can be dispatched after the Super Admin approves the return")
    proof = db.get(models.DeviceProof, ret.proof_id) if ret.proof_id else None
    method = proof.method if proof else None
    company = (body.courier_company or "").strip()[:120]
    tracking = (body.tracking_number or "").strip()[:120]
    receiver = (body.receiver_name or "").strip()[:150]
    if method == "courier":
        if not company:
            raise HTTPException(400, "Please enter the courier company")
        if not tracking:
            raise HTTPException(400, "Please enter the tracking number")
        receiver = ""
    elif method == "hand":
        if not receiver:
            raise HTTPException(400, "Please enter who received the devices")
        company = tracking = ""
    if proof:
        proof.courier_company = company or None
        proof.tracking_number = tracking or None
        proof.receiver_name = receiver or None
    ret.status, ret.dispatched_at = "dispatched", datetime.utcnow()
    ret.dispatch_tracking = tracking or None
    ret.dispatch_note = (body.note or "").strip()[:1000] or None
    for t in _engineer_tasks(db, ret.project_id, ret.engineer_id):
        tl.log(db, t, "devices_dispatched", current_user,
               f"{company} {tracking}".strip() if method == "courier" else (f"by hand to {receiver}" if receiver else None))
    db.commit()
    db.refresh(ret)
    project = tl.project_by_title(db, ret.project_id)
    how = (f"Sent by courier: {company}, tracking number {tracking}" if method == "courier"
           else f"Handed over to {receiver}" if receiver else None)
    notifications.return_dispatched(background, db, ret, project.client_id if project else None,
                                    _member_id(db, ret), how)
    return _out(db, ret, current_user, _names(db))
