from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm.session import Session
from sqlalchemy import func, desc

from app.database.session import get_db
from app.routes.dependencies import get_current_user, require_roles

from app.models.user import User
from app.models.employee import Employee
from app.models.department import Department
from app.models.product import Product
from app.models.customer import Customer
from app.models.supplier import Supplier
from app.models.purchase import Purchase
from app.models.sale import Sale


router = APIRouter()


def get_count(db, model, *filters):
    return db.query(func.count(model.id)).filter(*filters).scalar() or 0


def get_sum(db, model, column, *filters):
    result = db.query(
        func.coalesce(func.sum(column), 0)
    ).filter(*filters).scalar()

    return float(result or 0)


@router.get("/summary")
def dashboard_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles("admin", "manager")
    )
):
    # HRM statistics
    total_users = get_count(db, User)
    active_employees = get_count(
        db, Employee, Employee.status == "active"
    )
    total_employees = get_count(db, Employee)
    total_departments = get_count(db, Department)

    # Inventory statistics
    total_products = get_count(
        db, Product, Product.is_active.is_(True)
    )

    low_stock_products = get_count(
        db,
        Product,
        Product.is_active.is_(True),
        Product.stock_quantity > 0,
        Product.stock_quantity <= Product.reorder_level
    )

    out_of_stock_products = get_count(
        db,
        Product,
        Product.is_active.is_(True),
        Product.stock_quantity <= 0
    )

    total_stock_units = get_sum(
        db,
        Product,
        Product.stock_quantity,
        Product.is_active.is_(True)
    )

    # Customer and supplier statistics
    total_customers = get_count(
        db, Customer, Customer.is_active == "active"
    )
    total_suppliers = get_count(
        db, Supplier, Supplier.is_active == "active"
    )

    # Sales statistics
    total_sales = get_count(
        db, Sale, Sale.status.in_(["confirmed", "completed"])
    )

    draft_sales = get_count(
        db, Sale, Sale.status == "draft"
    )

    completed_sales = get_count(
        db, Sale, Sale.status == "completed"
    )

    pending_sales = get_count(
        db, Sale, Sale.status == "confirmed"
    )

    total_revenue = get_sum(
        db,
        Sale,
        Sale.total_amount,
        Sale.status == "completed"
    )

    # Purchase statistics
    total_purchases = get_count(
        db, Purchase, Purchase.status != "cancelled"
    )

    received_purchases = get_count(
        db, Purchase, Purchase.status == "received"
    )

    pending_purchases = get_count(
        db, Purchase, Purchase.status.in_(["draft", "ordered"])
    )

    total_purchase_amount = get_sum(
        db,
        Purchase,
        Purchase.total_amount,
        Purchase.status == "received"
    )

    return {
        "hrm": {
            "total_users": total_users,
            "total_employees": total_employees,
            "active_employees": active_employees,
            "total_departments": total_departments
        },
        "inventory": {
            "total_products": total_products,
            "total_stock_units": total_stock_units,
            "low_stock_products": low_stock_products,
            "out_of_stock_products": out_of_stock_products
        },
        "parties": {
            "total_customers": total_customers,
            "total_suppliers": total_suppliers
        },
        "sales": {
            "total_sales": total_sales,
            "draft_sales": draft_sales,
            "pending_sales": pending_sales,
            "completed_sales": completed_sales,
            "total_revenue": total_revenue
        },
        "purchases": {
            "total_purchases": total_purchases,
            "pending_purchases": pending_purchases,
            "received_purchases": received_purchases,
            "total_purchase_amount": total_purchase_amount
        }
    }


@router.get("/low-stock")
def dashboard_low_stock(
    skip: int = Query(0, ge=0),
    limit: int = Query(10, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles("admin", "manager")
    )
):
    products = db.query(Product).filter(
        Product.is_active.is_(True),
        Product.stock_quantity <= Product.reorder_level
    ).order_by(
        Product.stock_quantity.asc()
    ).offset(skip).limit(limit).all()

    return {
        "total": get_count(
            db,
            Product,
            Product.is_active.is_(True),
            Product.stock_quantity <= Product.reorder_level
        ),
        "items": [
            {
                "id": product.id,
                "name": product.name,
                "sku": product.sku,
                "unit": product.unit,
                "stock_quantity": float(product.stock_quantity),
                "reorder_level": float(product.reorder_level),
                "status": (
                    "out_of_stock"
                    if product.stock_quantity <= 0
                    else "low_stock"
                )
            }
            for product in products
        ]
    }


@router.get("/recent-activities")
def dashboard_recent_activities(
    limit: int = Query(10, ge=1, le=50),
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_roles("admin", "manager")
    )
):
    recent_sales = db.query(Sale).order_by(
        desc(Sale.created_at)
    ).limit(limit).all()

    recent_purchases = db.query(Purchase).order_by(
        desc(Purchase.created_at)
    ).limit(limit).all()

    activities = []

    for sale in recent_sales:
        activities.append({
            "type": "sale",
            "id": sale.id,
            "reference": sale.invoice_number,
            "party_id": sale.customer_id,
            "amount": float(sale.total_amount),
            "status": sale.status,
            "created_at": sale.created_at
        })

    for purchase in recent_purchases:
        activities.append({
            "type": "purchase",
            "id": purchase.id,
            "reference": purchase.purchase_number,
            "party_id": purchase.supplier_id,
            "amount": float(purchase.total_amount),
            "status": purchase.status,
            "created_at": purchase.created_at
        })

    activities.sort(
        key=lambda item: item["created_at"],
        reverse=True
    )

    return {
        "total": len(activities[:limit]),
        "activities": activities[:limit]
    }
