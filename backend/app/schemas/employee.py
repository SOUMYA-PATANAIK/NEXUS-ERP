
from datetime import date
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class EmployeeCreate(BaseModel):
    full_name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    phone: str | None = Field(default=None, max_length=20)

    department_id: int = Field(gt=0)
    designation_id: int = Field(gt=0)

    user_id: int | None = Field(default=None, gt=0)

    joining_date: date | None = None
    salary: Decimal | None = Field(default=None, ge=0)


class EmployeeUpdate(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=100)
    email: EmailStr | None = None
    phone: str | None = Field(default=None, max_length=20)

    department_id: int | None = Field(default=None, gt=0)
    designation_id: int | None = Field(default=None, gt=0)

    user_id: int | None = Field(default=None, gt=0)

    joining_date: date | None = None
    salary: Decimal | None = Field(default=None, ge=0)
    status: str | None = Field(default=None, pattern="^(active|inactive)$")


class EmployeeResponse(BaseModel):
    id: int
    employee_code: str
    full_name: str
    email: str
    phone: str | None
    department_id: int
    designation_id: int
    user_id: int | None
    joining_date: date | None
    salary: Decimal | None
    status: str

    model_config = ConfigDict(from_attributes=True)
