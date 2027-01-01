
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.employee import Employee
from app.models.department import Department
from app.models.designation import Designation
from app.models.user import User
from app.schemas.employee import (
    EmployeeCreate,
    EmployeeUpdate,
    EmployeeResponse
)
from app.routes.dependencies import get_current_user, require_roles


router = APIRouter()


def validate_department_designation(
    db: Session,
    department_id: int,
    designation_id: int
):
    department = db.query(Department).filter(
        Department.id == department_id
    ).first()

    if not department:
        raise HTTPException(404, "Department not found")

    designation = db.query(Designation).filter(
        Designation.id == designation_id
    ).first()

    if not designation:
        raise HTTPException(404, "Designation not found")

    if designation.department_id != department_id:
        raise HTTPException(
            400,
            "Designation does not belong to the selected department"
        )


def validate_user_link(
    db: Session,
    user_id: int | None,
    employee_id: int | None = None
):
    if user_id is None:
        return

    user = db.query(User).filter(User.id == user_id).first()

    if not user:
        raise HTTPException(404, "Linked user account not found")

    existing = db.query(Employee).filter(
        Employee.user_id == user_id
    )

    if employee_id is not None:
        existing = existing.filter(Employee.id != employee_id)

    if existing.first():
        raise HTTPException(
            409,
            "This user account is already linked to another employee"
        )


@router.post(
    "/",
    response_model=EmployeeResponse,
    status_code=201
)
def create_employee(
    data: EmployeeCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("admin", "manager"))
):
    existing_email = db.query(Employee).filter(
        Employee.email == data.email
    ).first()

    if existing_email:
        raise HTTPException(409, "Employee email already exists")

    validate_department_designation(
        db,
        data.department_id,
        data.designation_id
    )

    validate_user_link(db, data.user_id)

    employee = Employee(
        employee_code=f"EMP-{uuid4().hex[:8].upper()}",
        **data.model_dump()
    )

    try:
        db.add(employee)
        db.commit()
        db.refresh(employee)
    except Exception:
        db.rollback()
        raise HTTPException(500, "Unable to create employee")

    return employee


@router.get("/", response_model=list[EmployeeResponse])
def get_employees(
    search: str | None = Query(default=None, max_length=100),
    department_id: int | None = Query(default=None, gt=0),
    status: str | None = Query(
        default=None,
        pattern="^(active|inactive)$"
    ),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    query = db.query(Employee)

    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Employee.full_name.ilike(term),
                Employee.email.ilike(term),
                Employee.employee_code.ilike(term)
            )
        )

    if department_id is not None:
        query = query.filter(
            Employee.department_id == department_id
        )

    if status:
        query = query.filter(Employee.status == status)

    return query.order_by(
        Employee.id.desc()
    ).offset(skip).limit(limit).all()


@router.get("/{employee_id}", response_model=EmployeeResponse)
def get_employee(
    employee_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    employee = db.query(Employee).filter(
        Employee.id == employee_id
    ).first()

    if not employee:
        raise HTTPException(404, "Employee not found")

    return employee


@router.put("/{employee_id}", response_model=EmployeeResponse)
def update_employee(
    employee_id: int,
    data: EmployeeUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("admin", "manager"))
):
    employee = db.query(Employee).filter(
        Employee.id == employee_id
    ).first()

    if not employee:
        raise HTTPException(404, "Employee not found")

    updates = data.model_dump(exclude_unset=True)

    new_department_id = updates.get(
        "department_id", employee.department_id
    )
    new_designation_id = updates.get(
        "designation_id", employee.designation_id
    )

    validate_department_designation(
        db,
        new_department_id,
        new_designation_id
    )

    if "email" in updates and updates["email"] != employee.email:
        duplicate = db.query(Employee).filter(
            Employee.email == updates["email"],
            Employee.id != employee_id
        ).first()

        if duplicate:
            raise HTTPException(409, "Employee email already exists")

    if "user_id" in updates:
        validate_user_link(
            db,
            updates["user_id"],
            employee_id
        )

    for key, value in updates.items():
        setattr(employee, key, value)

    try:
        db.commit()
        db.refresh(employee)
    except Exception:
        db.rollback()
        raise HTTPException(500, "Unable to update employee")

    return employee


@router.patch("/{employee_id}/deactivate")
def deactivate_employee(
    employee_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("admin", "manager"))
):
    employee = db.query(Employee).filter(
        Employee.id == employee_id
    ).first()

    if not employee:
        raise HTTPException(404, "Employee not found")

    employee.status = "inactive"

    # Also disable the linked login account.
    if employee.user_id:
        user = db.query(User).filter(
            User.id == employee.user_id
        ).first()

        if user:
            user.is_active = False

    db.commit()

    return {"message": "Employee deactivated successfully"}


@router.patch("/{employee_id}/activate")
def activate_employee(
    employee_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("admin", "manager"))
):
    employee = db.query(Employee).filter(
        Employee.id == employee_id
    ).first()

    if not employee:
        raise HTTPException(404, "Employee not found")

    employee.status = "active"

    # Re-enable the linked login account.
    if employee.user_id:
        user = db.query(User).filter(
            User.id == employee.user_id
        ).first()

        if user:
            user.is_active = True

    db.commit()

    return {"message": "Employee activated successfully"}
