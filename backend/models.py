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

    is_active = Column(Boolean, default=True)

    deleted = Column(Boolean, default=False)

    edited = Column(Boolean, default=False)
    edit_count = Column(Integer, default=0)
  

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


    