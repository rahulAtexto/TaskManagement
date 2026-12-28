"""Super Admin: email settings, test email, sent-email log."""
import re
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import or_
from sqlalchemy.orm import Session

import access
import models
from access import SUPERADMIN
from routes.user_routes import get_current_user, get_db

from . import config, events, service

router = APIRouter(prefix="/api/email", tags=["email"])


def _admin(user):
    access.require_role(user, SUPERADMIN)


def _iso(v):
    return v.isoformat() + "Z" if v else None


@router.get("/settings")
def get_settings(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    _admin(current_user)
    return {
        "provider": config.provider(),
        "mail_from": config.mail_from(),
        "redirect_to": config.redirect_to(),
        "app_url": config.app_url(),
        "events": [{"event": k, "label": v.get("label", k), "to": v.get("to", []),
                    "subject": v["subject"], "enabled": service.event_enabled(db, k)}
                   for k, v in events.EVENTS.items()],
    }


class Toggle(BaseModel):
    enabled: bool


@router.put("/settings/{event}")
def set_event(event: str, body: Toggle, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    _admin(current_user)
    if event not in events.EVENTS:
        raise HTTPException(404, "Unknown email")
    row = db.get(models.EmailSetting, event) or models.EmailSetting(event=event)
    row.enabled = body.enabled
    db.add(row)
    db.commit()
    return {"event": event, "enabled": row.enabled}


class TestMail(BaseModel):
    to: str


@router.post("/test")
def test_mail(body: TestMail, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    _admin(current_user)
    to = (body.to or "").strip()
    if not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", to):
        raise HTTPException(400, "Please enter a valid email address")
    log = db.get(models.EmailLog, service.send_test(to))
    db.refresh(log)
    return _row(log)


def _row(x, full=False):
    out = {"id": x.id, "event": x.event, "label": "Test email" if x.event == "test_email" else events.EVENTS.get(x.event, {}).get("label", x.event),
           "to": x.to_email, "sent_to": x.sent_to, "subject": x.subject, "status": x.status,
           "provider": x.provider, "attempts": x.attempts, "error": x.error,
           "project_pk": x.project_pk, "task_id": x.task_id,
           "created_at": _iso(x.created_at), "sent_at": _iso(x.sent_at)}
    if full:
        out["html"] = x.html
    return out


@router.get("/logs")
def list_logs(status: Optional[str] = None, q: Optional[str] = None, page: int = 1,
              db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    _admin(current_user)
    query = db.query(models.EmailLog)
    if status:
        query = query.filter(models.EmailLog.status == status)
    if q:
        like = f"%{q.strip()}%"
        query = query.filter(or_(models.EmailLog.to_email.ilike(like), models.EmailLog.subject.ilike(like)))
    total = query.count()
    size = 50
    rows = query.order_by(models.EmailLog.id.desc()).offset((max(page, 1) - 1) * size).limit(size).all()
    return {"total": total, "page": page, "page_size": size, "rows": [_row(x) for x in rows]}


@router.get("/logs/{log_id}")
def get_log(log_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    _admin(current_user)
    x = db.get(models.EmailLog, log_id)
    if not x:
        raise HTTPException(404, "Not found")
    return _row(x, full=True)


@router.post("/logs/{log_id}/resend")
def resend(log_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    _admin(current_user)
    if not db.get(models.EmailLog, log_id):
        raise HTTPException(404, "Not found")
    service.resend(log_id)
    return {"message": "Sending again"}
