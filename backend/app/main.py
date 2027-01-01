
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from fastapi.staticfiles import StaticFiles
from pathlib import Path

from app.database.session import engine
from app.routes import (
    auth,
    departments,
    designations,
    employees,
    categories,
    products,
    inventory,
    customers,
    suppliers,
    purchases,
    sales,
    dashboard,
    product_tools,
)

app = FastAPI(
    title="Mini ERP Management System",
    description="Enterprise Resource Planning API",
    version="1.0.0"
)

Path("uploads/products").mkdir(parents=True, exist_ok=True)

app.mount(
    "/uploads",
    StaticFiles(directory="uploads"),
    name="uploads"
)

app.include_router(product_tools.router, prefix="/api")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(departments.router, prefix="/api/departments", tags=["Departments"])
app.include_router(designations.router, prefix="/api/designations", tags=["Designations"])
app.include_router(employees.router, prefix="/api/employees", tags=["Employees"])
app.include_router(categories.router, prefix="/api/categories", tags=["Categories"])
app.include_router(products.router, prefix="/api/products", tags=["Products"])
app.include_router(inventory.router, prefix="/api/inventory", tags=["Inventory"])
app.include_router(customers.router, prefix="/api/customers", tags=["Customers"])
app.include_router(suppliers.router, prefix="/api/suppliers", tags=["Suppliers"])

app.include_router(
    purchases.router,
    prefix="/api/purchases",
    tags=["Purchase Management"]
)

app.include_router(
    sales.router,
    prefix="/api/sales",
    tags=["Sales & Invoices"]
)

app.include_router(
    dashboard.router,
    prefix="/api/dashboard",
    tags=["Dashboard & Analytics"]
)


@app.get("/")
def home():
    return {
        "message": "Mini ERP Management System API is running!",
        "status": "success"
    }


@app.get("/health")
def health_check():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))

        return {
            "status": "healthy",
            "database": "connected"
        }

    except Exception:
        return {
            "status": "unhealthy",
            "database": "disconnected"
        }
