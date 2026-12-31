import uuid
from pydantic import BaseModel

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import JSONResponse
from schemas import StartSubtask, EndSubtask
from sqlalchemy import func   
from passlib.context import CryptContext
from jose import JWTError, jwt
from jose.exceptions import ExpiredSignatureError
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from datetime import date, datetime, timedelta, timezone
from typing import List, Annotated, Optional
from fastapi import Form, File, UploadFile
import shutil
import os
from datetime import date
from slowapi import Limiter
from slowapi.util import get_remote_address
import json
import models
import schemas
import access
import notifications
import reminders
import task_logic as tl
from access import role_of, SUPERADMIN, MEMBER, ENGINEER, CLIENT
from database import SessionLocal
import os
import traceback
from dotenv import load_dotenv

load_dotenv()

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

UPLOAD_DIR = os.path.abspath(
    os.path.join(BASE_DIR, "..", "..", "Documents")
)

# ✅ create folder
os.makedirs(UPLOAD_DIR, exist_ok=True)
# ────────────────────────────────────────────────
# CONFIG
# ────────────────────────────────────────────────
router = APIRouter(prefix="/api", tags=["Core"])

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
SECRET_KEY = os.getenv("SECRET_KEY")
if not SECRET_KEY:
    raise RuntimeError(
        "SECRET_KEY is not set. Add SECRET_KEY=<any long random text> to backend/.env"
    )
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 15   # a login lasts 15 minutes

security = HTTPBearer()
limiter = Limiter(key_func=get_remote_address)

# ────────────────────────────────────────────────
# DEPENDENCIES
# ────────────────────────────────────────────────
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)



def get_current_user(
    credentials: Annotated[HTTPAuthorizationCredentials, Depends(security)],
    db: Session = Depends(get_db)
):
    token = credentials.credentials

    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username: str | None = payload.get("sub")
        role: str | None = payload.get("role")

        if username is None or role is None:
            raise HTTPException(status_code=401, detail="Invalid token")

    except ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token has expired")
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

    account = None
    if role in ["user", "engineer", SUPERADMIN, MEMBER]:
        account = db.query(models.User).filter(
            models.User.user_id == username,
            models.User.deleted.isnot(True)
        ).first()
        if account is not None and account.is_active is False:
            account = None

    elif role == CLIENT:
        account = db.query(models.Client).filter(
            models.Client.username == username,
            models.Client.deleted.isnot(True)
        ).first()

    # Accounts waiting for approval (or rejected) cannot use the app
    if account is not None and access.status_of(account) == access.ACTIVE:
        return account

    raise HTTPException(status_code=401, detail="User not found")
def check_user_id_username_conflict(
    db: Session,
    identifier: str,
    exclude_user_id: int | None = None,
    exclude_client_id: int | None = None
):
    if not identifier:
        return

    if db.query(models.User).filter(
        func.lower(models.User.user_id) == identifier.lower(),
        models.User.id != exclude_user_id if exclude_user_id else True
    ).first():
        raise HTTPException(400, "This user ID is already taken")

    if db.query(models.Client).filter(
        func.lower(models.Client.username) == identifier.lower(),
        models.Client.client_id != exclude_client_id if exclude_client_id else True
    ).first():
        raise HTTPException(400, "This username is already taken")



# Tionix members can always do their own work, without extra ticks.
# Anything else (user add/edit/delete, client add/edit/delete, subtasks...) is given
# per member by the Super Admin. What a member can touch is still limited by access.py:
# only their own engineers and the customers of their own projects.
MEMBER_DEFAULT_PERMISSIONS = {"task_assign", "task_manage", "subtask_list", "user_list", "client_list"}


def require_permission(permission_code: str):
    def dependency(
        current_user = Depends(get_current_user),
        db: Session = Depends(get_db)
    ):
        role = role_of(current_user)

        if role == SUPERADMIN:
            return current_user

        if role in (CLIENT, ENGINEER):
            raise HTTPException(
                status_code=403,
                detail="You are not allowed to perform this action"
            )

        if permission_code in MEMBER_DEFAULT_PERMISSIONS:
            return current_user

        has_perm = db.query(models.UserPermission).filter(
            models.UserPermission.user_id == current_user.id,
            models.UserPermission.permission_code == permission_code
        ).first() is not None

        if not has_perm:
            raise HTTPException(
                status_code=403,
                detail=f"Permission denied: {permission_code} required"
            )

        return current_user

    return dependency

def verify_password(plain_password: str, stored_password: str | None) -> bool:
    """True when the password matches. Never raises, even if the stored value is not a valid hash."""
    if not stored_password:
        return False
    try:
        return pwd_context.verify(plain_password, stored_password)
    except Exception:
        return False


def check_account_can_log_in(account):
    status_value = access.status_of(account)
    if status_value == access.PENDING:
        raise HTTPException(status_code=403, detail="Your account is waiting for approval.")
    if status_value == access.REJECTED:
        raise HTTPException(status_code=403, detail="Your sign-up was not approved. Please contact us.")


@router.post("/login", response_model=schemas.Token)
@limiter.limit("10/minute")
def login(
    request: Request,
    login_data: schemas.LoginSchemaNoRole,
    db: Session = Depends(get_db)
):
    # IDs are matched without caring about upper/lower case
    # (PostgreSQL is case-sensitive, SQL Server was not)
    identifier = login_data.user_id.strip()
    lookup = identifier.lower()

    # Check Engineers & Admins (both in User table)
    user = db.query(models.User).filter(
        func.lower(models.User.user_id) == lookup,
        models.User.deleted.isnot(True)
    ).first()

    if user and verify_password(login_data.password, user.password):
        check_account_can_log_in(user)
        if user.is_active is False:
            raise HTTPException(status_code=403, detail="This account is inactive. Contact the administrator.")
        role = role_of(user)
        token = create_access_token({"sub": user.user_id, "role": role})
        return {
            "access_token": token,
            "token_type": "bearer",
            "role": role,
            "name": user.name,
            "language": user.language or "en",
        }

    # Check Client
    client = db.query(models.Client).filter(
        func.lower(models.Client.username) == lookup,
        models.Client.deleted.isnot(True)
    ).first()

    if client and verify_password(login_data.password, client.password):
        check_account_can_log_in(client)
        token = create_access_token({"sub": client.username, "role": CLIENT})
        return {
            "access_token": token,
            "token_type": "bearer",
            "role": CLIENT,
            "name": client.client_name,
            "language": client.language or "en",
        }

    raise HTTPException(status_code=401, detail="Invalid credentials")

@router.get("/me")
def get_current_user_info(current_user = Depends(get_current_user), db: Session = Depends(get_db)):
    
    # === CLIENT ===
    if hasattr(current_user, "client_id") and current_user.client_id is not None:
        return {
            "id": current_user.client_id,
            "username": current_user.username,
            "name": current_user.client_name or current_user.username,
            "role": "client",
            "client_id": current_user.client_id,
            "type": "client",
            "language": current_user.language or "en",
        }

    # === ENGINEER or ADMIN (both are in User table) ===
    if hasattr(current_user, "user_id"):
        role = role_of(current_user)

        permissions = []
        if role == SUPERADMIN:
            permissions = sorted(schemas.VALID_PERMISSIONS)
        elif role == MEMBER:
            saved = {
                p.permission_code
                for p in db.query(models.UserPermission)
                .filter(models.UserPermission.user_id == current_user.id)
                .all()
            }
            permissions = sorted(saved | MEMBER_DEFAULT_PERMISSIONS)

        return {
            "id": current_user.id,
            "user_id": current_user.user_id,
            "name": current_user.name,
            "email": getattr(current_user, "email", None),
            "mobile_number": getattr(current_user, "mobile_number", None),
            "user_type": current_user.user_type,
            "role": role,
            "type": role,
            "ft_test_rate_per_day": getattr(current_user, "ft_test_rate_per_day", None),
            "retest_rate_per_day": getattr(current_user, "retest_rate_per_day", None),
            "is_active": getattr(current_user, "is_active", True),
            "permissions": permissions,
            "manager_id": current_user.manager_id,
            "organization_id": current_user.organization_id,
            "language": current_user.language or "en",
        }

    # Fallback - should not reach here
    raise HTTPException(status_code=500, detail="Unknown user type")
# ────────────────────────────────────────────────
# USERS
# ────────────────────────────────────────────────
def validate_member(db: Session, member_id: int):
    member = db.query(models.User).filter(models.User.id == member_id, models.User.deleted.isnot(True)).first()
    if member is None or role_of(member) != MEMBER:
        raise HTTPException(400, "Please choose a valid Tionix member")
    return member


@router.post("/users", response_model=schemas.UserOut, status_code=201)
def create_user(
    user: schemas.UserCreate,
    background: BackgroundTasks,
    db: Session = Depends(get_db),
    _current: models.User = Depends(require_permission("user_add"))
):
    tl.only_usd(user.rate_currency)
    check_user_id_username_conflict(db, user.user_id)

    if user.email and db.query(models.User).filter(models.User.email == user.email).first():
        raise HTTPException(400, "Email already exists")

    if user.mobile_number and db.query(models.User).filter(models.User.mobile_number == user.mobile_number).first():
        raise HTTPException(400, "Mobile number already exists")

    user_type = user.user_type.value if hasattr(user.user_type, "value") else str(user.user_type)
    if user_type in ("user",):
        user_type = MEMBER
    if user_type == "admin":
        user_type = SUPERADMIN

    manager_id = None
    if role_of(_current) == MEMBER:
        # members can only add engineers, and those engineers work under them
        if user_type != ENGINEER:
            raise HTTPException(403, "Members can only add engineers")
        manager_id = _current.id
    elif user_type == ENGINEER and user.manager_id:
        validate_member(db, user.manager_id)
        manager_id = user.manager_id

    new_user = models.User(
        name=user.name,
        user_id=user.user_id,
        password=pwd_context.hash(user.password),
        email=user.email,
        mobile_number=user.mobile_number,
        user_type=user_type,
        ft_test_rate_per_day=user.ft_test_rate_per_day or 0,
        retest_rate_per_day=user.retest_rate_per_day or 0,
        is_active=user.is_active,
        manager_id=manager_id,
        organization_id=None if user_type == SUPERADMIN else access.default_organization_id(db),
        status=access.ACTIVE,
        country=user.country,
        city=user.city,
        rate_currency=tl.USD[0] if user_type == ENGINEER else None,
        rate_currency_symbol=tl.USD[1] if user_type == ENGINEER else None,
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    for perm_code in (user.permissions or []) if user_type == MEMBER else []:
        db.add(models.UserPermission(user_id=new_user.id, permission_code=perm_code))

    db.commit()
    db.refresh(new_user)
    notifications.account_created(background, db, new_user)

    return new_user


@router.get("/users", response_model=List[schemas.UserOut])
def get_users(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    return access.users_query(db, current_user).filter(
        (models.User.status.is_(None)) | (models.User.status == access.ACTIVE)
    ).all()


@router.put("/users/{user_id}", response_model=schemas.UserOut)
def update_user(
    user_id: int,
    user: schemas.UserUpdate,
    db: Session = Depends(get_db),
    _current: models.User = Depends(require_permission("user_edit"))
):
    db_user = access.users_query(db, _current).filter(
        models.User.id == user_id,
        models.User.deleted == False
    ).first()
    if not db_user:
        raise HTTPException(404, "User not found")

    check_user_id_username_conflict(db, user.user_id, exclude_user_id=user_id)

    changes = user.model_dump(exclude_unset=True)
    if role_of(_current) == MEMBER:
        # members edit their own engineers' details, but cannot change roles,
        # move engineers to another member, or give themselves permissions
        if db_user.id == _current.id or role_of(db_user) != ENGINEER:
            raise HTTPException(403, "Members can only edit their own engineers")
        for locked in ("user_type", "manager_id", "permissions"):
            changes.pop(locked, None)
    if changes.get("manager_id"):
        validate_member(db, changes["manager_id"])
    if "user_type" in changes and changes["user_type"] is not None:
        ut = changes["user_type"].value if hasattr(changes["user_type"], "value") else str(changes["user_type"])
        changes["user_type"] = {"user": MEMBER, "admin": SUPERADMIN}.get(ut, ut)

    # Rates are in USD. Rates still in an old currency change only when both are
    # entered again as USD, so 2000 rupees never become 2000 dollars.
    new_currency = changes.pop("rate_currency", None)
    changes.pop("rate_currency_symbol", None)
    if (changes.get("user_type") or role_of(db_user)) == ENGINEER:
        tl.only_usd(new_currency)
        for f in ("ft_test_rate_per_day", "retest_rate_per_day"):
            if changes.get(f) is None:
                changes.pop(f, None)
        sent = [f for f in ("ft_test_rate_per_day", "retest_rate_per_day") if f in changes]
        if sent:
            had_rates = db_user.ft_test_rate_per_day or db_user.retest_rate_per_day
            old = (tl.engineer_currency(db, db_user) or tl.LEGACY_CURRENCY)[0]
            if had_rates and old != tl.USD[0] and (len(sent) < 2 or not new_currency):
                raise HTTPException(400, f"These rates are still in {old}. Please enter both rates in USD.")
            tl.set_usd(db, db_user)

    for field, value in changes.items():
        if field == "permissions":
            db.query(models.UserPermission).filter(
                models.UserPermission.user_id == db_user.id
            ).delete()
            for perm in value or []:
                db.add(models.UserPermission(user_id=db_user.id, permission_code=perm))
        else:
            setattr(db_user, field, value)

    db_user.edited = True
    db_user.edit_count = (db_user.edit_count or 0) + 1

    db.commit()
    db.refresh(db_user)
    return db_user


@router.delete("/users/{user_id}", response_model=dict)
def soft_delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    _current: models.User = Depends(require_permission("user_delete"))
):
    user = access.users_query(db, _current).filter(models.User.id == user_id).first()
    if not user or (role_of(_current) == MEMBER and (user.id == _current.id or role_of(user) != ENGINEER)):
        raise HTTPException(404, "User not found")
    user.deleted = True
    db.commit()
    return {"message": "User soft-deleted successfully"}


# ────────────────────────────────────────────────
# CLIENTS
# ────────────────────────────────────────────────
@router.post("/clients", response_model=schemas.ClientOut, status_code=201)
def create_client(
    client: schemas.ClientCreate,
    background: BackgroundTasks,
    db: Session = Depends(get_db),
    _current: models.User = Depends(require_permission("client_add"))
):
    check_user_id_username_conflict(db, client.username)

    last = db.query(models.Client).order_by(models.Client.client_id.desc()).first()
    next_num = int(last.client_code.replace("CL", "")) + 1 if last else 1
    new_code = f"CL{next_num:04d}"

    new_client = models.Client(
        client_code=new_code,
        client_name=client.client_name,
        username=client.username,
        password=pwd_context.hash(client.password),
        address=client.address,
        pincode=client.pincode,
        city=client.city,
        state=client.state,
        country=client.country,
        created_by=getattr(_current, "id", None),
    )
    db.add(new_client)
    db.flush()  # get client_id

    for contact in client.contacts or []:
        if contact.person_name and contact.person_name.strip():
            db.add(models.ClientContactPerson(
                client_id=new_client.client_id,
                person_name=contact.person_name,
                mobile_no=contact.mobile_no,
                email_id=contact.email_id
            ))

    try:
        db.commit()
        db.refresh(new_client)
    except IntegrityError:
        db.rollback()
        raise HTTPException(400, "Duplicate value detected (likely username)")

    notifications.account_created(background, db, new_client)
    return new_client


@router.get("/clients", response_model=List[schemas.ClientOut])
def get_clients(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    return access.clients_query(db, current_user).filter(
        (models.Client.status.is_(None)) | (models.Client.status == access.ACTIVE)
    ).order_by(models.Client.client_id.desc()).all()


@router.put("/clients/{client_id}", response_model=schemas.ClientOut)
def update_client(
    client_id: int,
    client: schemas.ClientUpdate,
    db: Session = Depends(get_db),
    _current: models.User = Depends(require_permission("client_edit"))
):
    db_client = access.clients_query(db, _current).filter(
        models.Client.client_id == client_id,
        models.Client.deleted == False
    ).first()
    if not db_client:
        raise HTTPException(404, "Client not found")

    check_user_id_username_conflict(db, client.username, exclude_client_id=client_id)

    update_data = client.model_dump(exclude_unset=True)
    if "password" in update_data:
        update_data["password"] = pwd_context.hash(update_data["password"])

    for key, value in update_data.items():
        setattr(db_client, key, value)

    db_client.edited = True
    db_client.edit_count = (db_client.edit_count or 0) + 1

    db.commit()
    db.refresh(db_client)
    return db_client


@router.delete("/clients/{client_id}", response_model=dict)
def soft_delete_client(
    client_id: int,
    db: Session = Depends(get_db),
    _current: models.User = Depends(require_permission("client_delete"))
):
    client = access.clients_query(db, _current).filter(models.Client.client_id == client_id).first()
    if not client:
        raise HTTPException(404, "Client not found")
    client.deleted = True
    db.commit()
    return {"message": "Client soft-deleted successfully"}







# @router.post("/projects", status_code=201)
# def create_project(
#     project_id: str = Form(...),
#     project_type: str = Form(...),

#     project_date: date = Form(None),
#     start_date: date = Form(None),
#     deadline: date = Form(None),

#     pickup_type: str = Form(...),
#     contact_person: str = Form(...),
#     phone: str = Form(...),
#     address: str = Form(None),

#     country: str = Form(None),
#     state: str = Form(None),
#     city: str = Form(None),

#     description: str = Form(None),              # Editor.js JSON
#     attachments: UploadFile = File(None),       # File upload

#     db: Session = Depends(get_db),
#     current_user = Depends(get_current_user)
# ):
#     try:
#         # =========================
#         # 📦 PREPARE DATA
#         # =========================
#         project_dict = {
#             "project_id": project_id,
#             "project_type": project_type,
#             "project_date": project_date,
#             "start_date": start_date,
#             "deadline": deadline,
#             "pickup_type": pickup_type,
#             "contact_person": contact_person,
#             "phone": phone,
#             "address": address,
#             "country": country,
#             "state": state,
#             "city": city,
#             "description": description,
#         }

#         # =========================
#         # 👤 CLIENT VALIDATION
#         # =========================
#         if hasattr(current_user, "client_id") and current_user.client_id:
#             project_dict["client_id"] = current_user.client_id
#         else:
#             raise HTTPException(status_code=403, detail="Client login required")

#         # =========================
#         # 📅 CALCULATE DAYS
#         # =========================
#         if start_date and deadline:
#             delta = deadline - start_date
#             project_dict["no_of_days"] = max(delta.days + 1, 1)
#         else:
#             project_dict["no_of_days"] = 1

#         # =========================
#         # 📂 FILE UPLOAD HANDLING
#         # =========================
#         file_path = None

#         if attachments:
#             filename = f"{uuid.uuid4()}_{attachments.filename}"
#             file_path = os.path.join(UPLOAD_DIR, filename)
#             print("Saving file to:", file_path)
#             contents = attachments.file.read()
#             with open(file_path, "wb") as f:
#                 f.write(contents)

#         # =========================
#         # 💾 SAVE TO DATABASE
#         # =========================
#         project = models.Project(**project_dict)

#         db.add(project)
#         db.commit()
#         db.refresh(project)

#         return {
#             "message": "Project created successfully",
#             "data": project
#         }

#     except Exception as e:
#         db.rollback()
#         print("ERROR:", str(e))
#         traceback.print_exc()   # 🔥 THIS IS KEY
#     raise HTTPException(
#         status_code=400,
#         detail=f"Project creation failed: {str(e)}"
#     )
import os
import uuid
from datetime import date
from typing import List, Optional
import traceback

from fastapi import APIRouter, Depends, Form, File, UploadFile, HTTPException
from sqlalchemy.orm import Session

# ... other imports (models, get_db, get_current_user, UPLOAD_DIR, etc.)

@router.post("/projects", status_code=201)
async def create_project(
    background: BackgroundTasks,
    project_id: str = Form(...),
    project_type: str = Form(...),
    service: Optional[str] = Form(None),        # typed by the user; empty = automatic
    client_id: Optional[int] = Form(None),      # Super Admin only: which customer it is for
    other_description: Optional[str] = Form(None),

    project_date: Optional[date] = Form(None),
    start_date: Optional[date] = Form(None),
    deadline: Optional[date] = Form(None),

    pickup_type: str = Form(...),
    contact_person: str = Form(...),
    phone: str = Form(...),
    address: Optional[str] = Form(None),

    country: Optional[str] = Form(None),
    state: Optional[str] = Form(None),
    city: Optional[str] = Form(None),

    description: Optional[str] = Form(None),
    attachments: List[UploadFile] = File([]),
    hold_on_deadline: Optional[str] = Form(None),   # Super Admin: stop the work when the deadline passes

    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    if len((phone or "").strip()) > 20:
        raise HTTPException(status_code=400, detail="Phone number is too long (max 20 characters)")
    service = (service or "").strip()
    if len(service) > 100:
        raise HTTPException(status_code=400, detail="Service number is too long (max 100 characters)")
    if not service:
        service = next_service_number(db, project_type)
    elif db.query(models.Project).filter(models.Project.service == service).first():
        raise HTTPException(status_code=400, detail="This service number is already used. Please choose another.")
    try:
        project_dict = {
            "project_id": project_id.strip(),
            "project_type": project_type,
            "service": service,                    # This must be unique
            "other_description": other_description,
            "project_date": project_date,
            "start_date": start_date,
            "deadline": deadline,
            "hold_on_deadline": access.role_of(current_user) == SUPERADMIN
                                and (hold_on_deadline or "").lower() in ("1", "true", "yes", "on"),
            "pickup_type": pickup_type,
            "contact_person": contact_person,
            "phone": phone,
            "address": address,
            "country": country,
            "state": state,
            "city": city,
            "description": description,
        }

        if hasattr(current_user, "client_id") and current_user.client_id:
            project_dict["client_id"] = current_user.client_id
        elif role_of(current_user) == SUPERADMIN:
            # The Super Admin creates it for a customer; it then goes to the Project inbox
            if not client_id:
                raise HTTPException(status_code=400, detail="Please choose the customer")
            customer = db.query(models.Client).filter(models.Client.client_id == client_id).first()
            if not customer:
                raise HTTPException(status_code=400, detail="Please choose a valid customer")
            project_dict["client_id"] = customer.client_id
            project_dict["created_by_admin"] = True
            project_dict["created_by_user_id"] = current_user.id
        else:
            raise HTTPException(status_code=403, detail="Only customers and the Super Admin can create projects")

        # Calculate no_of_days
        if start_date and deadline:
            delta = deadline - start_date
            project_dict["no_of_days"] = max(delta.days + 1, 1)
        else:
            project_dict["no_of_days"] = 1

        # Handle multiple file uploads
        saved_paths = []
        if attachments:
            os.makedirs(UPLOAD_DIR, exist_ok=True)
            for file in attachments:
                if file.filename:
                    filename = f"{uuid.uuid4()}_{file.filename}"
                    file_path = os.path.join(UPLOAD_DIR, filename)
                    contents = await file.read()
                    with open(file_path, "wb") as f:
                        f.write(contents)
                    saved_paths.append(file_path)

        if saved_paths:
            project_dict["attachments"] = ",".join(saved_paths)

        # Create project
        project = models.Project(**project_dict)
        db.add(project)
        db.commit()
        db.refresh(project)
        notifications.project_created(background, db, project)

        return {
            "message": "Project created successfully",
            "data": {
                "id": project.id,
                "service": project.service,
                "project_id": project.project_id,
                "project_type": project.project_type
            }
        }

    except IntegrityError as e:
        db.rollback()
        if "unique" in str(e).lower() and "service" in str(e).lower():
            raise HTTPException(status_code=400, detail="Service number already exists. Please try again.")
        raise HTTPException(status_code=400, detail="Project ID or Service number already exists.")

    except HTTPException:
        db.rollback()
        raise

    except Exception as e:
        db.rollback()
        print("ERROR:", str(e))
        traceback.print_exc()
        raise HTTPException(status_code=400, detail=f"Project creation failed: {str(e)}")
@router.get("/client-projects")
def get_client_projects(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    if not current_user:
        raise HTTPException(status_code=401, detail="Unauthorized")

    # Check if it's a client
    if not hasattr(current_user, "client_id") or current_user.client_id is None:
        raise HTTPException(status_code=403, detail="Only clients can view projects")

    projects = db.query(models.Project)\
        .filter(models.Project.client_id == current_user.client_id)\
        .order_by(models.Project.id.desc()).all()

    # The customer sees "completed" only once Tionix has accepted all the work;
    # work waiting for Tionix's check (or sent back for rework) is in progress.
    by_project = tl.tasks_by_project(db, {p.project_id for p in projects})
    approved = _approved_work(db, by_project)
    result = []
    for p in projects:
        row = {c.name: getattr(p, c.name) for c in p.__table__.columns}
        st = tl.project_status(db, by_project.get(p.project_id, []))
        status = "in_progress" if st["status"] == "waiting_review" else st["status"]
        work = approved.get(p.project_id, {"remarks": [], "documents": []})
        row.update({
            "status": status, "is_completed": status == "completed",
            "deadline_was": p.deadline_original if p.deadline_original and p.deadline_original != p.deadline else None,
            "on_hold": tl.hold_state(db, p, by_project.get(p.project_id, [])),
            # engineer's remarks and files: shown only after Tionix AND the Super Admin approved
            "engineer_remarks": work["remarks"],
            "documents": work["documents"],
        })
        result.append(row)
    return result


def _approved_work(db, by_project):
    """{project_id: {"remarks": [...], "documents": [...]}} from tasks that passed
    both approvals. Internal review comments are never included."""
    from routes.workflow_routes import task_documents      # local import: avoids a cycle
    accepted = [t for tasks in by_project.values() for t in tasks if t.completion_status == tl.ACCEPTED]
    docs = task_documents(db, [t.id for t in accepted])
    out = {}
    for t in accepted:
        w = out.setdefault(t.project_id, {"remarks": [], "documents": []})
        if t.completion_note:
            w["remarks"].append(t.completion_note)
        for d in docs.get(t.id, []):
            w["documents"].append({k: d[k] for k in ("id", "name", "type", "size_bytes", "uploaded_at", "url")})
    return out


class DeadlineExtension(BaseModel):
    deadline: date


@router.post("/client-projects/{project_id:path}/extend-deadline")
def extend_project_deadline(
    project_id: str,
    body: DeadlineExtension,
    background: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """The customer gives the project more time. It applies at once; Tionix
    sees the new date with the old one next to it."""
    if not hasattr(current_user, "client_id") or not current_user.client_id:
        raise HTTPException(status_code=403, detail="Only the customer can extend the deadline")
    project = db.query(models.Project).filter(
        models.Project.project_id == project_id,
        models.Project.client_id == current_user.client_id,
    ).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    tasks = db.query(models.TaskAssignment).filter(models.TaskAssignment.project_id == project_id).all()
    if tasks and tl.project_status(db, tasks)["is_completed"]:
        raise HTTPException(status_code=400, detail="This project is already completed")
    new = body.deadline
    if new < date.today():
        raise HTTPException(status_code=400, detail="The new deadline cannot be in the past")
    if project.deadline and new <= project.deadline:
        raise HTTPException(status_code=400, detail="The new deadline must be later than the current one")
    old = project.deadline
    if project.deadline_original is None:
        project.deadline_original = old
    project.deadline = new
    project.deadline_extended_at = datetime.utcnow()
    for t in tasks:
        tl.log(db, t, "deadline_extended", current_user,
               f"{old.isoformat() if old else '-'} -> {new.isoformat()}")
    db.commit()
    import deadline_hold
    released = deadline_hold.release(db, project, background, by_customer=True)
    notifications.deadline_changed(background, db, project, tl.working_tasks(db, project), released)
    return {
        "released": released,
        "message": "Deadline extended",
        "deadline": project.deadline.isoformat(),
        "deadline_was": project.deadline_original.isoformat() if project.deadline_original else None,
    }



# ────────────────────────────────────────────────
# TASK ASSIGNMENT
# ────────────────────────────────────────────────
# @router.post("/tasks/assign", response_model=schemas.TaskAssignmentOut, status_code=201)
# def assign_task(
#     data: schemas.TaskAssignmentCreate,
#     db: Session = Depends(get_db),
#     _current: models.User = Depends(require_permission("task_assign"))
# ):
#     engineer = db.query(models.User).filter(
#         models.User.id == data.engineer_id,
#         models.User.user_type == "engineer",
#         models.User.is_active == True
#     ).first()
#     if not engineer:
#         raise HTTPException(400, "Invalid or inactive engineer")

#     if db.query(models.TaskAssignment).filter(models.TaskAssignment.project_id == data.project_id).first():
#         raise HTTPException(400, "Project is already assigned to an engineer")

#     assignment = models.TaskAssignment(**data.model_dump())
#     db.add(assignment)
#     db.commit()
#     db.refresh(assignment)
#     return assignment


# @router.get("/tasks", response_model=List[schemas.TaskAssignmentOut])
# def get_assigned_tasks(
#     db: Session = Depends(get_db),
#     _current: models.User = Depends(get_current_user)
# ):
#     return db.query(models.TaskAssignment).all()


# @router.get("/tasks/{task_id}", response_model=schemas.TaskAssignmentOut)
# def get_assigned_task(
#     task_id: int,
#     db: Session = Depends(get_db),
#     _current: models.User = Depends(get_current_user)
# ):
#     task = db.query(models.TaskAssignment).filter(models.TaskAssignment.id == task_id).first()
#     if not task:
#         raise HTTPException(404, "Task not found")
#     return task


# @router.get("/projects/{project_id}/assignment-status")
# def check_project_assigned(
#     project_id: str,
#     db: Session = Depends(get_db),
#     _current: models.User = Depends(get_current_user)
# ):
#     is_assigned = db.query(models.TaskAssignment).filter(
#         models.TaskAssignment.project_id == project_id
#     ).first() is not None
#     return {"project_id": project_id, "is_assigned": is_assigned}

# ────────────────────────────────────────────────
# TASK ASSIGNMENT- 6/5/26
# ────────────────────────────────────────────────
# @router.post("/assign", status_code=201)
# def assign_task(
#     data: schemas.TaskAssignmentCreate,
#     db: Session = Depends(get_db),
#     current_user = Depends(require_permission("task_assign"))
# ):
#     # Validate engineer
#     engineer = db.query(models.User).filter(
#         models.User.id == data.engineer_id,
#         models.User.user_type == "engineer",
#         models.User.is_active == True
#     ).first()

#     if not engineer:
#         raise HTTPException(status_code=400, detail="Invalid or inactive engineer")

#     # Check if project already assigned
#     existing = db.query(models.TaskAssignment).filter(
#         models.TaskAssignment.project_id == data.project_id
#     ).first()

#     if existing:
#         raise HTTPException(status_code=400, detail="Project is already assigned to an engineer")

#     # Create assignment
#     assignment = models.TaskAssignment(
#         project_id=data.project_id,
#         engineer_id=data.engineer_id,
#         engineer_name=data.engineer_name,
#         test_rate=data.test_rate,
#         return_mode=data.return_mode,
#         return_address=data.return_address,
#         return_contact=data.return_contact,
#         return_mobile=data.return_mobile,
#         return_email=data.return_email,
#     )

#     db.add(assignment)
#     db.commit()
#     db.refresh(assignment)

#     # Save subtasks in junction table
#     if data.subtasks:
#         for subtask_name in data.subtasks:
#             subtask = db.query(models.SubTask).filter(
#                 models.SubTask.subtask_name == subtask_name
#             ).first()
#             if subtask:
#                 db.execute(
#                     models.task_assignment_subtasks.insert().values(
#                         assignment_id=assignment.id,
#                         subtask_id=subtask.id
#                     )
#                 )
#         db.commit()

#     # === FINAL FIXED RETURN - Safe dictionary ===
#     return {
#         "id": assignment.id,
#         "project_id": assignment.project_id,
#         "engineer_id": assignment.engineer_id,
#         "engineer_name": assignment.engineer_name,
#         "test_rate": assignment.test_rate,
#         "return_mode": assignment.return_mode,
#         "return_address": assignment.return_address,
#         "return_contact": assignment.return_contact,
#         "return_mobile": assignment.return_mobile,
#         "return_email": assignment.return_email,
#         "test_type": data.test_type,           # added from payload
#         "subtasks": data.subtasks or [],       # return list of strings (what frontend sent)
#         "message": "Task assigned successfully!"
#     }
@router.post("/assign", status_code=201)
async def assign_task(
    background: BackgroundTasks,
    project_id: str = Form(...),
    engineer_id: int = Form(...),
    engineer_name: str = Form(""),
    test_rate: float = Form(0.0),
    return_mode: Optional[str] = Form(None),        # Return Details are optional
    return_address: Optional[str] = Form(None),
    return_contact: Optional[str] = Form(None),
    return_mobile: Optional[str] = Form(None),
    return_email: Optional[str] = Form(None),
    test_type: Optional[str] = Form(None),
    subtasks: str = Form("[]"),                    # JSON string
    additional_notes: Optional[str] = Form(None),  # JSON string from EditorJS
    additional_attachments: List[UploadFile] = File(default=[]),
    subtask_ids: Optional[str] = Form(None),        # JSON list of subtask ids
    timer_amount: Optional[float] = Form(None),     # member's time limit, e.g. 8 ...
    timer_unit: str = Form("hours"),                # ... hours or days
    member_id: Optional[int] = Form(None),          # Super Admin: member who manages the task
    db: Session = Depends(get_db),
    current_user = Depends(require_permission("task_assign"))
):
    try:
        # Parse subtasks
        subtasks_list = json.loads(subtasks) if subtasks else []

        # Validate Engineer
        project_row = access.projects_query(db, current_user).filter(
            models.Project.project_id == project_id
        ).first()
        if not project_row:
            raise HTTPException(status_code=404, detail="Project not found")
        tl.ensure_not_on_hold(db, project_row.project_id)     # deadline passed: on hold

        engineer = access.users_query(db, current_user).filter(
            models.User.id == engineer_id,
            models.User.user_type == "engineer",
            models.User.is_active == True
        ).first()

        if not engineer:
            raise HTTPException(status_code=400, detail="Invalid or inactive engineer")
        tl.ensure_usd_rates(db, engineer)

        if role_of(current_user) == SUPERADMIN:
            if member_id:
                validate_member(db, member_id)
            else:
                member_id = project_row.member_id or engineer.manager_id
        else:
            member_id = current_user.id

        # An engineer works on one task at a time: busy until he presses "I have completed"
        busy_on = tl.busy_engineers(db).get(engineer.id)
        if busy_on is not None:
            raise HTTPException(
                status_code=400,
                detail=f"{engineer.name} is still working on project {busy_on}. "
                       "You can assign this engineer again after they press 'I have completed'.",
            )

        # One project can be split between engineers, but each subtask goes to one engineer
        siblings = db.query(models.TaskAssignment).filter(
            models.TaskAssignment.project_id == project_id
        ).all()
        wanted_ids = []
        if subtask_ids:
            try:
                wanted_ids = [int(x) for x in json.loads(subtask_ids)]
            except Exception:
                raise HTTPException(status_code=400, detail="Invalid subtask list")
        if siblings:
            if not wanted_ids:
                raise HTTPException(status_code=400, detail="Please choose the subtasks for this engineer")
            taken = {}
            for sib in siblings:
                for sid in tl.assigned_subtask_ids(db, sib.id):
                    taken[sid] = sib.engineer_name or "another engineer"
            clash = [sid for sid in wanted_ids if sid in taken]
            if clash:
                names = {r.id: r.subtask_name for r in db.query(models.SubTask).filter(models.SubTask.id.in_(clash))}
                listing = ", ".join(f"{names.get(sid, sid)} ({taken[sid]})" for sid in clash)
                raise HTTPException(
                    status_code=400,
                    detail=f"These subtasks are already given to another engineer on this project: {listing}",
                )
        # The device step is skipped only for an engineer who already had his
        # own collection proof approved on this project. A new engineer on the
        # project must collect the device and get the proof approved first.
        device_done = bool(siblings) and db.query(models.DeviceProof).filter(
            models.DeviceProof.assignment_id.in_([sib.id for sib in siblings]),
            models.DeviceProof.engineer_id == engineer_id,
            models.DeviceProof.kind != "return",
            models.DeviceProof.status == "approved",
        ).first() is not None

        # Save additional files
        saved_filenames = []
        for file in additional_attachments:
            if file.filename:
                file_ext = file.filename.split(".")[-1]
                unique_name = f"{uuid.uuid4()}.{file_ext}"
                file_path = os.path.join(UPLOAD_DIR, unique_name)
                
                with open(file_path, "wb") as buffer:
                    shutil.copyfileobj(file.file, buffer)
                
                saved_filenames.append(unique_name)

        # Create Assignment
        assignment = models.TaskAssignment(
            project_id=project_id,
            engineer_id=engineer_id,
            engineer_name=engineer_name or engineer.name,
            test_rate=test_rate,
            rate_currency=tl.USD[0],
            rate_currency_symbol=tl.USD[1],
            return_mode=return_mode,
            return_address=return_address,
            return_contact=return_contact,
            return_mobile=return_mobile,
            return_email=return_email,
            additional_notes=additional_notes,
            additional_attachments=",".join(saved_filenames) if saved_filenames else None,
            member_id=member_id,
            stage="approved" if device_done else "collection",
        )
        timer_delta = None
        if timer_amount:
            try:
                timer_delta = tl.duration(timer_amount, timer_unit)
            except ValueError as e:
                raise HTTPException(status_code=400, detail=str(e))
            tl.start_timer(assignment, timer_delta)

        db.add(assignment)
        db.commit()
        db.refresh(assignment)
        if timer_delta is not None:
            tl.log(db, assignment, "timer_start", current_user, tl.describe_delta(timer_delta))
            db.commit()
            reminders.limit_changed(db, assignment)

        # Link Subtasks (by id when the page sends ids, so same-named subtasks stay distinct)
        if subtask_ids:
            try:
                id_list = [int(x) for x in json.loads(subtask_ids)]
            except Exception:
                raise HTTPException(status_code=400, detail="Invalid subtask list")
            for sid in dict.fromkeys(id_list):
                if db.query(models.SubTask).filter(models.SubTask.id == sid).first():
                    db.execute(models.task_assignment_subtasks.insert().values(
                        assignment_id=assignment.id, subtask_id=sid))
            db.commit()
        elif subtasks_list:
            for sub_name in subtasks_list:
                subtask = db.query(models.SubTask).filter(
                    models.SubTask.subtask_name == sub_name
                ).first()
                if subtask:
                    db.execute(
                        models.task_assignment_subtasks.insert().values(
                            assignment_id=assignment.id,
                            subtask_id=subtask.id
                        )
                    )
            db.commit()

        notifications.task_assigned(background, db, assignment)
        return {
            "id": assignment.id,
            "stage": assignment.stage,
            "project_id": assignment.project_id,
            "engineer_id": assignment.engineer_id,
            "engineer_name": assignment.engineer_name,
            "test_rate": assignment.test_rate,
            **tl.currency_fields(assignment),
            "return_mode": assignment.return_mode,
            "return_address": assignment.return_address,
            "return_contact": assignment.return_contact,
            "return_mobile": assignment.return_mobile,
            "return_email": assignment.return_email,
            "test_type": test_type,
            "subtasks": subtasks_list,
            "additional_notes": additional_notes,
            "additional_attachments": saved_filenames,
            "message": "Task assigned successfully!"
        }

    except json.JSONDecodeError:
        raise HTTPException(status_code=400, detail="Invalid subtasks format")
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))
# @router.get("/tasks", response_model=List[schemas.TaskAssignmentOut])
# def get_assigned_tasks(
#     db: Session = Depends(get_db),
#     current_user = Depends(get_current_user)
# ):
#     # Anyone who can view tasks (users with task_assign permission or admin)
#     if hasattr(current_user, "client_id"):
#         raise HTTPException(status_code=403, detail="Clients cannot view task assignments")

#     return db.query(models.TaskAssignment).all()


# @router.get("/tasks/{task_id}", response_model=schemas.TaskAssignmentOut)
# def get_assigned_task(
#     task_id: int,
#     db: Session = Depends(get_db),
#     current_user = Depends(get_current_user)
# ):
#     if hasattr(current_user, "client_id"):
#         raise HTTPException(status_code=403, detail="Clients cannot view task details")

#     task = db.query(models.TaskAssignment).filter(
#         models.TaskAssignment.id == task_id
#     ).first()

#     if not task:
#         raise HTTPException(status_code=404, detail="Task not found")

#     return task


# @router.get("/projects/{project_id}")
# def get_project(
#     project_id: str,
#     db: Session = Depends(get_db),
#     current_user = Depends(get_current_user)
# ):
#     project = db.query(models.Project).filter(models.Project.project_id == project_id).first()

#     if not project:
#         raise HTTPException(status_code=404, detail="Project not found")

#     return project
# ====================== ASSIGNMENT STATUS ======================
# ====================== ASSIGNMENT STATUS ======================
@router.get("/projects/{project_id:path}/assignment-status")   # ← ADD :path HERE
def check_project_assigned(
    project_id: str,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    project_id = project_id.strip()                 # ← Add this line
    access.require_role(current_user, SUPERADMIN, MEMBER)
    assignments = db.query(models.TaskAssignment).filter(
        models.TaskAssignment.project_id == project_id
    ).order_by(models.TaskAssignment.id).all()
    # One project can be split: each subtask belongs to at most one engineer
    taken = {}
    engineers = []
    for a in assignments:
        ids = tl.assigned_subtask_ids(db, a.id)
        for sid in ids:
            taken[str(sid)] = a.engineer_name or "another engineer"
        engineers.append({
            "task_id": a.id,
            "engineer_id": a.engineer_id,
            "engineer_name": a.engineer_name,
            "subtask_ids": ids,
            "open": tl.is_open(db, a),
        })
    return {
        "project_id": project_id,
        "is_assigned": len(assignments) > 0,
        "assignment_count": len(assignments),
        "taken_subtasks": taken,      # {subtask_id: engineer name}
        "engineers": engineers,
    }


@router.get("/engineer-availability")
def engineer_availability(db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    """Engineers who still have an open task can't get another one yet."""
    access.require_role(current_user, SUPERADMIN, MEMBER)
    busy = tl.busy_engineers(db)
    return {"busy": {str(eid): pid for eid, pid in busy.items()}}

# @router.get("/projects")
# def get_projects(
#     db: Session = Depends(get_db),
#     current_user = Depends(get_current_user)
# ):
#     # If client → only their projects
#     if hasattr(current_user, "client_id"):
#         return db.query(models.Project).filter(
#             models.Project.client_id == current_user.client_id
#         ).all()

#     # If admin/engineer → all projects
#     return db.query(models.Project).all()
    
# @router.get("/projects/{project_id}/assignment-status")
# def check_project_assigned(
#     project_id: str,
#     db: Session = Depends(get_db),
#     current_user = Depends(get_current_user)
# ):
#     is_assigned = db.query(models.TaskAssignment).filter(
#         models.TaskAssignment.project_id == project_id
#     ).first() is not None

#     return {
#         "project_id": project_id,
#         "is_assigned": is_assigned
#     }

import re

def get_financial_year():
    date = datetime.now()
    year = date.year
    month = date.month
    if month >= 4:
        return f"{year}-{(year + 1) % 100:02d}"
    else:
        return f"{year-1}-{year % 100:02d}"
    
def next_service_number(db, project_type):
    """Next free automatic service number, e.g. TS/2026-27/FT0003 (counts every project)."""
    fy = get_financial_year()
    prefix = "FT" if project_type == "test" else "RT" if project_type == "retest" else "OT"
    existing = db.query(models.Project.service)\
        .filter(models.Project.service.like(f"TS/{fy}/{prefix}%"))\
        .all()
    max_num = 0
    for row in existing:
        match = re.search(r'(\d{4})$', row[0] or "")
        if match:
            max_num = max(max_num, int(match.group(1)))
    return f"TS/{fy}/{prefix}{max_num + 1:04d}"


@router.get("/service-number/next")
def get_next_service_number(project_type: str = "test", db: Session = Depends(get_db),
                            current_user=Depends(get_current_user)):
    """Suggested service number for the project form (the user can change it)."""
    return {"service": next_service_number(db, project_type)}


@router.get("/projects/{project_id:path}")
def get_project(
    project_id: str,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    project_id = project_id.strip()

    project = access.projects_query(db, current_user).filter(
        models.Project.project_id == project_id
    ).first()

    if not project:
        raise HTTPException(status_code=404, detail=f"Project with ID {project_id} not found")

    # Get latest execution for completion status
    execution = db.query(models.ProjectExecution)\
        .join(models.TaskAssignment,
              models.ProjectExecution.task_assignment_id == models.TaskAssignment.id)\
        .filter(models.TaskAssignment.project_id == project.project_id)\
        .order_by(models.ProjectExecution.execution_id.desc()).first()

    return {
        "id": project.id,
        "project_id": project.project_id,
        "service": getattr(project, "service", None),
        "project_type": getattr(project, "project_type", None),
        "client_id": project.client_id,
        "country": getattr(project, "country", None),
        "state": getattr(project, "state", None),
        "city": getattr(project, "city", None),
        "address": getattr(project, "address", None),
        "pickup_type": getattr(project, "pickup_type", None),
        "contact_person": getattr(project, "contact_person", None),
        "phone": getattr(project, "phone", None),
        "no_of_days": project.no_of_days,
        "project_date": getattr(project, "project_date", None),
        "start_date": project.start_date,
        "deadline": project.deadline,
        "description": getattr(project, "description", None),           # Editor.js JSON
        "other_description": getattr(project, "other_description", None),
        "attachments": getattr(project, "attachments", None),            # comma-separated paths
        "end_time": execution.end_time if execution else None,
        "is_completed": execution.end_time is not None if execution else False,
    }


@router.get("/projects")
def get_projects(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    if hasattr(current_user, "client_id"):
        return db.query(models.Project).filter(
            models.Project.client_id == current_user.client_id
        ).all()

    projects = access.projects_query(db, current_user).all()
    by_project = tl.tasks_by_project(db, {p.project_id for p in projects})
    result = []
    for p in projects:
        st = tl.project_status(db, by_project.get(p.project_id, []))
        result.append({
        "member_id": p.member_id,
        "id": p.id,
        "project_id": p.project_id,
        "project_type": p.project_type,
        "service": getattr(p, "service", None),
        "client_id": p.client_id,
        "description": getattr(p, "description", None),
        "other_description": getattr(p, "other_description", None),
        "attachments": getattr(p, "attachments", None),
        "created_by_admin": bool(getattr(p, "created_by_admin", False)),
        "start_date": getattr(p, "start_date", None),
        "deadline": getattr(p, "deadline", None),
        "deadline_was": p.deadline_original if p.deadline_original and p.deadline_original != p.deadline else None,
        "end_time": None,
        # Staff see "waiting_review" once every engineer says the work is done
        "status": st["status"],
        "is_completed": st["is_completed"],
        "waiting_review": st["waiting_review"],
    })

    return result
# ────────────────────────────────────────────────
# MASTER DATA ── Departments / Cities / Locations / Subtasks
# ────────────────────────────────────────────────

# Departments
@router.post("/departments", response_model=schemas.DepartmentOut, status_code=201)
def create_department(
    dep: schemas.DepartmentCreate,
    db: Session = Depends(get_db),
    _current: models.User = Depends(require_permission("department_add"))
):
    new_dep = models.Department(**dep.model_dump())
    db.add(new_dep)
    db.commit()
    db.refresh(new_dep)
    return new_dep


@router.get("/departments", response_model=List[schemas.DepartmentOut])
def get_departments(db: Session = Depends(get_db), _current: models.User = Depends(get_current_user)):
    return db.query(models.Department).filter(models.Department.deleted == False).all()


@router.put("/departments/{dept_id}", response_model=schemas.DepartmentOut)
def update_department(
    dept_id: int,
    dep: schemas.DepartmentUpdate,
    db: Session = Depends(get_db),
    _current: models.User = Depends(require_permission("department_edit"))
):
    item = db.query(models.Department).filter(
        models.Department.dept_id == dept_id,
        models.Department.deleted == False
    ).first()
    if not item:
        raise HTTPException(404, "Department not found")

    for key, value in dep.model_dump(exclude_unset=True).items():
        setattr(item, key, value)

    item.edited = True
    item.edit_count = (item.edit_count or 0) + 1
    db.commit()
    db.refresh(item)
    return item


@router.delete("/departments/{dept_id}", response_model=dict)
def delete_department(
    dept_id: int,
    db: Session = Depends(get_db),
    _current: models.User = Depends(require_permission("department_delete"))
):
    item = db.query(models.Department).filter(models.Department.dept_id == dept_id).first()
    if not item:
        raise HTTPException(404, "Department not found")
    item.deleted = True
    db.commit()
    return {"message": "Department soft-deleted"}

# ────────────────────────────────────────────────
# CITIES
# ────────────────────────────────────────────────
@router.post("/cities", response_model=schemas.CityOut, status_code=201)
def create_city(
    city: schemas.CityCreate,
    db: Session = Depends(get_db),
    _current: models.User = Depends(require_permission("city_add"))
):
    new_city = models.City(**city.model_dump())
    db.add(new_city)
    db.commit()
    db.refresh(new_city)
    return new_city


@router.get("/cities", response_model=List[schemas.CityOut])
def get_cities(
    db: Session = Depends(get_db),
    _current: models.User = Depends(get_current_user)
):
    return db.query(models.City).filter(models.City.deleted == False).all()


@router.put("/cities/{city_id}", response_model=schemas.CityOut)
def update_city(
    city_id: int,
    city: schemas.CityUpdate,
    db: Session = Depends(get_db),
    _current: models.User = Depends(require_permission("city_edit"))
):
    item = db.query(models.City).filter(
        models.City.city_id == city_id,
        models.City.deleted == False
    ).first()
    if not item:
        raise HTTPException(404, "City not found")

    for key, value in city.model_dump(exclude_unset=True).items():
        setattr(item, key, value)

    item.edited = True
    item.edit_count = (item.edit_count or 0) + 1
    db.commit()
    db.refresh(item)
    return item


@router.delete("/cities/{city_id}", response_model=dict)
def delete_city(
    city_id: int,
    db: Session = Depends(get_db),
    _current: models.User = Depends(require_permission("city_delete"))
):
    item = db.query(models.City).filter(models.City.city_id == city_id).first()
    if not item:
        raise HTTPException(404, "City not found")
    item.deleted = True
    db.commit()
    return {"message": "City soft-deleted successfully"}


# ────────────────────────────────────────────────
# LOCATIONS
# ────────────────────────────────────────────────
@router.post("/locations", response_model=schemas.LocationOut, status_code=201)
def create_location(
    loc: schemas.LocationCreate,
    db: Session = Depends(get_db),
    _current: models.User = Depends(require_permission("location_add"))
):
    new_loc = models.Location(**loc.model_dump())
    db.add(new_loc)
    db.commit()
    db.refresh(new_loc)
    return new_loc


@router.get("/locations", response_model=List[schemas.LocationOut])
def get_locations(
    db: Session = Depends(get_db),
    _current: models.User = Depends(get_current_user)
):
    return db.query(models.Location).filter(models.Location.deleted == False).all()


@router.put("/locations/{loc_id}", response_model=schemas.LocationOut)
def update_location(
    loc_id: int,
    loc: schemas.LocationUpdate,
    db: Session = Depends(get_db),
    _current: models.User = Depends(require_permission("location_edit"))
):
    item = db.query(models.Location).filter(
        models.Location.loc_id == loc_id,
        models.Location.deleted == False
    ).first()
    if not item:
        raise HTTPException(404, "Location not found")

    for key, value in loc.model_dump(exclude_unset=True).items():
        setattr(item, key, value)

    item.edited = True
    item.edit_count = (item.edit_count or 0) + 1
    db.commit()
    db.refresh(item)
    return item


@router.delete("/locations/{loc_id}", response_model=dict)
def delete_location(
    loc_id: int,
    db: Session = Depends(get_db),
    _current: models.User = Depends(require_permission("location_delete"))
):
    item = db.query(models.Location).filter(models.Location.loc_id == loc_id).first()
    if not item:
        raise HTTPException(404, "Location not found")
    item.deleted = True
    db.commit()
    return {"message": "Location soft-deleted successfully"}


# ────────────────────────────────────────────────
# SUBTASKS
# ────────────────────────────────────────────────
# @router.post("/subtasks", response_model=schemas.SubTaskOut, status_code=201)
# def create_subtask(
#     data: schemas.SubTaskCreate,
#     db: Session = Depends(get_db),
#     _current: models.User = Depends(require_permission("subtask_add"))
# ):
#     subtask = models.SubTask(**data.model_dump())
#     db.add(subtask)
#     db.commit()
#     db.refresh(subtask)
#     return subtask


# @router.get("/subtasks", response_model=List[schemas.SubTaskOut])
# def get_subtasks(
#     db: Session = Depends(get_db),
#     _current: models.User = Depends(get_current_user)
# ):
#     return db.query(models.SubTask).filter(models.SubTask.deleted == False).all()


# @router.put("/subtasks/{subtask_id}", response_model=schemas.SubTaskOut)
# def update_subtask(
#     subtask_id: int,
#     data: schemas.SubTaskUpdate,
#     db: Session = Depends(get_db),
#     _current: models.User = Depends(require_permission("subtask_edit"))
# ):
#     subtask = db.query(models.SubTask).filter(
#         models.SubTask.id == subtask_id,
#         models.SubTask.deleted == False
#     ).first()

#     if not subtask:
#         raise HTTPException(404, "Subtask not found")

#     for key, value in data.model_dump(exclude_unset=True).items():
#         setattr(subtask, key, value)

#     subtask.edited = True
#     subtask.edit_count = (subtask.edit_count or 0) + 1
#     db.commit()
#     db.refresh(subtask)
#     return subtask


# @router.delete("/subtasks/{subtask_id}", response_model=dict)
# def delete_subtask(
#     subtask_id: int,
#     db: Session = Depends(get_db),
#     _current: models.User = Depends(require_permission("subtask_delete"))
# ):
#     subtask = db.query(models.SubTask).filter(models.SubTask.id == subtask_id).first()
#     if not subtask:
#         raise HTTPException(404, "Subtask not found")

#     subtask.deleted = True
#     db.commit()
#     return {"message": "Subtask soft-deleted successfully"}

# @router.get("/tasks/{task_id}/subtasks")
# def get_task_subtasks(
#     task_id: int,
#     db: Session = Depends(get_db),
#     current_user = Depends(get_current_user)
# ):
#     if hasattr(current_user, "client_id"):
#         raise HTTPException(status_code=403, detail="Clients cannot view subtasks")

#     assignment = db.query(models.TaskAssignment).filter(
#         models.TaskAssignment.id == task_id
#     ).first()

#     if not assignment:
#         return []

#     stmt = models.task_assignment_subtasks.select().where(
#         models.task_assignment_subtasks.c.assignment_id == task_id
#     )
#     result = db.execute(stmt).fetchall()
#     subtask_ids = [row.subtask_id for row in result]

#     if not subtask_ids:
#         return []

#     subtasks = db.query(models.SubTask.subtask_name).filter(
#         models.SubTask.id.in_(subtask_ids),
#         models.SubTask.deleted == False
#     ).all()

#     return [
#     {
#         "id": s.id,
#         "subtask_name": s.subtask_name
#     }
#     for s in db.query(models.SubTask).filter(
#         models.SubTask.id.in_(subtask_ids),
#         models.SubTask.deleted == False
#     ).all()
#     ] 

@router.post("/subtasks", response_model=schemas.SubTaskOut, status_code=201)
def create_subtask(
    data: schemas.SubTaskCreate,
    db: Session = Depends(get_db),
    _current: models.User = Depends(require_permission("subtask_add"))
):
    subtask = models.SubTask(**data.model_dump())
    db.add(subtask)
    db.commit()
    db.refresh(subtask)
    return subtask


@router.get("/subtasks", response_model=List[schemas.SubTaskOut])
def get_subtasks(
    db: Session = Depends(get_db),
    _current: models.User = Depends(get_current_user)
):
    return db.query(models.SubTask)\
             .filter(models.SubTask.deleted == False)\
             .all()


@router.put("/subtasks/{subtask_id}", response_model=schemas.SubTaskOut)
def update_subtask(
    subtask_id: int,
    data: schemas.SubTaskUpdate,
    db: Session = Depends(get_db),
    _current: models.User = Depends(require_permission("subtask_edit"))
):
    subtask = db.query(models.SubTask).filter(
        models.SubTask.id == subtask_id,
        models.SubTask.deleted == False
    ).first()

    if not subtask:
        raise HTTPException(404, "Subtask not found")

    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(subtask, key, value)

    subtask.edited = True
    subtask.edit_count = (subtask.edit_count or 0) + 1
    db.commit()
    db.refresh(subtask)
    return subtask


@router.delete("/subtasks/{subtask_id}", response_model=dict)
def delete_subtask(
    subtask_id: int,
    db: Session = Depends(get_db),
    _current: models.User = Depends(require_permission("subtask_delete"))
):
    """Soft delete: the subtask is hidden from lists and new assignments, but the
    row stays so finished work and reports that used it keep their history."""
    subtask = db.query(models.SubTask).filter(
        models.SubTask.id == subtask_id,
        models.SubTask.deleted == False,  # noqa: E712
    ).first()
    if not subtask:
        raise HTTPException(404, "Subtask not found")
    subtask.deleted = True
    db.commit()
    return {"message": "Subtask deleted"}


# Optional: Get task subtasks with category
@router.get("/tasks/{task_id}/subtasks")
def get_task_subtasks(
    task_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    if hasattr(current_user, "client_id"):
        raise HTTPException(status_code=403, detail="Clients cannot view subtasks")

    assignment = access.assignments_query(db, current_user).filter(
        models.TaskAssignment.id == task_id
    ).first()

    if not assignment:
        return []

    stmt = models.task_assignment_subtasks.select().where(
        models.task_assignment_subtasks.c.assignment_id == task_id
    )
    result = db.execute(stmt).fetchall()
    subtask_ids = [row.subtask_id for row in result]

    if not subtask_ids:
        return []

    subtasks = db.query(models.SubTask).filter(
        models.SubTask.id.in_(subtask_ids),
        models.SubTask.deleted == False
    ).all()

    return [
        {
            "id": s.id,
            "subtask_name": s.subtask_name,
            "category": s.category,          # ✅ added
            "test_type": s.test_type
        }
        for s in subtasks
    ]

# ────────────────────────────────────────────────
# GET ALL ASSIGNED TASKS (for TaskManage dropdown)
# ────────────────────────────────────────────────
# @router.get("/tasks")

# def get_assigned_tasks(
#     db: Session = Depends(get_db),
#     current_user = Depends(get_current_user)
# ):
#     if hasattr(current_user, "client_id"):
#         raise HTTPException(status_code=403, detail="Clients cannot view task assignments")

#     assignments = db.query(models.TaskAssignment).all()

#     result = []

#     for a in assignments:
#         # 🔥 GET LATEST EXECUTION FOR THIS TASK
#         # execution = db.query(models.ProjectExecution)\
#         #     .filter(models.ProjectExecution.task_assignment_id == a.id)\
#         #     .order_by(models.ProjectExecution.execution_id.desc())\
#         #     .first()

#         result.append({
#             "id": a.id,
#             "project_id": a.project_id,
#             "engineer_id": a.engineer_id,
#             "engineer_name": a.engineer_name,
#             "test_rate": a.test_rate,
#             "return_mode": a.return_mode,
#             "return_address": a.return_address,
#             "return_contact": a.return_contact,
#             "return_mobile": a.return_mobile,
#             "return_email": a.return_email,

           
#             # "project_end_time": execution.project_end_time if execution else None
#         })

#     return result

# @router.get("/tasks")----2:41
# def get_assigned_tasks(
#     db: Session = Depends(get_db),
#     current_user = Depends(get_current_user)
# ):
#     if hasattr(current_user, "client_id"):
#         raise HTTPException(
#             status_code=403,
#             detail="Clients cannot view task assignments"
#         )

#     assignments = db.query(models.TaskAssignment).all()

#     result = []

#     for a in assignments:

#         # ✅ GET LATEST EXECUTION
#         execution = (
#             db.query(models.ProjectExecution)
#             .filter(models.ProjectExecution.task_assignment_id == a.id)
#             .order_by(models.ProjectExecution.execution_id.desc())
#             .first()
#         )

#         # ✅ CHECK COMPLETED
#         is_completed = False

#         if execution and execution.end_time:
#             is_completed = True

#         result.append({
#             "id": a.id,
#             "project_id": a.project_id,
#             "engineer_id": a.engineer_id,
#             "engineer_name": a.engineer_name,
#             "test_rate": a.test_rate,
#             "return_mode": a.return_mode,
#             "return_address": a.return_address,
#             "return_contact": a.return_contact,
#             "return_mobile": a.return_mobile,
#             "return_email": a.return_email,

#             # ✅ SEND THIS TO FRONTEND
#             "is_completed": is_completed
#         })

#     return result
@router.get("/tasks")
def get_assigned_tasks(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    if hasattr(current_user, "client_id"):
        raise HTTPException(
            status_code=403,
            detail="Clients cannot view task assignments"
        )

    assignments = access.assignments_query(db, current_user).all()

    # project type and customer name for each task (looked up once)
    projects = {p.project_id: p for p in db.query(models.Project).filter(
        models.Project.project_id.in_({a.project_id for a in assignments} or {""})).all()}
    clients = {c.client_id: c.client_name for c in db.query(models.Client).filter(
        models.Client.client_id.in_({p.client_id for p in projects.values()} or {0})).all()}
    subtask_names = {s.id: s.subtask_name for s in db.query(models.SubTask).all()}
    member_names = {u.id: u.name for u in db.query(models.User).filter(
        models.User.id.in_({a.member_id for a in assignments if a.member_id} or {0})).all()}

    result = []

    for a in assignments:
        proj = projects.get(a.project_id)
        prog = tl.progress(db, a)
        total_subtasks = prog["total_subtasks"]
        completed_subtasks = prog["completed_subtasks"]
        is_fully_completed = prog["is_completed"]

        # Get latest execution (for shift status)
        latest_execution = (
            db.query(models.ProjectExecution)
            .filter(models.ProjectExecution.task_assignment_id == a.id)
            .order_by(models.ProjectExecution.execution_id.desc())
            .first()
        )

        result.append({
            "id": a.id,
            "project_id": a.project_id,
            "stage": access.stage_of(a),
            "engineer_id": a.engineer_id,
            "engineer_name": a.engineer_name,
            "test_rate": a.test_rate,
            **tl.currency_fields(a),
            "return_mode": a.return_mode,
            "return_address": a.return_address,
            "return_contact": a.return_contact,
            "return_mobile": a.return_mobile,
            "return_email": a.return_email,

            # ✅ This is the key fix
            "is_completed": is_fully_completed,

            # Optional: helpful for frontend
            "total_subtasks": total_subtasks,
            "completed_subtasks": completed_subtasks,
            "has_active_shift": latest_execution is not None and latest_execution.end_time is None,
            "work_status": tl.work_status(db, a, prog),
            "completion_status": a.completion_status,
            "customer_deadline": tl.customer_deadline(db, a.project_id),
            "customer_deadline_was": tl.customer_deadline_was(db, a.project_id),
            "on_hold": tl.hold_for(db, a.project_id),   # deadline passed, work stopped
            "timer": tl.timer_info(a),
            "assigned_at": tl._iso(tl.assigned_at(db, a)),
            "project_type": proj.project_type if proj else None,
            "service": proj.service if proj else None,
            "client_name": clients.get(proj.client_id) if proj else None,
            "member_id": a.member_id,
            "member_name": member_names.get(a.member_id),
            "is_started": latest_execution is not None,
            **_reassign_info(db, a),
            # the subtasks given to this engineer, in order, and whether each is done
            "subtask_list": [
                {"id": sid, "name": subtask_names.get(sid, f"Subtask {sid}"), "done": sid in prog["done_ids"]}
                for sid in sorted(prog["ids"])
            ],
        })

    return result


@router.get("/dashboard-stats")
def dashboard_stats(week: int = 0, db: Session = Depends(get_db),
                    current_user=Depends(get_current_user)):
    """Charts for the dashboards: time worked per day and tasks assigned /
    completed per day, for one week (0 = this week, -1 = last week …).
    Admin sees every task, a member his own tasks, an engineer his own work."""
    if hasattr(current_user, "client_id"):
        raise HTTPException(status_code=403, detail="Not for customers")
    week = max(min(week, 0), -52)
    tasks = access.assignments_query(db, current_user).all()
    return tl.dashboard_week(db, tasks, week)
@router.get("/tasks/{task_id}")
def get_assigned_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    if hasattr(current_user, "client_id"):
        raise HTTPException(status_code=403, detail="Clients cannot view task details")

    task = access.assignments_query(db, current_user).filter(
        models.TaskAssignment.id == task_id
    ).first()

    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    # === FIXED: Get subtasks as plain strings ===
    stmt = models.task_assignment_subtasks.select().where(
        models.task_assignment_subtasks.c.assignment_id == task_id
    )
    result = db.execute(stmt).fetchall()
    subtask_ids = [row.subtask_id for row in result]

    subtasks_list = []
    if subtask_ids:
        subtasks = db.query(models.SubTask.subtask_name).filter(
            models.SubTask.id.in_(subtask_ids),
            models.SubTask.deleted == False
        ).all()
        subtasks_list = [s[0] for s in subtasks]   # This forces list of strings

    return {
        "id": task.id,
        "project_id": task.project_id,
        "stage": access.stage_of(task),
        "engineer_id": task.engineer_id,
        "engineer_name": task.engineer_name,
        "test_rate": task.test_rate,
        **tl.currency_fields(task),
        "return_mode": task.return_mode,
        "return_address": task.return_address,
        "return_contact": task.return_contact,
        "return_mobile": task.return_mobile,
        "return_email": task.return_email,
        "end_time": getattr(task, "end_time", None),
        "subtasks": subtasks_list                    # ← This must be List[str]
    }


# @router.get("/my-tasks")
# def get_my_tasks(db: Session = Depends(get_db), current_user = Depends(get_current_user)):
#     if not hasattr(current_user, "user_type") or current_user.user_type != "engineer":
#         raise HTTPException(status_code=403, detail="Only engineers can access")

#     tasks = db.query(models.TaskAssignment).filter(
#         models.TaskAssignment.engineer_id == current_user.id
#     ).all()

#     result = []
#     for task in tasks:

#         # ANY completed execution
#         completed = db.query(models.ProjectExecution).filter(
#             models.ProjectExecution.task_assignment_id == task.id,
#             models.ProjectExecution.end_time.isnot(None)
#         ).first()

#         # latest execution (for in-progress check)
#         latest = db.query(models.ProjectExecution)\
#             .filter(models.ProjectExecution.task_assignment_id == task.id)\
#             .order_by(models.ProjectExecution.execution_id.desc())\
#             .first()

#         result.append({
#             "id": task.id,
#             "project_id": task.project_id,
#             "engineer_name": task.engineer_name,
#             "test_rate": task.test_rate,
#             "return_mode": task.return_mode,
#             "end_time": completed.end_time if completed else None,
#             "is_completed": completed is not None,
#             "is_in_progress": latest is not None and latest.end_time is None
#         })

#     return result

# today 28/5/26-4:58
@router.get("/my-tasks")
def get_my_tasks(db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    if not hasattr(current_user, "user_type") or current_user.user_type != "engineer":
        raise HTTPException(status_code=403, detail="Only engineers can access")

    tasks = db.query(models.TaskAssignment).filter(
        models.TaskAssignment.engineer_id == current_user.id
    ).all()

    result = []
    for task in tasks:
        prog = tl.progress(db, task)
        total_subtasks = prog["total_subtasks"]
        completed_subtasks = prog["completed_subtasks"]
        is_fully_completed = prog["is_completed"]

        # Latest execution for in-progress check
        latest = db.query(models.ProjectExecution)\
            .filter(models.ProjectExecution.task_assignment_id == task.id)\
            .order_by(models.ProjectExecution.execution_id.desc())\
            .first()

        result.append({
            "id": task.id,
            "project_id": task.project_id,
            "engineer_name": task.engineer_name,
            "test_rate": task.test_rate,
            **tl.currency_fields(task),
            "return_mode": task.return_mode,
            "deadline": tl.customer_deadline(db, task.project_id),   # the customer's deadline
            "customer_deadline": tl.customer_deadline(db, task.project_id),
            "customer_deadline_was": tl.customer_deadline_was(db, task.project_id),
            "on_hold": tl.hold_for(db, task.project_id),   # deadline passed, work stopped
            "timer": tl.timer_info(task),
            "work_status": tl.work_status(db, task, prog),
            "completion_status": task.completion_status,
            "review_note": task.review_note,
            "total_subtasks": total_subtasks,
            "completed_subtasks": completed_subtasks,
            "stage": access.stage_of(task),
            "timeline_start": task.timeline_start,
            "timeline_end": task.timeline_end,
            "end_time": None,  # not meaningful at task level
            "is_completed": is_fully_completed,
            "is_in_progress": latest is not None and latest.end_time is None
        })

    return result

# # ====================== GET TASK 1 ======================

# @router.get("/tasks/{task_id}")
# def get_task(task_id: int, db: Session = Depends(get_db)):
#     task = db.query(models.TaskAssignment).filter_by(id=task_id).first()
#     if not task:
#         raise HTTPException(status_code=404, detail="Task not found")

#     latest = db.query(models.ProjectExecution)\
#         .filter(models.ProjectExecution.task_assignment_id == task_id)\
#         .order_by(models.ProjectExecution.execution_id.desc())\
#         .first()

#     return {
#         "id": task.id,
#         "project_id": task.project_id,
#         "engineer_name": task.engineer_name,
#         "is_completed": latest.project_end_time is not None if latest else False,
#         "is_accepted": latest.task_accepted_time is not None if latest else False,   # ← Important
#         "is_started": latest.project_start_time is not None if latest else False,
#     }
# ====================== Test Router Above is Correctly working  ======================
# ====================== GET TASK DETAILS (for PerformTask) ======================
@router.get("/tasks/{task_id}/perform")
def get_task_for_perform(
    task_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    task = access.get_assignment(db, current_user, task_id)

    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    execution = db.query(models.ProjectExecution)\
        .filter(models.ProjectExecution.task_assignment_id == task_id)\
        .order_by(models.ProjectExecution.execution_id.desc())\
        .first()

    is_started = execution is not None and execution.start_time is not None
    is_completed = execution is not None and execution.end_time is not None

    # subtasks
    stmt = models.task_assignment_subtasks.select().where(
        models.task_assignment_subtasks.c.assignment_id == task_id
    )
    result = db.execute(stmt).fetchall()
    subtask_ids = [row.subtask_id for row in result]

    subtasks_list = []
    if subtask_ids:
        subtasks = db.query(models.SubTask.subtask_name)\
            .filter(models.SubTask.id.in_(subtask_ids), models.SubTask.deleted == False)\
            .all()
        subtasks_list = [s[0] for s in subtasks]

    return {
        "id": task.id,
        "project_id": task.project_id,
        "stage": access.stage_of(task),
        "engineer_name": task.engineer_name,
        "is_started": is_started,
        "is_completed": is_completed,
        "subtasks": subtasks_list
    }
# TODAY 
# @router.post("/tasks/{task_id}/start")
# def start_project(
#     task_id: int,
#     db: Session = Depends(get_db),
#     current_user = Depends(get_current_user)
# ):
#     task = db.query(models.TaskAssignment).filter(
#         models.TaskAssignment.id == task_id
#     ).first()

#     if not task:
#         raise HTTPException(status_code=404, detail="Task not found")

#     existing = db.query(models.ProjectExecution).filter(
#         models.ProjectExecution.task_assignment_id == task_id,
#         models.ProjectExecution.end_time == None 
#     ).first()

#     if existing:
#         raise HTTPException(status_code=400, detail="Project already started")

#     execution = models.ProjectExecution(
#         task_assignment_id=task_id,
#         start_time=datetime.now()   
#     )

#     db.add(execution)
#     db.commit()
#     db.refresh(execution)

#     return {
#         "message": "Project started successfully",
#         "start_time": execution.start_time
#     }
# @router.post("/tasks/{task_id}/end")
# def end_project(
#     task_id: int,
#     db: Session = Depends(get_db),
#     current_user = Depends(get_current_user)
# ):
#     # Get active execution
#     execution = db.query(models.ProjectExecution).filter(
#         models.ProjectExecution.task_assignment_id == task_id,
#         models.ProjectExecution.end_time == None
#     ).order_by(models.ProjectExecution.execution_id.desc()).first()

#     if not execution:
#         raise HTTPException(status_code=400, detail="Project not started yet")

#     # End project
#     execution.end_time = datetime.now()

#     db.commit()
#     db.refresh(execution)

#     return {
#         "message": "Project ended successfully",
#         "end_time": execution.end_time
#     }


# @router.get("/tasks/{task_id}/subtask-logs")
# def get_subtask_logs(
#     task_id: int,
#     db: Session = Depends(get_db),
#     current_user = Depends(get_current_user)
# ):
#     # Get active execution
#     execution = db.query(models.ProjectExecution).filter(
#         models.ProjectExecution.task_assignment_id == task_id
#     ).order_by(models.ProjectExecution.execution_id.desc()).first()

#     if not execution:
#         return []

#     logs = db.query(models.ProjectSubtaskExecution)\
#         .join(models.SubTask, models.ProjectSubtaskExecution.subtask_id == models.SubTask.id)\
#         .filter(models.ProjectSubtaskExecution.execution_id == execution.execution_id)\
#         .all()

#     result = []
#     for log in logs:
#         result.append({
#             "subtask_name": log.subtask.subtask_name,
#             "start_time": log.subtask_start_time,
#             "end_time": log.subtask_end_time,
#             "remarks": log.remarks
#         })

#     return result


# today 
# ====================== START PROJECT (Allow Multiple Starts) ======================
# @router.post("/tasks/{task_id}/start")
# def start_project(
#     task_id: int,
#     db: Session = Depends(get_db),
#     current_user = Depends(get_current_user)
# ):
#     task = db.query(models.TaskAssignment).filter(
#         models.TaskAssignment.id == task_id
#     ).first()

#     if not task:
#         raise HTTPException(status_code=404, detail="Task not found")

#     # Allow multiple starts - just create new execution if needed
#     active_execution = db.query(models.ProjectExecution).filter(
#         models.ProjectExecution.task_assignment_id == task_id,
#         models.ProjectExecution.end_time == None
#     ).first()

#     if active_execution:
#         return {
#             "message": "Project is already started",
#             "execution_id": active_execution.execution_id
#         }

#     # Create new execution
#     execution = models.ProjectExecution(
#         task_assignment_id=task_id,
#         start_time=datetime.now()
#     )

#     db.add(execution)
#     db.commit()
#     db.refresh(execution)

#     return {
#         "message": "Project started successfully",
#         "start_time": execution.start_time,
#         "execution_id": execution.execution_id,
#         "accept_time": execution.accept_time
#     }


# # ====================== END PROJECT (Only if all subtasks completed) ======================
# @router.post("/tasks/{task_id}/end")
# def end_project(
#     task_id: int,
#     db: Session = Depends(get_db),
#     current_user = Depends(get_current_user)
# ):
#     # Get latest execution
#     execution = db.query(models.ProjectExecution).filter(
#         models.ProjectExecution.task_assignment_id == task_id
#     ).order_by(models.ProjectExecution.execution_id.desc()).first()

#     if not execution:
#         raise HTTPException(400, "Project has not been started yet")

#     if execution.end_time:
#         raise HTTPException(400, "Project is already ended")

#     # Check if all subtasks are completed
#     total_subtasks = db.query(models.task_assignment_subtasks).filter(
#         models.task_assignment_subtasks.c.assignment_id == task_id
#     ).count()

#     completed_subtasks = db.query(models.ProjectSubtaskExecution).filter(
#         models.ProjectSubtaskExecution.execution_id == execution.execution_id,
#         models.ProjectSubtaskExecution.subtask_end_time.isnot(None)
#     ).count()

#     if completed_subtasks < total_subtasks:
#         raise HTTPException(
#             status_code=400, 
#             detail="Cannot end project. All subtasks must be completed first."
#         )

#     # End the project
#     execution.end_time = datetime.now()
#     db.commit()
#     db.refresh(execution)

#     return {
#         "message": "Project ended successfully",
#         "end_time": execution.end_time
#     }

# # ====================== SUBTASK LOGS (for PerformTask History) ======================
# @router.get("/tasks/{task_id}/subtask-logs")
# def get_subtask_logs(
#     task_id: int,
#     db: Session = Depends(get_db),
#     current_user = Depends(get_current_user)
# ):
#     try:
#         # Get latest execution for this task
#         execution = db.query(models.ProjectExecution).filter(
#             models.ProjectExecution.task_assignment_id == task_id
#         ).order_by(models.ProjectExecution.execution_id.desc()).first()

#         if not execution:
#             return []

#         # Get all subtask logs for this execution
#         logs = db.query(
#             models.ProjectSubtaskExecution,
#             models.SubTask.subtask_name
#         ).join(
#             models.SubTask,
#             models.ProjectSubtaskExecution.subtask_id == models.SubTask.id
#         ).filter(
#             models.ProjectSubtaskExecution.execution_id == execution.execution_id
#         ).order_by(
#             models.ProjectSubtaskExecution.subtask_start_time.asc()
#         ).all()

#         result = []
#         for log, subtask_name in logs:
#             result.append({
#                 "subtask_name": subtask_name,
#                 "start_time": log.subtask_start_time,
#                 "end_time": log.subtask_end_time,
#                 "remarks": log.remarks
#             })

#         return result

#     except Exception as e:
#         print(f"❌ Error in get_subtask_logs: {str(e)}")
#         import traceback
#         traceback.print_exc()
#         return []   # Return empty list instead of crashing
    



# # ====================== START SUBTASK (only once per subtask) ======================
# @router.post("/tasks/{task_id}/subtask/start")
# def start_subtask(
#     task_id: int,
#     action: StartSubtask,
#     db: Session = Depends(get_db),
#     current_user=Depends(get_current_user)
# ):
#     # Find subtask_id using the subtask_name you are sending
#     subtask = db.query(models.SubTask).filter(
#         models.SubTask.subtask_name == action.subtask_name
#     ).first()

#     if not subtask:
#         raise HTTPException(status_code=404, detail="Subtask not found")

#     subtask_id = subtask.id

#     # Verify this subtask actually belongs to the task assignment
#     subtask_link = db.query(models.task_assignment_subtasks).filter(
#         models.task_assignment_subtasks.c.assignment_id == task_id,
#         models.task_assignment_subtasks.c.subtask_id == subtask_id
#     ).first()

#     if not subtask_link:
#         raise HTTPException(status_code=404, detail="Subtask not assigned to this task")

#     # Get latest active project execution
#     execution = db.query(models.ProjectExecution).filter(
#         models.ProjectExecution.task_assignment_id == task_id
#     ).order_by(models.ProjectExecution.execution_id.desc()).first()

#     if not execution:
#         raise HTTPException(status_code=400, detail="Project must be started first")

#     if execution.end_time:
#         raise HTTPException(status_code=400, detail="Project is already ended")

#     # Check if this subtask was already started in this execution
#     already_started = db.query(models.ProjectSubtaskExecution).filter(
#         models.ProjectSubtaskExecution.execution_id == execution.execution_id,
#         models.ProjectSubtaskExecution.subtask_id == subtask_id,
#         models.ProjectSubtaskExecution.subtask_start_time.isnot(None)
#     ).first()

#     if already_started:
#         raise HTTPException(status_code=400, detail="Subtask has already been started")

#     # Create new subtask execution record (start only once)
#     subtask_exec = models.ProjectSubtaskExecution(
#         execution_id=execution.execution_id,
#         subtask_id=subtask_id,
#         subtask_start_time=datetime.now(),
#         subtask_end_time=None,
#         remarks=None
#     )

#     db.add(subtask_exec)
#     db.commit()
#     db.refresh(subtask_exec)

#     return {
#         "message": "Subtask started successfully",
#         "subtask_execution_id": subtask_exec.subtask_execution_id,
#         "start_time": subtask_exec.subtask_start_time
#     }

# @router.post("/tasks/{task_id}/subtask/end")
# def end_subtask(
#     task_id: int,
#     action: EndSubtask,
#     db: Session = Depends(get_db),
#     current_user=Depends(get_current_user)
# ):
#     subtask_id = action.subtask_id

#     execution = db.query(models.ProjectExecution).filter(
#         models.ProjectExecution.task_assignment_id == task_id
#     ).order_by(models.ProjectExecution.execution_id.desc()).first()

#     if not execution or execution.end_time:
#         raise HTTPException(status_code=400, detail="Project is not active")

#     subtask_exec = db.query(models.ProjectSubtaskExecution).filter(
#         models.ProjectSubtaskExecution.execution_id == execution.execution_id,
#         models.ProjectSubtaskExecution.subtask_id == subtask_id,
#         models.ProjectSubtaskExecution.subtask_start_time.isnot(None),
#         models.ProjectSubtaskExecution.subtask_end_time.is_(None)
#     ).first()

#     if not subtask_exec:
#         already_ended = db.query(models.ProjectSubtaskExecution).filter(
#             models.ProjectSubtaskExecution.execution_id == execution.execution_id,
#             models.ProjectSubtaskExecution.subtask_id == subtask_id,
#             models.ProjectSubtaskExecution.subtask_end_time.isnot(None)
#         ).first()
        
#         if already_ended:
#             raise HTTPException(status_code=400, detail="Subtask has already been ended")
#         else:
#             raise HTTPException(status_code=400, detail="Subtask has not been started yet")

#     # ✅ FIX APPLIED HERE
#     subtask_exec.subtask_end_time = datetime.now()
#     subtask_exec.remarks = action.remarks   # ⭐ IMPORTANT LINE

#     db.commit()
#     db.refresh(subtask_exec)

#     return {
#         "message": "Subtask ended successfully",
#         "subtask_execution_id": subtask_exec.subtask_execution_id,
#         "end_time": subtask_exec.subtask_end_time,
#         "remarks": subtask_exec.remarks   # optional (good for debugging)
#     }


# # accept route 
# # ====================== ACCEPT TASK ======================
# # ====================== ACCEPT TASK ======================
# @router.post("/tasks/{task_id}/accept")
# def accept_task(
#     task_id: int,
#     db: Session = Depends(get_db),
#     current_user = Depends(get_current_user)
# ):
#     # Get the latest execution
#     execution = db.query(models.ProjectExecution).filter(
#         models.ProjectExecution.task_assignment_id == task_id
#     ).order_by(models.ProjectExecution.execution_id.desc()).first()

#     if not execution:
#         raise HTTPException(status_code=400, detail="Project has not been started yet")

#     if execution.end_time:
#         raise HTTPException(status_code=400, detail="Project is already ended")

#     # Check if already accepted
#     if execution.accept_time:
#         return {
#             "message": "Task already accepted",
#             "accept_time": execution.accept_time,
#             "execution_id": execution.execution_id
#         }

#     # Accept the task
#     execution.accept_time = datetime.now()
#     db.commit()
#     db.refresh(execution)

#     return {
#         "message": "Task accepted successfully",
#         "accept_time": execution.accept_time,
#         "execution_id": execution.execution_id
#     }


# ====================== START PROJECT (Manager - Multiple Starts Allowed) ======================
@router.post("/tasks/{task_id}/start")
def start_project(task_id: int, db: Session = Depends(get_db), current_user = Depends(get_current_user)):

    task = access.get_assignment(db, current_user, task_id, roles=(SUPERADMIN, MEMBER))
    tl.ensure_not_on_hold(db, task.project_id)            # deadline passed: on hold

    # The member must check the device-collection proof before work can start
    if access.stage_of(task) != "approved":
        raise HTTPException(400, "Device collection proof must be approved before the task can start.")

    # 🔥 CHECK IF PROJECT ALREADY COMPLETED (or waiting for the member's review)
    prog = tl.progress(db, task)
    if prog["is_completed"]:
        raise HTTPException(400, "❌ Project already completed. Cannot restart.")
    if task.completion_status in tl.IN_REVIEW:
        raise HTTPException(400, "The engineer has sent this task for review. Approve it or send it back first.")
    if prog["all_subtasks_done"]:
        raise HTTPException(400, "All subtasks are done. Waiting for the engineer to press 'I have completed'.")

# 🔥 PREVENT MULTIPLE ACTIVE EXECUTIONS
    active = db.query(models.ProjectExecution).filter(
        models.ProjectExecution.task_assignment_id == task_id,
        models.ProjectExecution.end_time.is_(None)
    ).first()

    if active:
        return {"message": "Already running", "execution_id": active.execution_id}

    # 🔥 NEW EXECUTION → ACCEPT REQUIRED AGAIN
    execution = models.ProjectExecution(
        task_assignment_id=task_id,
        start_time=datetime.now(),
        accept_time=None   # 🔥 FORCE RE-ACCEPT
    )

    db.add(execution)
    # The time limit counts only during a session: Start resumes it
    if tl.session_started(task):
        tl.log(db, task, "timer_resume", current_user, "session started")
    db.commit()
    db.refresh(execution)

    return {
        "message": "✅ Project started. Waiting for acceptance.",
        "execution_id": execution.execution_id,
        "start_time": execution.start_time
    }

@router.post("/tasks/{task_id}/accept")
def accept_task(task_id: int, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    task = access.get_assignment(db, current_user, task_id, roles=(ENGINEER,))
    tl.ensure_not_on_hold(db, task.project_id)            # deadline passed: on hold

    execution = db.query(models.ProjectExecution).filter(
        models.ProjectExecution.task_assignment_id == task_id,
        models.ProjectExecution.end_time.is_(None)
    ).first()

    if not execution:
        raise HTTPException(400, "Project not started")

    if execution.accept_time:
        return {"message": "Already accepted", "accept_time": execution.accept_time}

    execution.accept_time = datetime.now()
    db.commit()
    db.refresh(execution)

    return {
        "message": "Accepted",
        "accept_time": execution.accept_time
    }

@router.post("/tasks/{task_id}/subtask/start")
def start_subtask(
    task_id: int,
    action: StartSubtask,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    task = access.get_assignment(db, current_user, task_id, roles=(ENGINEER,))
    tl.ensure_not_on_hold(db, task.project_id)            # deadline passed: on hold
    # 🔹 Get active execution
    execution = db.query(models.ProjectExecution).filter(
        models.ProjectExecution.task_assignment_id == task_id,
        models.ProjectExecution.end_time.is_(None)
    ).first()

    if not execution:
        raise HTTPException(400, "No active shift. Ask manager to start.")

    if not execution.accept_time:
        raise HTTPException(400, "Please accept the task first")

    # 🔹 Get subtask: only one of THIS task's subtasks (by id, or by name)
    assigned = tl.assigned_subtask_ids(db, task_id)
    q = db.query(models.SubTask).filter(models.SubTask.id.in_(assigned or [0]))
    if action.subtask_id:
        q = q.filter(models.SubTask.id == action.subtask_id)
    else:
        q = q.filter(models.SubTask.subtask_name == action.subtask_name)
    subtask = q.order_by(models.SubTask.id).first()

    if not subtask:
        raise HTTPException(404, "Subtask not found")

    # 🔥 1. CHECK IF ALREADY COMPLETED (subtasks sent back for rework can be done again)
    task_row = db.query(models.TaskAssignment).filter(models.TaskAssignment.id == task_id).first()
    if task_row.completion_status in tl.IN_REVIEW:
        raise HTTPException(400, "This task is waiting for review")
    if subtask.id in tl.done_subtask_ids(db, task_row):
        raise HTTPException(400, "Subtask already completed")

    # 🔥 2. CHECK IF INCOMPLETE FROM OLD EXECUTION (RESUME)
    incomplete = db.query(models.ProjectSubtaskExecution).join(
        models.ProjectExecution,
        models.ProjectSubtaskExecution.execution_id == models.ProjectExecution.execution_id
    ).filter(
        models.ProjectExecution.task_assignment_id == task_id,
        models.ProjectSubtaskExecution.subtask_id == subtask.id,
        models.ProjectSubtaskExecution.subtask_end_time.is_(None)
    ).first()

    if incomplete:
        # 🔥 RESUME NEW ENTRY (NEW EXECUTION)
        subtask_exec = models.ProjectSubtaskExecution(
            execution_id=execution.execution_id,
            subtask_id=subtask.id,
            subtask_start_time=datetime.now(),
            remarks="Resumed from previous shift"
        )

        db.add(subtask_exec)
        db.commit()
        db.refresh(subtask_exec)

        return {
            "message": "Subtask resumed",
            "start_time": subtask_exec.subtask_start_time
        }

    # 🔹 3. NORMAL START
    subtask_exec = models.ProjectSubtaskExecution(
        execution_id=execution.execution_id,
        subtask_id=subtask.id,
        subtask_start_time=datetime.now()
    )

    db.add(subtask_exec)
    db.commit()
    db.refresh(subtask_exec)

    return {
        "message": "Subtask started",
        "start_time": subtask_exec.subtask_start_time
    }
@router.post("/tasks/{task_id}/subtask/end")
def end_subtask(
    task_id: int,
    action: EndSubtask,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    access.get_assignment(db, current_user, task_id, roles=(ENGINEER,))

    # 🔥 1. CHECK ACTIVE EXECUTION (MANDATORY)
    execution = db.query(models.ProjectExecution).filter(
        models.ProjectExecution.task_assignment_id == task_id,
        models.ProjectExecution.end_time.is_(None)
    ).first()

    if not execution:
        raise HTTPException(
            400,
            "❌ Project is not active. Please wait for restart."
        )

    # 🔥 2. FIND ACTIVE SUBTASK ACROSS ALL EXECUTIONS (FIX)
    subtask_exec = db.query(models.ProjectSubtaskExecution).join(
        models.ProjectExecution,
        models.ProjectSubtaskExecution.execution_id == models.ProjectExecution.execution_id
    ).filter(
        models.ProjectExecution.task_assignment_id == task_id,
        models.ProjectSubtaskExecution.subtask_id == action.subtask_id,
        models.ProjectSubtaskExecution.subtask_start_time.isnot(None),
        models.ProjectSubtaskExecution.subtask_end_time.is_(None)
    ).order_by(
        models.ProjectSubtaskExecution.subtask_start_time.desc()
    ).first()

    if not subtask_exec:
        raise HTTPException(
            400,
            "❌ No active subtask found (start or resume first)"
        )

    # 🔥 3. END SUBTASK
    subtask_exec.subtask_end_time = datetime.now()
    subtask_exec.remarks = action.remarks

    db.commit()
    db.refresh(subtask_exec)

    # 🔥 4. ALL SUBTASKS DONE? (the engineer then presses "I have completed")
    prog = tl.progress(db, db.query(models.TaskAssignment).filter(models.TaskAssignment.id == task_id).first())

    return {
        "message": "✅ Subtask ended",
        "is_project_completed": prog["is_completed"],
        "all_subtasks_done": prog["all_subtasks_done"],
    }
@router.post("/tasks/{task_id}/end")
def end_project(task_id: int, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    access.get_assignment(db, current_user, task_id)

    execution = db.query(models.ProjectExecution).filter(
        models.ProjectExecution.task_assignment_id == task_id,
        models.ProjectExecution.end_time.is_(None)
    ).first()

    if not execution:
        raise HTTPException(400, "No active execution")

    # 🔥 END CURRENT SHIFT
    execution.end_time = datetime.now()

    # 🔥 CHECK COMPLETION
    task_row = db.query(models.TaskAssignment).filter(models.TaskAssignment.id == task_id).first()
    # The session ended: the time limit pauses until the next Start
    if tl.session_ended(task_row):
        tl.log(db, task_row, "timer_pause", current_user, "session ended")
    prog = tl.progress(db, task_row)
    db.commit()

    if prog["is_completed"]:
        return {
            "message": "✅ Project fully completed",
            "is_completed": True
        }

    return {
        "message": "Shift ended → You can restart later",
        "is_completed": False
    }


# @router.get("/tasks/{task_id}/subtask-logs")
# def get_logs(task_id: int, db: Session = Depends(get_db)):

#     logs = db.query(
#         models.ProjectSubtaskExecution,
#         models.SubTask.subtask_name
#     ).join(
#         models.SubTask,
#         models.ProjectSubtaskExecution.subtask_id == models.SubTask.id
#     ).join(
#         models.ProjectExecution,
#         models.ProjectSubtaskExecution.execution_id == models.ProjectExecution.execution_id
#     ).filter(
#         models.ProjectExecution.task_assignment_id == task_id
#     ).order_by(
#         models.ProjectSubtaskExecution.subtask_start_time.asc()
#     ).all()

#     return [
#         {
#             "subtask_name": name,
#             "category": log.subtask.category if log.subtask else None,
#             "start_time": log.subtask_start_time,
#             "end_time": log.subtask_end_time,
#             "remarks": log.remarks
#         }
#         for log, name in logs
#     ]10
@router.get("/tasks/{task_id}/subtask-logs")
def get_logs(task_id: int, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    access.get_assignment(db, current_user, task_id)
    try:
        logs = db.query(
            models.ProjectSubtaskExecution,
            models.SubTask.subtask_name,
            models.SubTask.category,
            models.SubTask.test_type
        ).join(
            models.SubTask,
            models.ProjectSubtaskExecution.subtask_id == models.SubTask.id,
            isouter=True
        ).join(
            models.ProjectExecution,
            models.ProjectSubtaskExecution.execution_id == models.ProjectExecution.execution_id
        ).filter(
            models.ProjectExecution.task_assignment_id == task_id
        ).order_by(
            models.ProjectSubtaskExecution.subtask_start_time.asc()
        ).all()

        return [
            {
                "subtask_id": log.subtask_id,
                "subtask_name": subtask_name,
                "category": category,
                "test_type": test_type,
                "start_time": log.subtask_start_time.isoformat() if log.subtask_start_time else None,
                "end_time": log.subtask_end_time.isoformat() if log.subtask_end_time else None,
                "remarks": log.remarks,
                "duration_hours": round(
                    (log.subtask_end_time - log.subtask_start_time).total_seconds() / 3600, 4
                ) if log.subtask_start_time and log.subtask_end_time else None
            }
            for log, subtask_name, category, test_type in logs
        ]

    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Error fetching logs: {str(e)}")


@router.get("/tasks/{task_id}/status")
def get_status(task_id: int, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    access.get_assignment(db, current_user, task_id)

    execution = db.query(models.ProjectExecution).filter(
        models.ProjectExecution.task_assignment_id == task_id
    ).order_by(models.ProjectExecution.execution_id.desc()).first()

    if not execution:
        return {
            "is_started": False,
            "is_accepted": False,
            "is_completed": False,
            "execution_id": None
        }

    return {
        "is_started": execution.end_time is None,
        "is_accepted": execution.accept_time is not None,
        "accept_time": execution.accept_time,
        "execution_id": execution.execution_id
    }


@router.get("/projects/check/{project_id:path}")
def check_project_exists(project_id: str, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    project_id = project_id.strip()
    
    if not project_id:
        return {"exists": False}

    projects = access.projects_query(db, current_user).filter(
        models.Project.project_id == project_id
    ).all()

    if projects:
        project_list = []
        for p in projects:
            project_list.append({
                "id": p.id,
                "service": p.service,
                "project_id": p.project_id,
                "project_type": p.project_type,
                "country": p.country,
                "state": p.state,
                "city": p.city,
                "pickup_type": p.pickup_type,
                "contact_person": p.contact_person,
                "phone": p.phone,
                "address": p.address,
                "project_date": p.project_date.isoformat() if p.project_date else None,
                "start_date": p.start_date.isoformat() if p.start_date else None,
                "deadline": p.deadline.isoformat() if p.deadline else None,
                "other_description": p.other_description,
                "description": p.description,
                "attachments": p.attachments,        # ← Must be real value from DB
            })
        
        return {"exists": True, "projects": project_list}

    return {"exists": False}
# ====================== FULL UNASSIGNED PROJECTS (ALL COLUMNS) ======================

# client 
@router.get("/unassigned")
def get_unassigned_projects(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """Returns unassigned projects this person may see"""
    access.require_role(current_user, SUPERADMIN, MEMBER)
    all_projects = access.projects_query(db, current_user).all()
    clients = {c.client_id: c.client_name for c in db.query(models.Client).all()}

    unassigned = []
    for p in all_projects:
        # Check if already assigned
        assigned = db.query(models.TaskAssignment).filter(
            models.TaskAssignment.project_id == p.project_id
        ).first()

        if not assigned:
            unassigned.append({
                "id": p.id,
                "service": getattr(p, "service", None),
                "project_id": p.project_id,
                "project_type": p.project_type,
                "country": getattr(p, "country", None),
                "state": getattr(p, "state", None),
                "city": getattr(p, "city", None),
                "no_of_days": getattr(p, "no_of_days", None),
                "deadline": p.deadline,
                "client_id": getattr(p, "client_id", None),
                "client_name": clients.get(getattr(p, "client_id", None)),
                "pickup_type": getattr(p, "pickup_type", None),
                "contact_person": getattr(p, "contact_person", None),
                "phone": getattr(p, "phone", None),
                "address": getattr(p, "address", None),
                "project_date": p.project_date,
                "start_date": p.start_date,
                "description": getattr(p, "description", None),
                "attachments": getattr(p, "attachments", None),
                "other_description": getattr(p, "other_description", None),
            })

    return unassigned


# ====================== FULL ASSIGNED TASKS (ALL COLUMNS) ======================
def _reassign_info(db, a):
    ids = tl.assigned_subtask_ids(db, a.id)
    done = tl.done_subtask_ids(db, a) & set(ids)
    finished = a.completion_status in tl.IN_REVIEW + (tl.ACCEPTED,) or (bool(ids) and len(done) >= len(ids))
    begun = tl.subtask_begun(db, a.id)
    # Only a task that has not started (no subtask begun) can go to another engineer
    return {"subtask_count": len(ids), "done_count": len(done), "subtask_begun": begun,
            "completion_status": a.completion_status, "can_reassign": not finished and not begun}


@router.get("/task-assignments")
def get_assigned_tasks(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """Returns ALL assigned tasks with FULL details from task_assignments table"""
    if hasattr(current_user, "client_id"):
        raise HTTPException(status_code=403, detail="Clients cannot view assigned tasks")

    assignments = access.assignments_query(db, current_user).all()
    clients = {c.client_id: c.client_name for c in db.query(models.Client).all()}
    project_client = {p.project_id: p.client_id for p in db.query(models.Project.project_id, models.Project.client_id).filter(
        models.Project.project_id.in_({a.project_id for a in assignments}))} if assignments else {}

    result = []
    for a in assignments:
        result.append({
            "id": a.id,
            "project_id": a.project_id,
            "client_name": clients.get(project_client.get(a.project_id)),
            "member_id": a.member_id,
            "stage": access.stage_of(a),
            **_reassign_info(db, a),
            "engineer_id": a.engineer_id,
            "engineer_name": a.engineer_name,
            "test_rate": a.test_rate,
            **tl.currency_fields(a),
            "return_mode": a.return_mode,
            "return_address": a.return_address,
            "return_contact": a.return_contact,
            "return_mobile": a.return_mobile,
            "return_email": a.return_email,
            "additional_attachments": getattr(a, "additional_attachments", None),
            "additional_notes": getattr(a, "additional_notes", None),
            "assigned_at": tl._iso(tl.assigned_at(db, a)),
            "test_type": getattr(a, "test_type", None),
        })

    return result


# ====================== NEW API FOR TASK MANAGE LIST (Add at the very end) ======================
@router.get("/tasks/manage")
def get_task_manage_list(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """Returns tasks categorized as Not Started, In Progress, Completed"""
    if hasattr(current_user, "client_id"):
        raise HTTPException(status_code=403, detail="Clients cannot view task management")

    assignments = access.assignments_query(db, current_user).all()

    not_started = []
    in_progress = []
    completed = []

    for task in assignments:
        # Get all subtasks linked to this task
        links = db.query(models.task_assignment_subtasks).filter(
            models.task_assignment_subtasks.c.assignment_id == task.id
        ).all()
        subtask_ids = [link.subtask_id for link in links]

        if not subtask_ids:
            # No subtasks → Not Started
            not_started.append({
                "id": task.id,
                "project_id": task.project_id,
                "stage": access.stage_of(task),
                "engineer_name": task.engineer_name,
                "test_rate": task.test_rate,
                **tl.currency_fields(task),
                "return_mode": task.return_mode,
                "assigned_at": getattr(task, "assigned_at", None),
            })
            continue

        # Progress of THIS task only (older code counted other tasks' subtasks too)
        prog = tl.progress(db, task)
        total_subtasks = prog["total_subtasks"]
        completed_subtasks = prog["completed_subtasks"]

        # Main execution record
        execution = db.query(models.ProjectExecution).filter(
            models.ProjectExecution.task_assignment_id == task.id
        ).order_by(models.ProjectExecution.execution_id.desc()).first()

        task_data = {
            "id": task.id,
            "project_id": task.project_id,
            "stage": access.stage_of(task),
            "engineer_name": task.engineer_name,
            "test_rate": task.test_rate,
            **tl.currency_fields(task),
            "return_mode": task.return_mode,
            "assigned_at": getattr(task, "assigned_at", None),
        }

        task_data["work_status"] = tl.work_status(db, task, prog)
        task_data["timer"] = tl.timer_info(task)
        task_data["customer_deadline"] = tl.customer_deadline(db, task.project_id)
        task_data["customer_deadline_was"] = tl.customer_deadline_was(db, task.project_id)
        task_data["on_hold"] = tl.hold_for(db, task.project_id)

        # Completed only when the member accepted it (older tasks: all subtasks done)
        if prog["is_completed"]:
            completed.append(task_data)
        elif completed_subtasks > 0 or (execution and execution.start_time):
            in_progress.append(task_data)
        else:
            not_started.append(task_data)

    return {
        "not_started": not_started,
        "in_progress": in_progress,
        "completed": completed
    }


# @router.get("/tasks/{task_id}/report")
# def get_task_report(
#     task_id: int,
#     db: Session = Depends(get_db),
#     current_user = Depends(get_current_user)
# ):
#     try:
#         if hasattr(current_user, "client_id"):
#             raise HTTPException(status_code=403, detail="Clients cannot view reports")

#         # 1. Basic Task
#         task = db.query(models.TaskAssignment).filter(
#             models.TaskAssignment.id == task_id
#         ).first()

#         if not task:
#             raise HTTPException(status_code=404, detail="Task not found")

#         # 2. Project Info
#         project = db.query(models.Project).filter(
#         models.Project.project_id == task.project_id
# ).first()

#         # 3. Client Info
#         client = None
#         if project and getattr(project, 'client_id', None):
#             client = db.query(models.Client).filter(
#                 models.Client.client_id == project.client_id
#             ).first()

#         # 4. Executions + Subtasks
#         executions = db.query(models.ProjectExecution).filter(
#             models.ProjectExecution.task_assignment_id == task_id
#         ).order_by(models.ProjectExecution.execution_id.asc()).all()

#         execution_ids = [e.execution_id for e in executions]
#         subtask_execs = db.query(models.ProjectSubtaskExecution).filter(
#             models.ProjectSubtaskExecution.execution_id.in_(execution_ids)
#         ).all() if execution_ids else []

#         # Subtask names
#         subtask_ids = [se.subtask_id for se in subtask_execs if getattr(se, 'subtask_id', None)]
#         subtask_dict = {}
#         if subtask_ids:
#             subtasks = db.query(models.SubTask).filter(
#                 models.SubTask.id.in_(subtask_ids)
#             ).all()
#             subtask_dict = {s.id: s.subtask_name for s in subtasks}

#         # Build report
#         subtasks_report = []
#         total_hours = 0.0

#         for se in subtask_execs:
#             duration_hours = None
#             if se.subtask_start_time and se.subtask_end_time:
#                 delta = se.subtask_end_time - se.subtask_start_time
#                 duration_hours = round(delta.total_seconds() / 3600, 4)
#                 total_hours += duration_hours

#             subtasks_report.append({
#                 "subtask_id": se.subtask_id,
#                 "subtask_name": subtask_dict.get(se.subtask_id, "Unknown Subtask"),
#                 "start_time": se.subtask_start_time.isoformat() if se.subtask_start_time else None,
#                 "end_time": se.subtask_end_time.isoformat() if se.subtask_end_time else None,
#                 "duration_hours": duration_hours,
#                 "remarks": se.remarks
#             })

#         overall_start = min((e.start_time for e in executions if e.start_time), default=None)
#         overall_end = max((e.end_time for e in executions if e.end_time), default=None)

#         total_amount_inr = round(total_hours * (getattr(task, 'test_rate', 0) or 0), 2)
#         total_amount_usd = round(total_amount_inr / 83.5, 2)

#         return {
#             "task_id": task.id,
#             "project_id": task.project_id,
#             "project_name": f"Project {task.project_id}",
#             "service_id": getattr(project, 'service', None) if project else None,

#             "project_start": getattr(project, 'project_date', None),
#             "overall_start_time": overall_start.isoformat() if overall_start else None,
#             "overall_end_time": overall_end.isoformat() if overall_end else None,
#             "deadline": getattr(project, 'deadline', None),

#             "client_name": getattr(client, 'client_name', None) if client else None,
#             "client_code": getattr(client, 'client_code', None) if client else None,
#             "username": getattr(client, 'username', None) if client else None,
#             "city": getattr(client, 'city', None) if client else None,
#             "state": getattr(client, 'state', None) if client else None,

#             "engineer_name": task.engineer_name,
#             "test_rate": getattr(task, 'test_rate', None),

#             "total_working_hours": round(total_hours, 4),
#             "total_amount": total_amount_inr,
#             "total_amount_usd": total_amount_usd,

#             "subtasks": subtasks_report,
#         }

#     except Exception as e:
#         import traceback
#         traceback.print_exc()
#         raise HTTPException(status_code=500, detail=f"Server Error: {str(e)}")


@router.get("/tasks/{task_id}/report")
def get_task_report(
    task_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    try:
        if hasattr(current_user, "client_id"):
            raise HTTPException(status_code=403, detail="Clients cannot view reports")

        task = access.assignments_query(db, current_user).filter(
            models.TaskAssignment.id == task_id
        ).first()
        if not task:
            raise HTTPException(status_code=404, detail="Task not found")

        project = db.query(models.Project).filter(
            models.Project.project_id == task.project_id
        ).first()

        client = None
        if project and project.client_id:
            client = db.query(models.Client).filter(
                models.Client.client_id == project.client_id
            ).first()

        # Executions & Subtasks (Optimized with JOIN)
        executions = db.query(models.ProjectExecution).filter(
            models.ProjectExecution.task_assignment_id == task_id
        ).order_by(models.ProjectExecution.execution_id.asc()).all()

        subtask_execs = []
        if executions:
            execution_ids = [e.execution_id for e in executions]
            subtask_execs = db.query(
                models.ProjectSubtaskExecution,
                models.SubTask.subtask_name
            ).join(
                models.SubTask,
                models.ProjectSubtaskExecution.subtask_id == models.SubTask.id,
                isouter=True
            ).filter(
                models.ProjectSubtaskExecution.execution_id.in_(execution_ids)
            ).all()

        # Calculate total hours
        total_hours = 0.0
        subtasks_report = []

        for se, subtask_name in subtask_execs:
            duration_hours = None
            if se.subtask_start_time and se.subtask_end_time:
                delta = se.subtask_end_time - se.subtask_start_time
                duration_hours = round(delta.total_seconds() / 3600, 4)
                total_hours += duration_hours

            subtasks_report.append({
                "subtask_id": se.subtask_id,
                "subtask_name": subtask_name or "Unknown Subtask",
                "start_time": se.subtask_start_time.isoformat() if se.subtask_start_time else None,
                "end_time": se.subtask_end_time.isoformat() if se.subtask_end_time else None,
                "duration_hours": duration_hours,
                "remarks": getattr(se, 'remarks', None)
            })

        overall_start = min((e.start_time for e in executions if e.start_time), default=None)
        overall_end = max((e.end_time for e in executions if e.end_time), default=None)

        # ==================== BILLING: 8-hour day ====================
        # days = hours / 8 (6 h = 0.75 day); amount = days x the engineer's daily rate
        rate_per_day = getattr(task, 'test_rate', 0) or 0
        total_billed_days = tl.billed_days(total_hours)
        total_amount = tl.amount(total_hours, rate_per_day)

        return {
            **tl.currency_fields(task),          # USD (tasks from before USD: their old currency)
            "task_id": task.id,
            "project_id": task.project_id,
            "project_name": task.project_id,   # the project title
            "client_name": getattr(client, 'client_name', None),
            "engineer_name": task.engineer_name,
            "test_rate": rate_per_day,                    # Daily rate
            "total_working_hours": round(total_hours, 4),
            "total_billed_days": total_billed_days,
            "total_amount": total_amount,
            "overall_start_time": overall_start.isoformat() if overall_start else None,
            "overall_end_time": overall_end.isoformat() if overall_end else None,
            "subtasks": subtasks_report,
            "subtasks_count": len(subtasks_report)
        }

    except HTTPException:
        raise
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Server Error: {str(e)}")
    
# ==================== SIMPLE CLIENT REPORT ENDPOINT ====================
@router.get("/client-projects/{project_id:path}/report")
def get_client_project_report(
    project_id: str,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    # The customer sees only which subtasks were done and the remarks:
    # no times, hours, rates or amounts.
    try:
        if not hasattr(current_user, "client_id") or not current_user.client_id:
            raise HTTPException(status_code=403, detail="Client access only")

        project = db.query(models.Project).filter(
            models.Project.project_id == project_id,
            models.Project.client_id == current_user.client_id
        ).first()

        if not project:
            raise HTTPException(status_code=404, detail=f"Project '{project_id}' not found or access denied")

        tasks = db.query(models.TaskAssignment).filter(
            models.TaskAssignment.project_id == project_id
        ).all()
        is_assigned = len(tasks) > 0

        all_subtasks = []
        execs = db.query(models.ProjectExecution).filter(
            models.ProjectExecution.task_assignment_id.in_([t.id for t in tasks] or [0])
        ).all()
        exec_task = {e.execution_id: e.task_assignment_id for e in execs if getattr(e, "execution_id", None)}
        execution_ids = list(exec_task)
        if execution_ids:
            rows = db.query(
                models.ProjectSubtaskExecution, models.SubTask.subtask_name
            ).join(
                models.SubTask,
                models.ProjectSubtaskExecution.subtask_id == models.SubTask.id,
                isouter=True
            ).filter(
                models.ProjectSubtaskExecution.execution_id.in_(execution_ids)
            ).order_by(models.ProjectSubtaskExecution.subtask_start_time).all()
            for se, subtask_name in rows:
                all_subtasks.append({
                    "subtask_name": subtask_name or "Untitled",
                    "done": se.subtask_end_time is not None,
                    "remarks": getattr(se, "remarks", None),
                    "task_id": exec_task.get(se.execution_id),
                })
        # one engineer's work stays together, so its documents can sit beside it
        order = {t.id: i for i, t in enumerate(sorted(tasks, key=lambda x: x.id))}
        all_subtasks.sort(key=lambda r: order.get(r["task_id"], 10**6))

        work = _approved_work(db, {project.project_id: tasks}).get(
            project.project_id, {"remarks": [], "documents": []})
        # per task, only after the final approval: engineer's remark and files
        from routes.workflow_routes import task_documents
        approved = [t for t in tasks if t.completion_status == tl.ACCEPTED]
        docs = task_documents(db, [t.id for t in approved])
        task_work = {str(t.id): {
            "remark": t.completion_note,
            "documents": [{k: d[k] for k in ("id", "name", "type", "size_bytes", "uploaded_at", "url")}
                          for d in docs.get(t.id, [])],
        } for t in approved}
        return {
            "task_work": task_work,
            "engineer_remarks": work["remarks"],     # only after the final approval
            "documents": work["documents"],
            "project_id": project.project_id,
            "project_name": project.project_id,   # the project title
            "project_type": getattr(project, "project_type", None),
            "service": getattr(project, "service", None),
            "is_assigned": is_assigned,
            "assigned_to_engineer": "Tionix team" if is_assigned else None,
            "subtasks": all_subtasks,
            "subtasks_count": len(all_subtasks),
            "message": None if is_assigned else "This project has not been assigned to any engineer yet."
        }

    except HTTPException:
        raise
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail="Server error")