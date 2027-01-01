
from sqlalchemy import (
    Column, Integer, String, Date, Numeric,
    ForeignKey, DateTime
)
from sqlalchemy.sql import func

from app.database.session import Base


class Employee(Base):
    __tablename__ = "employees"

    id = Column(Integer, primary_key=True, index=True)

    employee_code = Column(String(30), unique=True, nullable=False)
    full_name = Column(String(100), nullable=False)
    email = Column(String(150), unique=True, nullable=False)
    phone = Column(String(20), nullable=True)

    department_id = Column(
        Integer,
        ForeignKey("departments.id"),
        nullable=False
    )

    designation_id = Column(
        Integer,
        ForeignKey("designations.id"),
        nullable=False
    )

    user_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=True,
        unique=True
    )

    joining_date = Column(Date, nullable=True)
    salary = Column(Numeric(12, 2), nullable=True)
    status = Column(String(20), default="active", nullable=False)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
