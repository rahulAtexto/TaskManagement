
from __future__ import annotations
import re
from pydantic.functional_validators import AfterValidator


from datetime import date, datetime
from enum import Enum
from typing import Annotated, List, Optional

from annotated_types import Len, Ge, Gt
from pydantic import (
    BaseModel,
    EmailStr,
    Field,
    field_validator,
    model_validator,
    ConfigDict,
)

# ────────────────────────────────────────────────
# Reusable constrained types
# ────────────────────────────────────────────────

NameStr     = Annotated[str, Len(min_length=2, max_length=100)]
ShortId     = Annotated[str, Len(min_length=3, max_length=50)]
LongName    = Annotated[str, Len(min_length=2, max_length=120)]
Description = Annotated[str, Len(max_length=500)]
PositiveInt = Annotated[int, Ge(1)]
PositiveFloat = Annotated[float, Gt(0)]
# MobileNumber = Annotated[str, Len(min_length=8, max_length=15)]
def validate_mobile(v: str):
    # Any phone format is accepted (no country code or digit rules); only the length is limited
    if not v:
        return v
    v = v.strip()
    if len(v) > 20:
        raise ValueError("Phone number is too long (max 20 characters)")
    return v

MobileNumber = Annotated[
    str,
    AfterValidator(validate_mobile)
]
# def validate_mobile(v: str):
#     if not v:
#         return v

#     # allow only + and digits
#     if not re.fullmatch(r"\+?\d+", v):
#         raise ValueError("Invalid phone number format")

#     # count only digits
#     digits = re.sub(r"\D", "", v)

#     if len(digits) < 8 or len(digits) > 15:
#         raise ValueError("Phone number must contain 8 to 15 digits")

#     return v

# MobileNumber = Annotated[
#     str,
#     AfterValidator(validate_mobile)
# ]


# ────────────────────────────────────────────────
# Base configuration
# ────────────────────────────────────────────────
class BaseSchema(BaseModel):
    model_config = ConfigDict(
        str_strip_whitespace=True,
        extra="forbid",               # very important in production
        populate_by_name=True,
        from_attributes=True,
    )


# ────────────────────────────────────────────────
# Enums
# ────────────────────────────────────────────────
class UserType(str, Enum):
    SUPERADMIN = "superadmin"
    MEMBER = "member"
    ENGINEER = "engineer"
    # older names, still accepted (user = member, admin = superadmin)
    USER = "user"
    ADMIN = "admin"


VALID_PERMISSIONS = {
    "user_add", "user_edit", "user_delete", "user_list",
    "client_add", "client_edit", "client_delete", "client_list",
    "department_add", "department_edit", "department_delete", "department_list",
    "city_add", "city_edit", "city_delete", "city_list",
    "location_add", "location_edit", "location_delete", "location_list",
    "subtask_add", "subtask_edit", "subtask_delete", "subtask_list","task_assign",
    "task_manage"
}


# ────────────────────────────────────────────────
# USER
# ────────────────────────────────────────────────
class UserCreate(BaseModel):
    name: NameStr
    user_id: ShortId

    password: str = Field(..., min_length=8)

    email: Optional[str] = Field(None, pattern=r'^\S+@\S+\.\S+$')
    
    # ←←← THIS IS THE KEY FIX
    mobile_number: Optional[str] = Field(None, max_length=20)

    user_type: UserType
    is_active: bool = True

    ft_test_rate_per_day: Optional[float] = Field(None, ge=0)
    retest_rate_per_day: Optional[float] = Field(None, ge=0)

    permissions: List[str] = Field(default_factory=list)

    # engineers belong to one Tionix member
    manager_id: Optional[int] = None
    country: Optional[str] = Field(None, max_length=100)
    rate_currency: Optional[str] = Field(None, max_length=10)
    rate_currency_symbol: Optional[str] = Field(None, max_length=10)
    city: Optional[str] = Field(None, max_length=100)

    # ====================== VALIDATORS ======================
    @field_validator("password")
    @classmethod
    def validate_password_strength(cls, v: str) -> str:
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters")
        if not any(c.isupper() for c in v):
            raise ValueError("Password must contain at least one uppercase letter")
        if not any(c.isdigit() for c in v):
            raise ValueError("Password must contain at least one digit")
        return v

    @field_validator("mobile_number")
    @classmethod
    def validate_mobile(cls, v: str | None) -> str | None:
        # Any phone format is accepted; only the length is limited
        if not v or not v.strip():
            return None
        v = v.strip()
        if len(v) > 20:
            raise ValueError("Phone number is too long (max 20 characters)")
        return v
    @field_validator("permissions")
    @classmethod
    def validate_known_permissions(cls, v: List[str]) -> List[str]:
        invalid = [p for p in v if p not in VALID_PERMISSIONS]
        if invalid:
            raise ValueError(f"Invalid permissions: {', '.join(invalid)}")
        return v

    @model_validator(mode="after")
    def require_rate_for_engineer(self) -> "UserCreate":
        if self.user_type == UserType.ENGINEER:
            if self.ft_test_rate_per_day is None or self.ft_test_rate_per_day <= 0:
                raise ValueError("ft_test_rate_per_day is required and must be > 0 for engineers")
            if self.retest_rate_per_day is None or self.retest_rate_per_day <= 0:
                raise ValueError("retest_rate_per_day is required and must be > 0 for engineers")
        return self
    

class UserUpdate(BaseSchema):
    name: NameStr | None = None
    user_id: ShortId | None = None
    email: EmailStr | None = None
    mobile_number: MobileNumber | None = None
    user_type: UserType | None = None
    is_active: bool | None = None
    ft_test_rate_per_day: PositiveFloat | None = None
    retest_rate_per_day: PositiveFloat | None = None
    permissions: List[str] | None = None
    manager_id: int | None = None
    country: str | None = None
    city: str | None = None
    rate_currency: str | None = Field(None, max_length=10)
    rate_currency_symbol: str | None = Field(None, max_length=10)


class UserOut(BaseSchema):
    id: int
    user_id: str
    name: str
    email: str | None = None
    mobile_number: str | None = None
    user_type: str
    ft_test_rate_per_day: float | None = None
    retest_rate_per_day: float | None = None
    is_active: bool
    permissions: List[str] = Field(default_factory=list)
    manager_id: int | None = None
    status: str | None = None
    country: str | None = None
    city: str | None = None
    rate_currency: str | None = None
    rate_currency_symbol: str | None = None


# ────────────────────────────────────────────────
# AUTH
# ────────────────────────────────────────────────
class LoginSchemaNoRole(BaseSchema):
    user_id: str
    password: str


class Token(BaseSchema):
    access_token: str
    token_type: str = "bearer"
    role: str
    name: str | None = None
    language: str = "en"


# ────────────────────────────────────────────────
# DEPARTMENT – CITY – LOCATION
# ────────────────────────────────────────────────
class DepartmentCreate(BaseSchema):
    department_name: LongName
    description: Description | None = None


class DepartmentUpdate(DepartmentCreate):
    pass


class DepartmentOut(BaseSchema):
    dept_id: int
    department_name: str
    description: str | None = None


class CityCreate(BaseSchema):
    city_name: NameStr
    state_name: NameStr
    country_name: NameStr


class CityUpdate(CityCreate):
    pass


class CityOut(BaseSchema):
    city_id: int
    city_name: str
    state_name: str
    country_name: str


class LocationCreate(BaseSchema):
    location_name: NameStr
    description: Description | None = None


class LocationUpdate(LocationCreate):
    pass


class LocationOut(BaseSchema):
    loc_id: int
    location_name: str
    description: str | None = None


# ────────────────────────────────────────────────
# PROJECT
# ────────────────────────────────────────────────
class ProjectCreate(BaseModel):
    project_id: str
    project_type: str

    project_date: Optional[date] = None
    start_date: Optional[date] = None
    deadline: Optional[date] = None

    
    no_of_days: Optional[int] = None

    pickup_type: str
    contact_person: str
    phone: str
    address: Optional[str] = None

    country: Optional[str] = None
    state: Optional[str] = None
    city: Optional[str] = None
    description: Optional[str] = None
    total_days_assigned: int | None = None

class ProjectOut(BaseSchema):
    id: int
    project_id: str
    project_type: str

    project_date: date
    start_date: date
    deadline: date | None = None
    

    country: str
    state: str | None = None
    city: str | None = None

    pickup_type: str
    contact_person: str
    phone: str
    address: str
    description: Optional[str] = None
    attachments: Optional[str] = None


# ────────────────────────────────────────────────
# CLIENT
# ────────────────────────────────────────────────
class ContactCreate(BaseSchema):
    person_name: NameStr
    mobile_no: MobileNumber | None = None
    email_id: EmailStr | None = None


class ClientCreate(BaseSchema):
    client_name: LongName
    username: ShortId
    password: str = Field(..., min_length=8)

    address: str | None = Field(None, max_length=250)
    pincode: str | None = Field(None, max_length=20)
    city: str | None = Field(None, max_length=100)
    state: str | None = Field(None, max_length=100)
    country: str | None = Field(None, max_length=100)

    contacts: List[ContactCreate] = Field(default_factory=list)


class ClientUpdate(BaseSchema):
    client_code: str | None = None
    client_name: LongName | None = None
    username: ShortId | None = None
    password: str | None = Field(None, min_length=8)

    address: str | None = None
    pincode: str | None = None
    city: str | None = None
    state: str | None = None
    country: str | None = None


class ClientOut(BaseSchema):
    client_id: int
    client_code: str
    client_name: str
    username: str

    address: str | None = None
    pincode: str | None = None
    city: str | None = None
    state: str | None = None
    country: str | None = None

    contacts: List[ContactCreate] = Field(default_factory=list)


# ────────────────────────────────────────────────
# TASK ASSIGNMENT
# ────────────────────────────────────────────────
# class TaskAssignmentCreate(BaseSchema):
#     project_id: str
#     engineer_id: int
#     engineer_name: NameStr
#     test_rate: PositiveFloat

#     return_mode: str = Field(..., max_length=50)
#     return_address: str | None = None
#     return_contact: str | None = None
#     return_mobile: MobileNumber | None = None
#     return_email: EmailStr | None = None


# class TaskAssignmentOut(BaseSchema):
#     id: int
#     project_id: str
#     engineer_id: int
#     engineer_name: str
#     test_rate: float

#     return_mode: str
#     return_address: str | None = None
#     return_contact: str | None = None
#     return_mobile: str | None = None
#     return_email: str | None = None

#     created_at: datetime | None = None
#     updated_at: datetime | None = None

class TaskAssignmentCreate(BaseModel):
    project_id: str
    engineer_id: int
    engineer_name: str
    test_rate: float = 0.0

    return_mode: str
    return_address: Optional[str] = None
    return_contact: Optional[str] = None
    return_mobile: Optional[str] = None
    return_email: Optional[str] = None

    test_type: Optional[str] = None
    subtasks: List[str] = []           # List of subtask names
    additional_notes: Optional[str] = None   # JSON string from EditorJS


class TaskAssignmentOut(BaseModel):
    id: int
    project_id: str
    engineer_id: int
    engineer_name: str
    test_rate: Optional[float] = None
    return_mode: str
    return_address: Optional[str] = None
    return_contact: Optional[str] = None
    return_mobile: Optional[str] = None
    return_email: Optional[str] = None
    test_type: Optional[str] = None
    subtasks: List[str] = []
    additional_notes: Optional[str] = None
    additional_attachments: Optional[List[str]] = []

    class Config:
        from_attributes = True
# ────────────────────────────────────────────────
# SUBTASK
# ────────────────────────────────────────────────
class SubTaskCreate(BaseSchema):
    test_type: str = Field(..., max_length=80)
    subtask_name: str = Field(..., max_length=150)
    category: str = Field("mobile testing", max_length=100)

class SubTaskUpdate(SubTaskCreate):
    pass


class SubTaskOut(BaseSchema):
    id: int
    test_type: str
    subtask_name: str
    category: str = "mobile testing"

class StartDay(BaseModel):
    task_id: int

class StartSubtask(BaseModel):
    subtask_name: Optional[str] = None
    subtask_id: Optional[int] = None

    model_config = ConfigDict(extra='ignore')   # ← This fixes 422 if extra fields are sent


class EndSubtask(BaseModel):
    subtask_id: int
    remarks: str
