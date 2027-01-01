
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.designation import Designation
from app.models.department import Department
from app.models.employee import Employee
from app.schemas.designation import (
    DesignationCreate,
    DesignationUpdate,
    DesignationResponse
)
from app.routes.dependencies import get_current_user, require_roles


router = APIRouter()


@router.post("/", response_model=DesignationResponse, status_code=201)
def create_designation(
    data: DesignationCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("admin", "manager"))
):
    department = db.query(Department).filter(
        Department.id == data.department_id
    ).first()

    if not department:
        raise HTTPException(404, "Department not found")

    designation = Designation(**data.model_dump())

    db.add(designation)
    db.commit()
    db.refresh(designation)

    return designation


@router.get("/", response_model=list[DesignationResponse])
def get_designations(
    department_id: int | None = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    query = db.query(Designation)

    if department_id is not None:
        query = query.filter(
            Designation.department_id == department_id
        )

    return query.order_by(Designation.id.desc()).all()


@router.get("/{designation_id}", response_model=DesignationResponse)
def get_designation(
    designation_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    designation = db.query(Designation).filter(
        Designation.id == designation_id
    ).first()

    if not designation:
        raise HTTPException(404, "Designation not found")

    return designation


@router.put("/{designation_id}", response_model=DesignationResponse)
def update_designation(
    designation_id: int,
    data: DesignationUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("admin", "manager"))
):
    designation = db.query(Designation).filter(
        Designation.id == designation_id
    ).first()

    if not designation:
        raise HTTPException(404, "Designation not found")

    updates = data.model_dump(exclude_unset=True)

    if "department_id" in updates and updates["department_id"] is not None:
        department = db.query(Department).filter(
            Department.id == updates["department_id"]
        ).first()

        if not department:
            raise HTTPException(404, "Department not found")

    for key, value in updates.items():
        setattr(designation, key, value)

    db.commit()
    db.refresh(designation)

    return designation


@router.delete("/{designation_id}")
def delete_designation(
    designation_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("admin"))
):
    designation = db.query(Designation).filter(
        Designation.id == designation_id
    ).first()

    if not designation:
        raise HTTPException(404, "Designation not found")

    linked_employee = db.query(Employee).filter(
        Employee.designation_id == designation_id
    ).first()

    if linked_employee:
        raise HTTPException(
            409,
            "Cannot delete designation because employees are assigned to it"
        )

    db.delete(designation)
    db.commit()

    return {"message": "Designation deleted successfully"}
