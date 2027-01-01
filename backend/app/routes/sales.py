
from decimal import Decimal, ROUND_HALF_UP
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, selectinload

from app.database.session import get_db
from app.models.sale import Sale, SaleItem
from app.models.product import Product
from app.models.customer import Customer
from app.models.stock_movement import StockMovement
from app.models.user import User
from app.schemas.sale import SaleCreate, SaleUpdate, SaleResponse
from app.routes.dependencies import get_current_user, require_roles
from fastapi.responses import StreamingResponse
from app.services.pdf_service import generate_sales_invoice_pdf


router = APIRouter()


def money(value):
    return Decimal(str(value)).quantize(
        Decimal("0.01"),
        rounding=ROUND_HALF_UP
    )


def validate_customer(db, customer_id):
    customer = db.query(Customer).filter(
        Customer.id == customer_id,
        Customer.is_active == "active"
    ).first()

    if not customer:
        raise HTTPException(
            status_code=404,
            detail="Active customer not found"
        )

    return customer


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
        line_tax = money(
            line_subtotal * item.tax_rate / Decimal("100")
        )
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


def get_sale(db, sale_id):
    sale = db.query(Sale).options(
        selectinload(Sale.items)
    ).filter(Sale.id == sale_id).first()

    if not sale:
        raise HTTPException(status_code=404, detail="Sale not found")

    return sale

@router.get("/{sale_id}/invoice/pdf")
def download_sales_invoice(
    sale_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    pdf_buffer = generate_sales_invoice_pdf(db, sale_id)

    sale = get_sale(db, sale_id)

    filename = f"{sale.invoice_number}.pdf"

    return StreamingResponse(
        pdf_buffer,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"'
        }
    )


@router.post("/", response_model=SaleResponse, status_code=201)
def create_sale(
    data: SaleCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles("admin", "manager", "employee")
    )
):
    validate_customer(db, data.customer_id)

    prepared, subtotal, tax, total = prepare_items(db, data.items)

    sale = Sale(
        invoice_number=f"INV-{uuid4().hex[:10].upper()}",
        customer_id=data.customer_id,
        sale_date=data.sale_date,
        due_date=data.due_date,
        subtotal=subtotal,
        tax_amount=tax,
        total_amount=total,
        status="draft",
        notes=data.notes,
        created_by=current_user.id
    )

    try:
        for item in prepared:
            sale.items.append(SaleItem(**item))

        db.add(sale)
        db.commit()

        return get_sale(db, sale.id)

    except Exception:
        db.rollback()
        raise


@router.get("/", response_model=list[SaleResponse])
def list_sales(
    status: str | None = None,
    customer_id: int | None = None,
    search: str | None = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Sale).options(
        selectinload(Sale.items)
    )

    if status:
        query = query.filter(Sale.status == status)

    if customer_id:
        query = query.filter(Sale.customer_id == customer_id)

    if search:
        query = query.filter(
            Sale.invoice_number.ilike(f"%{search}%")
        )

    return query.order_by(
        Sale.created_at.desc()
    ).offset(skip).limit(limit).all()


@router.get("/{sale_id}", response_model=SaleResponse)
def get_sale_by_id(
    sale_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return get_sale(db, sale_id)


@router.put("/{sale_id}", response_model=SaleResponse)
def update_sale(
    sale_id: int,
    data: SaleUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles("admin", "manager", "employee")
    )
):
    sale = db.query(Sale).filter(
        Sale.id == sale_id
    ).with_for_update().first()

    if not sale:
        raise HTTPException(status_code=404, detail="Sale not found")

    if sale.status != "draft":
        raise HTTPException(
            status_code=400,
            detail="Only draft sales can be updated"
        )

    updates = data.model_dump(exclude_unset=True)
    items = updates.pop("items", None)

    customer_id = updates.get("customer_id", sale.customer_id)
    sale_date = updates.get("sale_date", sale.sale_date)
    due_date = updates.get("due_date", sale.due_date)

    if due_date and due_date < sale_date:
        raise HTTPException(
            status_code=400,
            detail="Due date cannot be before sale date"
        )

    if "customer_id" in updates:
        validate_customer(db, customer_id)

    if items is not None:
        prepared, subtotal, tax, total = prepare_items(db, items)

        sale.items.clear()

        for item in prepared:
            sale.items.append(SaleItem(**item))

        sale.subtotal = subtotal
        sale.tax_amount = tax
        sale.total_amount = total

    for key, value in updates.items():
        setattr(sale, key, value)

    try:
        db.commit()
        return get_sale(db, sale_id)

    except Exception:
        db.rollback()
        raise


@router.patch("/{sale_id}/confirm", response_model=SaleResponse)
def confirm_sale(
    sale_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles("admin", "manager", "employee")
    )
):
    sale = db.query(Sale).filter(
        Sale.id == sale_id
    ).with_for_update().first()

    if not sale:
        raise HTTPException(status_code=404, detail="Sale not found")

    if sale.status != "draft":
        raise HTTPException(
            status_code=400,
            detail="Only draft sales can be confirmed"
        )

    items = db.query(SaleItem).filter(
        SaleItem.sale_id == sale_id
    ).all()

    if not items:
        raise HTTPException(status_code=400, detail="Sale has no items")

    try:
        # Lock products in consistent ID order to reduce deadlock risk.
        product_ids = sorted({item.product_id for item in items})
        products = {}

        for product_id in product_ids:
            product = db.query(Product).filter(
                Product.id == product_id
            ).with_for_update().first()

            if not product or not product.is_active:
                raise HTTPException(
                    status_code=404,
                    detail=f"Active product not found: {product_id}"
                )

            products[product_id] = product

        # Validate every line before deducting any stock.
        for item in items:
            product = products[item.product_id]

            if product.stock_quantity < item.quantity:
                raise HTTPException(
                    status_code=400,
                    detail=(
                        f"Insufficient stock for product "
                        f"{product.name}. Available: {product.stock_quantity}, "
                        f"Required: {item.quantity}"
                    )
                )

        # Deduct stock and create stock movement records atomically.
        for item in items:
            product = products[item.product_id]
            product.stock_quantity -= item.quantity

            db.add(StockMovement(
                product_id=product.id,
                movement_type="stock_out",
                quantity=item.quantity,
                reference_type="sale",
                reference_id=sale.id,
                remarks=f"Stock deducted through {sale.invoice_number}",
                created_by=current_user.id
            ))

        sale.status = "confirmed"
        db.commit()

        return get_sale(db, sale_id)

    except Exception:
        db.rollback()
        raise


@router.patch("/{sale_id}/complete", response_model=SaleResponse)
def complete_sale(
    sale_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles("admin", "manager", "employee")
    )
):
    sale = db.query(Sale).filter(
        Sale.id == sale_id
    ).with_for_update().first()

    if not sale:
        raise HTTPException(status_code=404, detail="Sale not found")

    if sale.status != "confirmed":
        raise HTTPException(
            status_code=400,
            detail="Only confirmed sales can be completed"
        )

    sale.status = "completed"
    db.commit()

    return get_sale(db, sale_id)


@router.patch("/{sale_id}/cancel", response_model=SaleResponse)
def cancel_sale(
    sale_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles("admin", "manager")
    )
):
    sale = db.query(Sale).filter(
        Sale.id == sale_id
    ).with_for_update().first()

    if not sale:
        raise HTTPException(status_code=404, detail="Sale not found")

    if sale.status != "draft":
        raise HTTPException(
            status_code=400,
            detail="Only draft sales can be cancelled"
        )

    sale.status = "cancelled"
    db.commit()

    return get_sale(db, sale_id)
