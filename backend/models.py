from datetime import datetime

from sqlalchemy import (
    Column,
    Integer,
    String,
    DateTime,
    ForeignKey,
    Boolean,
    Numeric,
    Table,
    Text,
    Float,
    Date,
    func
)

from sqlalchemy.orm import relationship

from database import Base

class Department(Base):
    __tablename__ = "Department"

    dept_id = Column(Integer, primary_key=True, index=True)

    department_name = Column(String)
    description = Column(String)

    deleted = Column(Boolean, default=False)

    edited = Column(Boolean, default=False)
    edit_count = Column(Integer, default=0)

class City(Base):
    __tablename__ = "City"
    __table_args__ = {"extend_existing": True}

    city_id = Column(Integer, primary_key=True, autoincrement=True)
    city_name = Column(String)
    state_name = Column(String)
    country_name = Column(String)

    deleted = Column(Boolean, default=False)

    edited = Column(Boolean, default=False)
    edit_count = Column(Integer, default=0)

class Location(Base):
    __tablename__ = "Location"

    loc_id = Column(Integer, primary_key=True, index=True)

    location_name = Column(String)
    description = Column(String)

    deleted = Column(Boolean, default=False)

    edited = Column(Boolean, default=False)
    edit_count = Column(Integer, default=0)
# models.py – add this class

# class Admin(Base):
#     __tablename__ = "Admin"
#     __table_args__ = {"extend_existing": True}

#     admin_id  = Column(Integer, primary_key=True, autoincrement=True)  # surrogate PK, IDENTITY
#     username  = Column(String(100), nullable=True, index=True)         # login field
#     password  = Column(String(255), nullable=True)


class Organization(Base):
    """A company that does the work for the Super Admin (Tionix first, more later)."""
    __tablename__ = "organizations"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(150), unique=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String, unique=True, nullable=False)
    password = Column(String)

    name = Column(String, nullable=False)
    email = Column(String)
    mobile_number = Column(String)
    user_type = Column(String, default="user")

    ft_test_rate_per_day = Column(Float, nullable=True)
    retest_rate_per_day = Column(Float, nullable=True)
    rate_currency = Column(String(10), nullable=True)          # USD (older rates: INR, CNY ...)
    rate_currency_symbol = Column(String(10), nullable=True)   # $

    is_active = Column(Boolean, default=True)

    deleted = Column(Boolean, default=False)

    edited = Column(Boolean, default=False)
    edit_count = Column(Integer, default=0)

    # Hierarchy: user_type is superadmin | member | engineer
    # (older rows may still say "admin" = superadmin, "user" = member)
    organization_id = Column(Integer, ForeignKey("organizations.id"), nullable=True)
    manager_id = Column(Integer, ForeignKey("users.id"), nullable=True)  # engineer -> their Tionix member

    # Sign-up: active | pending | rejected  (NULL = active, for older rows)
    status = Column(String(20), default="active")
    country = Column(String(100), nullable=True)
    city = Column(String(100), nullable=True)
    skills = Column(String(255), nullable=True)
    id_proof_file = Column(String(255), nullable=True)
    photo_file = Column(String(255), nullable=True)
    resume_file = Column(String(255), nullable=True)   # engineer sign-up: CV (PDF / Word)
    language = Column(String(10), default="en")
    created_at = Column(DateTime, default=datetime.utcnow)
  

# class Client(Base):
#     __tablename__ = "Client"
#     __table_args__ = {"extend_existing": True}

#     client_id   = Column(Integer, primary_key=True, autoincrement=True)
#     client_code = Column(String(50), nullable=False, unique=True)
#     client_name = Column(String(150), nullable=False)

#     username    = Column(String(100), nullable=False, unique=True, index=True)
#     password    = Column(String(255), nullable=False)

#     address     = Column(String(255), nullable=True)
#     pincode     = Column(String(20), nullable=True)
#     city        = Column(String(100), nullable=True)
#     state       = Column(String(100), nullable=True)
#     country     = Column(String(100), nullable=True)

class Project(Base):
    __tablename__ = "projects"

    id = Column(Integer, primary_key=True, index=True)
    
    project_id = Column(String(100), index=True)                    # No longer unique
    service = Column(String(100), unique=True, index=True)         # ← Now UNIQUE

    project_type = Column(String(50))
    other_description = Column(Text, nullable=True)                # ← Added

    project_date = Column(Date)
    start_date = Column(Date)
    deadline = Column(Date, nullable=True)

    country = Column(String(100))
    state = Column(String(100))
    city = Column(String(100))
    
    no_of_days = Column(Integer, default=1, nullable=False)
    client_id = Column(Integer, ForeignKey("Client.client_id"), nullable=False)
    
    description = Column(Text, nullable=True)
    attachments = Column(Text, nullable=True)          # Changed to Text for multiple paths

    pickup_type = Column(String(20))
    contact_person = Column(String(100))
    phone = Column(String(20))
    address = Column(Text)

    pickup_type = Column(String)
    contact_person = Column(String)
    phone = Column(String)
    address = Column(String)
    total_days_assigned = Column(Integer, nullable=True)

    # The Tionix member the Super Admin gave this project to
    member_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    member_assigned_at = Column(DateTime, nullable=True)

    # Set when the Super Admin created the project for a customer
    created_by_admin = Column(Boolean, nullable=True, default=False)
    created_by_user_id = Column(Integer, ForeignKey("users.id"), nullable=True)

    # Set when the customer moved the deadline later: the first deadline and when
    deadline_original = Column(Date, nullable=True)
    deadline_extended_at = Column(DateTime, nullable=True)

    # Super Admin setting: when the deadline passes, the work stops until the
    # customer or the Super Admin sets a later deadline (see task_logic.hold_state)
    hold_on_deadline = Column(Boolean, nullable=False, default=False, server_default="false")
    # when the hold emails went out (cleared when the project is released)
    on_hold_since = Column(DateTime, nullable=True)

class ClientContactPerson(Base):
    __tablename__ = "ClientContactPerson"

    contact_id  = Column(Integer, primary_key=True, autoincrement=True)
    client_id   = Column(Integer, ForeignKey("Client.client_id", ondelete="CASCADE"))
    person_name = Column(String(150))
    mobile_no   = Column(String(20))
    email_id    = Column(String(150))

    client = relationship(
        "Client",
        back_populates="contacts"
        
    )
       

class Client(Base):
    __tablename__ = "Client"
    __table_args__ = {"extend_existing": True}

    client_id   = Column(Integer, primary_key=True, autoincrement=True)
    client_code = Column(String(50), nullable=False, unique=True)
    client_name = Column(String(150), nullable=False)

    username    = Column(String(100), nullable=False, unique=True, index=True)
    password    = Column(String(255), nullable=False)

    address     = Column(String(255), nullable=True)
    pincode     = Column(String(20), nullable=True)
    city        = Column(String(100), nullable=True)
    state       = Column(String(100), nullable=True)
    country     = Column(String(100), nullable=True)

    deleted = Column(Boolean, default=False)

    edited = Column(Boolean, default=False)
    edit_count = Column(Integer, default=0)

    # Sign-up: active | pending | rejected  (NULL = active, for older rows)
    status = Column(String(20), default="active")
    email = Column(String(150), nullable=True)
    mobile = Column(String(30), nullable=True)
    language = Column(String(10), default="en")
    created_at = Column(DateTime, default=datetime.utcnow)
    created_by = Column(Integer, ForeignKey("users.id"), nullable=True)   # who added this customer


    contacts = relationship(
        "ClientContactPerson",
        back_populates="client",
        cascade="all, delete-orphan"
    )
    
# ====================== JUNCTION TABLE ======================
task_assignment_subtasks = Table(
    "task_assignment_subtasks",
    Base.metadata,
    Column("assignment_id", Integer, ForeignKey("task_assignments.id", ondelete="CASCADE"), primary_key=True),
    Column("subtask_id", Integer, ForeignKey("subtasks.id"), primary_key=True),
    Column("assigned_at", DateTime, default=func.now())
)


# ====================== TASK ASSIGNMENT MODEL (SIMPLIFIED) ======================
class TaskAssignment(Base):
    __tablename__ = "task_assignments"

    id = Column(Integer, primary_key=True, index=True)

    project_id = Column(String, nullable=False)
    engineer_id = Column(Integer, ForeignKey("users.id"))
    engineer_name = Column(String)
    test_rate = Column(Float)

    return_mode = Column(String)
    return_address = Column(String, nullable=True)
    return_contact = Column(String, nullable=True)
    return_mobile = Column(String, nullable=True)
    return_email = Column(String, nullable=True)
    additional_notes = Column(Text, nullable=True)           # For EditorJS JSON
    additional_attachments = Column(String, nullable=True)   # Comma-separated filenames

    # Hierarchy and device-collection workflow
    member_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    # collection -> proof_submitted -> approved   (or proof_rejected -> proof_submitted again)
    # NULL = older assignment, treated as approved
    stage = Column(String(30), default="collection")
    timeline_start = Column(DateTime, nullable=True)
    timeline_end = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Member's timer for the engineer (times in UTC)
    timer_status = Column(String(20), nullable=True)        # running | paused | done (None = no timer)
    timer_remaining_s = Column(Integer, nullable=True)     # seconds left while paused / when done

    # Engineer says "I have completed" -> member accepts or sends back for rework
    completion_status = Column(String(20), nullable=True)  # submitted | accepted | rework
    completion_note = Column(Text, nullable=True)          # engineer's note when submitting
    completed_at = Column(DateTime, nullable=True)
    review_note = Column(Text, nullable=True)              # member's note (reason for rework)
    reviewed_at = Column(DateTime, nullable=True)
    rework_since = Column(DateTime, nullable=True)         # local time the rework started
    rework_subtask_ids = Column(String(500), nullable=True)  # comma separated subtask ids to redo
    # Two-level approval of the engineer's "I have completed":
    # stage 1 Tionix member, stage 2 Super Admin. Completed only after both.
    # currency of test_rate: USD (tasks from before USD keep their old one)
    rate_currency = Column(String(10), nullable=True)
    rate_currency_symbol = Column(String(10), nullable=True)
    member_review = Column(String(20), nullable=True)      # pending | approved | rejected
    member_reviewed_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    member_reviewed_at = Column(DateTime, nullable=True)
    member_review_note = Column(Text, nullable=True)
    admin_review = Column(String(20), nullable=True)       # pending | approved | rejected
    admin_reviewed_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    admin_reviewed_at = Column(DateTime, nullable=True)
    admin_review_note = Column(Text, nullable=True)
    # No test_type, created_at, updated_at here
    subtasks = relationship(
        "SubTask",
        secondary=task_assignment_subtasks,
        back_populates="assignments"
    )


# ====================== SUBTASK MODEL ======================
class SubTask(Base):
    __tablename__ = "subtasks"

    id = Column(Integer, primary_key=True, index=True)
    test_type = Column(String(50))
    subtask_name = Column(String(255))

    deleted = Column(Boolean, default=False)
    edited = Column(Boolean, default=False)
    edit_count = Column(Integer, default=0)
    category = Column(String(50), default="mobile testing", nullable=False)
    
    # Relationship (back reference)
    assignments = relationship(
        "TaskAssignment",
        secondary=task_assignment_subtasks,
        back_populates="subtasks"
    )

class TestingTask(Base):

    __tablename__ = "testing_tasks"

    id = Column(Integer, primary_key=True, index=True)

    session_id = Column(Integer, ForeignKey("testing_sessions.id"))

    start_time = Column(DateTime)

    end_time = Column(DateTime)

    remark = Column(String)

    created_at = Column(DateTime, default=datetime.utcnow)

class TestingSession(Base):

    __tablename__ = "testing_sessions"

    id = Column(Integer, primary_key=True, index=True)

    assignment_id = Column(Integer, ForeignKey("task_assignments.id"))

    start_time = Column(DateTime)

    end_time = Column(DateTime)

    created_at = Column(DateTime, default=datetime.utcnow)

class Permission(Base):
    __tablename__ = "permissions"

    id = Column(Integer,primary_key=True,index=True)
    module = Column(String)
    action = Column(String)
    code = Column(String,unique=True)

class UserPermission(Base):
    __tablename__ = "user_permissions"

    id = Column(Integer,primary_key=True,index=True)
    user_id = Column(Integer,ForeignKey("users.id"))
    permission_code = Column(String)



class ProjectExecution(Base):
    __tablename__ = "project_execution"

    execution_id = Column(Integer, primary_key=True, index=True)
    task_assignment_id = Column(Integer, ForeignKey("task_assignments.id"))

    start_time = Column(DateTime, nullable=False)   
    end_time = Column(DateTime, nullable=True)     
    accept_time = Column(DateTime, nullable=True)

class ProjectSubtaskExecution(Base):
    __tablename__ = "project_subtask_execution"

    subtask_execution_id = Column(Integer, primary_key=True, index=True)

    execution_id = Column(Integer, ForeignKey("project_execution.execution_id"), nullable=False)
    subtask_id = Column(Integer, ForeignKey("subtasks.id"), nullable=False)

    subtask_start_time = Column(DateTime, nullable=True)
    subtask_end_time = Column(DateTime, nullable=True)

    remarks = Column(String, nullable=True)


    

# ====================== DEVICE PROOF ======================
class DeviceProof(Base):
    """What the engineer records when collecting (or returning) a device."""
    __tablename__ = "device_proofs"

    id = Column(Integer, primary_key=True, index=True)
    assignment_id = Column(Integer, ForeignKey("task_assignments.id"), nullable=False, index=True)
    engineer_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    kind = Column(String(20), default="collection")          # collection | return

    model_number = Column(String(100))
    imei = Column(String(40))
    device_photo = Column(String(255))                        # file names in the private Proofs folder
    selfie = Column(String(255))
    signature = Column(String(255))
    signer_name = Column(String(150))

    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    accuracy_m = Column(Float, nullable=True)
    captured_at = Column(DateTime, default=datetime.utcnow)

    status = Column(String(20), default="submitted")          # submitted | approved | rejected
    review_note = Column(Text, nullable=True)
    reviewed_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    reviewed_at = Column(DateTime, nullable=True)

    # return proofs only: which return request, and how the devices go back
    return_id = Column(Integer, nullable=True, index=True)
    method = Column(String(20), nullable=True)                # courier | hand
    courier_company = Column(String(120), nullable=True)
    tracking_number = Column(String(120), nullable=True)
    receiver_name = Column(String(150), nullable=True)


class DeviceReturn(Base):
    """The Super Admin unlocks the device return for one engineer on one
    project, once all that engineer's work there is completed. The engineer
    records the return proof; the Tionix member and then the Super Admin
    approve it; the engineer then marks the devices as dispatched.

    status: requested -> submitted -> member_approved -> approved -> dispatched
            (rejected: the engineer submits the proof again)"""
    __tablename__ = "device_returns"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(String(100), index=True, nullable=False)     # project title, like tasks
    engineer_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    status = Column(String(20), nullable=False, default="requested")

    requested_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    requested_at = Column(DateTime, default=datetime.utcnow)
    return_address = Column(Text, nullable=False)
    contact_name = Column(String(150), nullable=False)
    contact_mobile = Column(String(30), nullable=False)
    note = Column(Text, nullable=True)

    proof_id = Column(Integer, nullable=True)                 # latest return proof
    submitted_at = Column(DateTime, nullable=True)
    member_reviewed_by = Column(Integer, nullable=True)
    member_reviewed_at = Column(DateTime, nullable=True)
    admin_reviewed_by = Column(Integer, nullable=True)
    admin_reviewed_at = Column(DateTime, nullable=True)
    review_note = Column(Text, nullable=True)                 # reason of the last rejection
    member_skipped = Column(Boolean, default=False)           # the Super Admin approved directly

    dispatched_at = Column(DateTime, nullable=True)
    dispatch_tracking = Column(String(120), nullable=True)
    dispatch_note = Column(Text, nullable=True)


class PasswordResetCode(Base):
    """A code emailed to someone who forgot their password or login ID (password_routes.py)."""
    __tablename__ = "password_reset_codes"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(254), nullable=False, index=True)      # lower case
    code_hash = Column(String(64), nullable=False)               # never the code itself
    attempts = Column(Integer, nullable=False, default=0)        # wrong tries
    created_at = Column(DateTime, nullable=False)
    expires_at = Column(DateTime, nullable=False)
    used_at = Column(DateTime, nullable=True)


class CountryPricing(Base):
    """Default engineer rates per country, set by the Super Admin.
    Copied into a new engineer's rates when the country is chosen; the rates
    stay editable per engineer."""
    __tablename__ = "country_pricing"

    id = Column(Integer, primary_key=True, index=True)
    country = Column(String(100), nullable=False, unique=True, index=True)
    currency = Column(String(10), nullable=False)
    currency_symbol = Column(String(10), nullable=True)
    ft_test_rate = Column(Float, nullable=False, default=0)
    retest_rate = Column(Float, nullable=False, default=0)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    updated_by = Column(Integer, ForeignKey("users.id"), nullable=True)


class DeviceProofItem(Base):
    """One device in a proof. A proof can hold several devices; the selfie,
    signature and location of the proof are shared by all of them.
    (The first device is also kept in device_proofs for older pages.)"""
    __tablename__ = "device_proof_items"

    id = Column(Integer, primary_key=True, index=True)
    proof_id = Column(Integer, ForeignKey("device_proofs.id", ondelete="CASCADE"), nullable=False, index=True)
    position = Column(Integer, default=0)
    model_number = Column(String(100))
    imei = Column(String(40))
    device_photo = Column(String(255))                        # file name in the private Proofs folder


class TaskDocument(Base):
    """A file the engineer uploads with his work (report, photos, sheets).
    Staff who can see the task can open it; the customer only after the
    task is approved by the Tionix member and then the Super Admin."""
    __tablename__ = "task_documents"

    id = Column(Integer, primary_key=True, index=True)
    assignment_id = Column(Integer, ForeignKey("task_assignments.id"), nullable=False, index=True)
    engineer_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    file_name = Column(String(255), nullable=False)          # stored name in PrivateFiles/TaskDocs
    original_name = Column(String(255), nullable=False)
    content_type = Column(String(120))
    size_bytes = Column(Integer)
    uploaded_at = Column(DateTime, default=datetime.utcnow)


# ====================== LOCATION LOG ======================
class LocationPing(Base):
    """Engineer location at key moments, and every few minutes while a job page is open."""
    __tablename__ = "location_pings"

    id = Column(Integer, primary_key=True, index=True)
    assignment_id = Column(Integer, ForeignKey("task_assignments.id"), nullable=False, index=True)
    engineer_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    event = Column(String(30))      # collection | task_start | subtask_start | subtask_end | task_end | ping
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    accuracy_m = Column(Float, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class EmailReminder(Base):
    """One row per reminder email already sent (see reminders.py)."""
    __tablename__ = "email_reminders"

    id = Column(Integer, primary_key=True)
    key = Column(String(200), nullable=False, unique=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class TaskEvent(Base):
    """History of a task: timer changes, completion, rework."""
    __tablename__ = "task_events"

    id = Column(Integer, primary_key=True, index=True)
    assignment_id = Column(Integer, ForeignKey("task_assignments.id"), nullable=False, index=True)
    action = Column(String(40), nullable=False)
    detail = Column(Text, nullable=True)
    by_user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
