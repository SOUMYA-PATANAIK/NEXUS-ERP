
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from decimal import Decimal
from typing import Optional

from app.database.session import get_db
from app.routes.dependencies import get_current_user, require_roles
from app.models.product import Product
from app.models.stock_movement import StockMovement
from app.models.user import User

router = APIRouter()


@router.post("/stock-in", status_code=status.HTTP_201_CREATED)
def stock_in(
    product_id: int,
    quantity: Decimal = Query(..., gt=0),
    remarks: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin", "manager"))
):
    product = (
        db.query(Product)
        .filter(Product.id == product_id)
        .with_for_update()
        .first()
    )

    if not product or not product.is_active:
        raise HTTPException(status_code=404, detail="Active product not found")

    product.stock_quantity = Decimal(str(product.stock_quantity or 0)) + quantity

    movement = StockMovement(
        product_id=product.id,
        movement_type="stock_in",
        quantity=quantity,
        reference_type="manual",
        remarks=remarks,
        created_by=current_user.id
    )

    db.add(movement)
    db.commit()
    db.refresh(product)
    db.refresh(movement)

    return {
        "message": "Stock added successfully",
        "product_id": product.id,
        "stock_quantity": product.stock_quantity,
        "movement_id": movement.id
    }


@router.post("/stock-out", status_code=status.HTTP_201_CREATED)
def stock_out(
    product_id: int,
    quantity: Decimal = Query(..., gt=0),
    remarks: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin", "manager"))
):
    product = (
        db.query(Product)
        .filter(Product.id == product_id)
        .with_for_update()
        .first()
    )

    if not product or not product.is_active:
        raise HTTPException(status_code=404, detail="Active product not found")

    current_stock = Decimal(str(product.stock_quantity or 0))

    if current_stock < quantity:
        raise HTTPException(status_code=400, detail="Insufficient stock")

    product.stock_quantity = current_stock - quantity

    movement = StockMovement(
        product_id=product.id,
        movement_type="stock_out",
        quantity=-quantity,
        reference_type="manual",
        remarks=remarks,
        created_by=current_user.id
    )

    db.add(movement)
    db.commit()
    db.refresh(product)
    db.refresh(movement)

    return {
        "message": "Stock removed successfully",
        "product_id": product.id,
        "stock_quantity": product.stock_quantity,
        "movement_id": movement.id
    }


@router.get("/movements")
def get_stock_movements(
    product_id: Optional[int] = None,
    movement_type: Optional[str] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(StockMovement)

    if product_id is not None:
        query = query.filter(StockMovement.product_id == product_id)

    if movement_type:
        query = query.filter(StockMovement.movement_type == movement_type)

    movements = (
        query.order_by(StockMovement.created_at.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )

    return movements


@router.get("/summary")
def inventory_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin", "manager"))
):
    active_products = db.query(Product).filter(Product.is_active.is_(True))

    total_products = active_products.count()

    total_stock_units = sum(
        (Decimal(str(value or 0)) for (value,) in
         active_products.with_entities(Product.stock_quantity).all()),
        Decimal("0")
    )

    low_stock = active_products.filter(
        Product.stock_quantity <= Product.reorder_level,
        Product.stock_quantity > 0
    ).count()

    out_of_stock = active_products.filter(
        Product.stock_quantity <= 0
    ).count()

    return {
        "total_products": total_products,
        "total_stock_units": total_stock_units,
        "low_stock_products": low_stock,
        "out_of_stock_products": out_of_stock
    }
