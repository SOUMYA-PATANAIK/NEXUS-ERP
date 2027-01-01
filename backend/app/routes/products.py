
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.product import Product
from app.models.category import Category
from app.models.purchase import PurchaseItem
from app.models.sale import SaleItem
from app.models.stock_movement import StockMovement
from app.schemas.product import (
    ProductCreate,
    ProductUpdate,
    ProductResponse
)
from app.routes.dependencies import get_current_user, require_roles


router = APIRouter()


@router.post("/", response_model=ProductResponse, status_code=201)
def create_product(
    data: ProductCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("admin", "manager"))
):
    category = db.query(Category).filter(
        Category.id == data.category_id
    ).first()

    if not category:
        raise HTTPException(404, "Category not found")

    existing = db.query(Product).filter(
        Product.sku.ilike(data.sku.strip())
    ).first()

    if existing:
        raise HTTPException(409, "Product SKU already exists")

    product_data = data.model_dump()
    product_data["sku"] = data.sku.strip()

    product = Product(**product_data)

    db.add(product)
    db.commit()
    db.refresh(product)

    return product


@router.get("/", response_model=list[ProductResponse])
def get_products(
    search: str | None = Query(default=None, max_length=100),
    category_id: int | None = Query(default=None, gt=0),
    active_only: bool = True,
    low_stock: bool = False,
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    query = db.query(Product)

    if active_only:
        query = query.filter(Product.is_active.is_(True))

    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Product.name.ilike(term),
                Product.sku.ilike(term)
            )
        )

    if category_id is not None:
        query = query.filter(Product.category_id == category_id)

    if low_stock:
        query = query.filter(
            Product.stock_quantity <= Product.reorder_level
        )

    return query.order_by(
        Product.id.desc()
    ).offset(skip).limit(limit).all()


@router.get("/{product_id}", response_model=ProductResponse)
def get_product(
    product_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    product = db.query(Product).filter(
        Product.id == product_id
    ).first()

    if not product:
        raise HTTPException(404, "Product not found")

    return product


@router.put("/{product_id}", response_model=ProductResponse)
def update_product(
    product_id: int,
    data: ProductUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("admin", "manager"))
):
    product = db.query(Product).filter(
        Product.id == product_id
    ).first()

    if not product:
        raise HTTPException(404, "Product not found")

    updates = data.model_dump(exclude_unset=True)

    if "sku" in updates and updates["sku"] is not None:
        updates["sku"] = updates["sku"].strip()

        duplicate = db.query(Product).filter(
            Product.sku.ilike(updates["sku"]),
            Product.id != product_id
        ).first()

        if duplicate:
            raise HTTPException(409, "Product SKU already exists")

    if "category_id" in updates and updates["category_id"] is not None:
        category = db.query(Category).filter(
            Category.id == updates["category_id"]
        ).first()

        if not category:
            raise HTTPException(404, "Category not found")

    # Stock must only be changed through inventory movement APIs.
    for key, value in updates.items():
        setattr(product, key, value)

    db.commit()
    db.refresh(product)

    return product


@router.patch("/{product_id}/deactivate")
def deactivate_product(
    product_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("admin", "manager"))
):
    product = db.query(Product).filter(
        Product.id == product_id
    ).first()

    if not product:
        raise HTTPException(404, "Product not found")

    product.is_active = False
    db.commit()

    return {"message": "Product deactivated successfully"}


@router.patch("/{product_id}/activate")
def activate_product(
    product_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("admin", "manager"))
):
    product = db.query(Product).filter(
        Product.id == product_id
    ).first()

    if not product:
        raise HTTPException(404, "Product not found")

    product.is_active = True
    db.commit()

    return {"message": "Product activated successfully"}
