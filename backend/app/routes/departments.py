
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.department import Department
from app.models.designation import Designation
from app.models.employee import Employee
from app.schemas.department import (
    DepartmentCreate,
    DepartmentUpdate,
    DepartmentResponse
)
from app.routes.dependencies import get_current_user, require_roles


router = APIRouter()


@router.post("/", response_model=DepartmentResponse, status_code=201)
def create_department(
    data: DepartmentCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("admin", "manager"))
):
    existing = db.query(Department).filter(
        Department.name.ilike(data.name)
    ).first()

    if existing:
        raise HTTPException(400, "Department already exists")

    department = Department(**data.model_dump())

    db.add(department)
    db.commit()
    db.refresh(department)

    return department


@router.get("/", response_model=list[DepartmentResponse])
def get_departments(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    return db.query(Department).order_by(Department.id.desc()).all()


@router.get("/{department_id}", response_model=DepartmentResponse)
def get_department(
    department_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    department = db.query(Department).filter(
        Department.id == department_id
    ).first()

    if not department:
        raise HTTPException(404, "Department not found")

    return department


@router.put("/{department_id}", response_model=DepartmentResponse)
def update_department(
    department_id: int,
    data: DepartmentUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("admin", "manager"))
):
    department = db.query(Department).filter(
        Department.id == department_id
    ).first()

    if not department:
        raise HTTPException(404, "Department not found")

    updates = data.model_dump(exclude_unset=True)

    if "name" in updates and updates["name"] is not None:
        duplicate = db.query(Department).filter(
            Department.name.ilike(updates["name"]),
            Department.id != department_id
        ).first()

        if duplicate:
            raise HTTPException(400, "Department name already exists")

    for key, value in updates.items():
        setattr(department, key, value)

    db.commit()
    db.refresh(department)

    return department


@router.delete("/{department_id}")
def delete_department(
    department_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("admin"))
):
    department = db.query(Department).filter(
        Department.id == department_id
    ).first()

    if not department:
        raise HTTPException(404, "Department not found")

    has_designations = db.query(Designation).filter(
        Designation.department_id == department_id
    ).first()

    has_employees = db.query(Employee).filter(
        Employee.department_id == department_id
    ).first()

    if has_designations or has_employees:
        raise HTTPException(
            409,
            "Cannot delete department because it has linked designations or employees"
        )

    db.delete(department)
    db.commit()

    return {"message": "Department deleted successfully"}
