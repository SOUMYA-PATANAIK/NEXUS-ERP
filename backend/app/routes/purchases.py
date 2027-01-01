from decimal import Decimal, ROUND_HALF_UP
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, selectinload
from sqlalchemy import or_

from app.database.session import get_db
from app.models.purchase import Purchase, PurchaseItem
from app.models.product import Product
from app.models.supplier import Supplier
from app.models.stock_movement import StockMovement
from app.models.user import User
from app.schemas.purchase import PurchaseCreate, PurchaseUpdate, PurchaseResponse
from app.routes.dependencies import get_current_user, require_roles


router = APIRouter()


def money(value):
    return Decimal(str(value)).quantize(
        Decimal("0.01"),
        rounding=ROUND_HALF_UP
    )


def validate_supplier(db, supplier_id):
    supplier = db.query(Supplier).filter(
        Supplier.id == supplier_id,
        Supplier.is_active == "active"
    ).first()

    if not supplier:
        raise HTTPException(status_code=404, detail="Active supplier not found")

    return supplier


def prepare_items(db, items):
    prepared = []
    subtotal = Decimal("0")
    tax_amount = Decimal("0")

    for item in items:
        product = db.query(Product).filter(
            Product.id == item.product_id,
            Product.is_active.is_(True)
        ).first()

        if not product:
            raise HTTPException(
                status_code=404,
                detail=f"Active product not found: {item.product_id}"
            )

        line_subtotal = money(item.quantity * item.unit_price)
        line_tax = money(line_subtotal * item.tax_rate / Decimal("100"))
        line_total = money(line_subtotal + line_tax)

        prepared.append({
            "product_id": item.product_id,
            "quantity": item.quantity,
            "unit_price": money(item.unit_price),
            "tax_rate": item.tax_rate,
            "line_total": line_total
        })

        subtotal += line_subtotal
        tax_amount += line_tax

    subtotal = money(subtotal)
    tax_amount = money(tax_amount)

    return prepared, subtotal, tax_amount, money(subtotal + tax_amount)


def get_purchase(db, purchase_id):
    purchase = db.query(Purchase).options(
        selectinload(Purchase.items)
    ).filter(Purchase.id == purchase_id).first()

    if not purchase:
        raise HTTPException(status_code=404, detail="Purchase not found")

    return purchase


@router.post(
    "/",
    response_model=PurchaseResponse,
    status_code=201
)
def create_purchase(
    data: PurchaseCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin", "manager"))
):
    validate_supplier(db, data.supplier_id)

    prepared, subtotal, tax, total = prepare_items(db, data.items)

    purchase = Purchase(
        purchase_number=f"PUR-{uuid4().hex[:10].upper()}",
        supplier_id=data.supplier_id,
        purchase_date=data.purchase_date,
        expected_date=data.expected_date,
        subtotal=subtotal,
        tax_amount=tax,
        total_amount=total,
        status="draft",
        notes=data.notes,
        created_by=current_user.id
    )

    try:
        for item in prepared:
            purchase.items.append(PurchaseItem(**item))

        db.add(purchase)
        db.commit()
        return get_purchase(db, purchase.id)

    except Exception:
        db.rollback()
        raise


@router.get("/", response_model=list[PurchaseResponse])
def list_purchases(
    status: str | None = None,
    supplier_id: int | None = None,
    search: str | None = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Purchase).options(
        selectinload(Purchase.items)
    )

    if status:
        query = query.filter(Purchase.status == status)

    if supplier_id:
        query = query.filter(Purchase.supplier_id == supplier_id)

    if search:
        query = query.filter(
            Purchase.purchase_number.ilike(f"%{search}%")
        )

    return query.order_by(
        Purchase.created_at.desc()
    ).offset(skip).limit(limit).all()


@router.get("/{purchase_id}", response_model=PurchaseResponse)
def get_purchase_by_id(
    purchase_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return get_purchase(db, purchase_id)


@router.put("/{purchase_id}", response_model=PurchaseResponse)
def update_purchase(
    purchase_id: int,
    data: PurchaseUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin", "manager"))
):
    purchase = db.query(Purchase).filter(
        Purchase.id == purchase_id
    ).with_for_update().first()

    if not purchase:
        raise HTTPException(status_code=404, detail="Purchase not found")

    if purchase.status != "draft":
        raise HTTPException(
            status_code=400,
            detail="Only draft purchases can be updated"
        )

    updates = data.model_dump(exclude_unset=True)
    items = updates.pop("items", None)

    supplier_id = updates.get("supplier_id", purchase.supplier_id)
    purchase_date = updates.get("purchase_date", purchase.purchase_date)
    expected_date = updates.get("expected_date", purchase.expected_date)

    if expected_date and expected_date < purchase_date:
        raise HTTPException(
            status_code=400,
            detail="Expected date cannot be before purchase date"
        )

    if "supplier_id" in updates:
        validate_supplier(db, supplier_id)

    if items is not None:
        prepared, subtotal, tax, total = prepare_items(db, items)

        purchase.items.clear()
        for item in prepared:
            purchase.items.append(PurchaseItem(**item))

        purchase.subtotal = subtotal
        purchase.tax_amount = tax
        purchase.total_amount = total

    for key, value in updates.items():
        setattr(purchase, key, value)

    try:
        db.commit()
        return get_purchase(db, purchase_id)
    except Exception:
        db.rollback()
        raise


@router.patch("/{purchase_id}/order", response_model=PurchaseResponse)
def order_purchase(
    purchase_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin", "manager"))
):
    purchase = db.query(Purchase).filter(
        Purchase.id == purchase_id
    ).with_for_update().first()

    if not purchase:
        raise HTTPException(status_code=404, detail="Purchase not found")

    if purchase.status != "draft":
        raise HTTPException(status_code=400, detail="Only draft purchases can be ordered")

    purchase.status = "ordered"
    db.commit()

    return get_purchase(db, purchase_id)


@router.patch("/{purchase_id}/receive", response_model=PurchaseResponse)
def receive_purchase(
    purchase_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin", "manager"))
):
    purchase = db.query(Purchase).filter(
        Purchase.id == purchase_id
    ).with_for_update().first()

    if not purchase:
        raise HTTPException(status_code=404, detail="Purchase not found")

    if purchase.status != "ordered":
        raise HTTPException(
            status_code=400,
            detail="Only ordered purchases can be received"
        )

    items = db.query(PurchaseItem).filter(
        PurchaseItem.purchase_id == purchase_id
    ).all()

    if not items:
        raise HTTPException(status_code=400, detail="Purchase has no items")

    try:
        for item in items:
            product = db.query(Product).filter(
                Product.id == item.product_id
            ).with_for_update().first()

            if not product:
                raise HTTPException(
                    status_code=404,
                    detail=f"Product {item.product_id} not found"
                )

            product.stock_quantity += item.quantity

            movement = StockMovement(
                product_id=product.id,
                movement_type="stock_in",
                quantity=item.quantity,
                reference_type="purchase",
                reference_id=purchase.id,
                remarks=f"Stock received through {purchase.purchase_number}",
                created_by=current_user.id
            )

            db.add(movement)

        purchase.status = "received"
        db.commit()

        return get_purchase(db, purchase_id)

    except Exception:
        db.rollback()
        raise


@router.patch("/{purchase_id}/cancel", response_model=PurchaseResponse)
def cancel_purchase(
    purchase_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin", "manager"))
):
    purchase = db.query(Purchase).filter(
        Purchase.id == purchase_id
    ).with_for_update().first()

    if not purchase:
        raise HTTPException(status_code=404, detail="Purchase not found")

    if purchase.status not in ("draft", "ordered"):
        raise HTTPException(
            status_code=400,
            detail="Only draft or ordered purchases can be cancelled"
        )

    purchase.status = "cancelled"
    db.commit()

    return get_purchase(db, purchase_id)
