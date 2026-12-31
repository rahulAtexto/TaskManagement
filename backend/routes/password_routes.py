"""
Forgot password / forgot username, for every kind of account.

  1. /password-help/request   the person types their email; we email a 6-digit code
  2. /password-help/verify    the right code shows the login ID(s) of that email
  3. /password-help/reset     the same code sets a new password (once)

Passwords are stored as one-way hashes, so an old password can never be shown.
Step 1 always gives the same answer, so nobody can find out who has an account.
"""
import hashlib
import hmac
import secrets
from datetime import datetime, timedelta

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request
from pydantic import BaseModel, Field
from sqlalchemy import func
from sqlalchemy.orm import Session

import access
import models
import notifications
from routes.user_routes import SECRET_KEY, get_db, limiter, pwd_context
from routes.workflow_routes import _check_password

router = APIRouter(prefix="/api/password-help", tags=["Forgot password"])

CODE_MINUTES = 10
MAX_ATTEMPTS = 5            # wrong tries before a code stops working
RESEND_WAIT_S = 60
MAX_CODES_PER_HOUR = 5

SENT = "If an account uses this email, a code is on its way. Please check your inbox and spam folder."
BAD_CODE = "The code is wrong or has expired. Please check it or ask for a new one."


class EmailIn(BaseModel):
    email: str = Field(..., max_length=254)


class CodeIn(EmailIn):
    code: str = Field(..., max_length=20)


class ResetIn(CodeIn):
    login_id: str = Field(..., max_length=150)
    new_password: str = Field(..., max_length=128)


def _clean(email):
    return email.strip().lower()


def _hash(email, code):
    return hmac.new(SECRET_KEY.encode(), f"{email}:{code}".encode(), hashlib.sha256).hexdigest()


def _accounts(db, email):
    """[(account, its email as saved)] of the active accounts that use this email."""
    if not email:
        return []
    same = lambda column: func.lower(func.trim(column)) == email      # noqa: E731
    found = [(u, u.email) for u in db.query(models.User).filter(
        same(models.User.email), models.User.deleted.isnot(True)).order_by(models.User.id)
        if u.is_active is not False and access.status_of(u) == access.ACTIVE]
    contacts = db.query(models.ClientContactPerson.client_id).filter(same(models.ClientContactPerson.email_id))
    for c in db.query(models.Client).filter(
            same(models.Client.email) | models.Client.client_id.in_(contacts)).order_by(models.Client.client_id):
        # customers added by Tionix have no email of their own: their first contact person's counts
        for _, address in notifications._customer(db, c.client_id):
            if _clean(address) == email:
                found.append((c, address))
    return found


def _login_of(account):
    return account.username if isinstance(account, models.Client) else account.user_id


def _valid_code(db, email, code):
    """The newest code of this email, if it matches. A wrong try is counted."""
    row = db.query(models.PasswordResetCode).filter(
        models.PasswordResetCode.email == email
    ).order_by(models.PasswordResetCode.id.desc()).with_for_update().first()
    if row is None or row.used_at or row.attempts >= MAX_ATTEMPTS or row.expires_at < datetime.utcnow():
        raise HTTPException(400, BAD_CODE)
    if not hmac.compare_digest(row.code_hash, _hash(email, "".join(code.split()))):
        row.attempts += 1
        db.commit()
        raise HTTPException(400, BAD_CODE)
    return row


@router.post("/request")
@limiter.limit("5/minute")
def request_code(request: Request, body: EmailIn, background: BackgroundTasks, db: Session = Depends(get_db)):
    if not notifications.enabled():
        raise HTTPException(503, "Email is not set up on this website yet. Please contact your administrator.")
    email = _clean(body.email)
    accounts = _accounts(db, email)
    if accounts:
        now = datetime.utcnow()
        codes = models.PasswordResetCode
        db.query(codes).filter(codes.created_at < now - timedelta(days=1)).delete()
        recent = [c.created_at for c in db.query(codes).filter(
            codes.email == email, codes.created_at > now - timedelta(hours=1))]
        too_soon = any(t > now - timedelta(seconds=RESEND_WAIT_S) for t in recent)
        if not too_soon and len(recent) < MAX_CODES_PER_HOUR:
            code = f"{secrets.randbelow(10 ** 6):06d}"
            db.add(codes(email=email, code_hash=_hash(email, code), attempts=0, created_at=now,
                         expires_at=now + timedelta(minutes=CODE_MINUTES)))
            notifications.login_help(background, accounts[0][1], [_login_of(a) for a, _ in accounts],
                                     code, CODE_MINUTES)
        db.commit()
    return {"message": SENT}


@router.post("/verify")
@limiter.limit("10/minute")
def verify_code(request: Request, body: CodeIn, db: Session = Depends(get_db)):
    email = _clean(body.email)
    _valid_code(db, email, body.code)
    return {"accounts": [{"login_id": _login_of(a), "name": notifications._account_name(a),
                          "role": access.role_of(a)} for a, _ in _accounts(db, email)]}


@router.post("/reset")
@limiter.limit("10/minute")
def reset_password(request: Request, body: ResetIn, background: BackgroundTasks, db: Session = Depends(get_db)):
    _check_password(body.new_password)
    if body.new_password != body.new_password.strip():
        raise HTTPException(400, "The password cannot start or end with a space")
    email = _clean(body.email)
    row = _valid_code(db, email, body.code)
    match = next(((a, to) for a, to in _accounts(db, email) if _login_of(a) == body.login_id), None)
    if match is None:
        raise HTTPException(400, BAD_CODE)
    account, address = match
    account.password = pwd_context.hash(body.new_password)
    row.used_at = datetime.utcnow()
    db.commit()
    notifications.password_changed(background, address, body.login_id)
    return {"message": "Your password is changed. You can log in now."}
