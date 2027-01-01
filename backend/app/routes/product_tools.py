import os
import csv
import io
import uuid
import base64

from pathlib import Path
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from openpyxl import Workbook, load_workbook
from barcode import Code128
from barcode.writer import ImageWriter
import qrcode

from app.database.session import get_db
from app.models.product import Product
from app.models.category import Category
from app.models.product_image import ProductImage


router = APIRouter(prefix="/product-tools", tags=["Product Tools"])

UPLOAD_DIR = Path("uploads/products")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
MAX_IMAGE_SIZE = 5 * 1024 * 1024


def product_row(product):
    return {
        "id": product.id,
        "name": product.name,
        "sku": product.sku,
        "category_id": product.category_id,
        "description": product.description or "",
        "unit": product.unit,
        "cost_price": float(product.cost_price or 0),
        "selling_price": float(product.selling_price or 0),
        "stock_quantity": float(product.stock_quantity or 0),
        "reorder_level": float(product.reorder_level or 0),
        "is_active": product.is_active
    }


# ---------------- EXPORT TEMPLATE ----------------

@router.get("/template")
def download_import_template():
    wb = Workbook()
    ws = wb.active
    ws.title = "Products"

    ws.append([
        "name", "sku", "category_id", "description",
        "unit", "cost_price", "selling_price",
        "stock_quantity", "reorder_level"
    ])

    ws.append([
        "Wireless Mouse", "MOU-1001", 1, "Wireless mouse",
        "piece", 400, 599, 20, 5
    ])

    output = io.BytesIO()
    wb.save(output)
    output.seek(0)

    return StreamingResponse(
        output,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=product_template.xlsx"}
    )


# ---------------- EXPORT EXCEL ----------------

@router.get("/export/excel")
def export_products_excel(db: Session = Depends(get_db)):
    products = db.query(Product).all()

    wb = Workbook()
    ws = wb.active
    ws.title = "Inventory"

    headers = [
        "id", "name", "sku", "category_id", "description",
        "unit", "cost_price", "selling_price",
        "stock_quantity", "reorder_level", "is_active"
    ]
    ws.append(headers)

    for product in products:
        row = product_row(product)
        ws.append([row.get(header) for header in headers])

    output = io.BytesIO()
    wb.save(output)
    output.seek(0)

    return StreamingResponse(
        output,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=inventory.xlsx"}
    )


# ---------------- EXPORT CSV ----------------

@router.get("/export/csv")
def export_products_csv(db: Session = Depends(get_db)):
    products = db.query(Product).all()

    output = io.StringIO()
    headers = [
        "id", "name", "sku", "category_id", "description",
        "unit", "cost_price", "selling_price",
        "stock_quantity", "reorder_level", "is_active"
    ]

    writer = csv.DictWriter(output, fieldnames=headers)
    writer.writeheader()

    for product in products:
        writer.writerow(product_row(product))

    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=inventory.csv"}
    )


# ---------------- IMPORT EXCEL / CSV ----------------

@router.post("/import")
async def import_products(
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    extension = Path(file.filename or "").suffix.lower()

    if extension not in {".xlsx", ".csv"}:
        raise HTTPException(400, "Only XLSX and CSV files are supported")

    content = await file.read()

    try:
        if extension == ".xlsx":
            wb = load_workbook(io.BytesIO(content), data_only=True)
            ws = wb.active
            rows = list(ws.iter_rows(values_only=True))

            if not rows:
                raise HTTPException(400, "Excel file is empty")

            headers = [str(value).strip().lower() if value is not None else "" for value in rows[0]]
            records = [
                dict(zip(headers, row))
                for row in rows[1:]
                if any(value is not None for value in row)
            ]

        else:
            text = content.decode("utf-8-sig")
            records = list(csv.DictReader(io.StringIO(text)))

    except HTTPException:
        raise
    except Exception:
        raise HTTPException(400, "Unable to read the uploaded file")

    required = {
        "name", "sku", "category_id", "cost_price",
        "selling_price", "stock_quantity", "reorder_level"
    }

    if not records:
        raise HTTPException(400, "No product rows found")

    normalized = []
    errors = []
    seen_skus = set()

    for index, record in enumerate(records, start=2):
        record = {
            str(key).strip().lower(): value
            for key, value in record.items()
            if key is not None
        }

        missing = required - set(record.keys())
        if missing:
            errors.append({
                "row": index,
                "error": f"Missing columns: {', '.join(sorted(missing))}"
            })
            continue

        try:
            name = str(record["name"]).strip()
            sku = str(record["sku"]).strip()
            category_id = int(record["category_id"])

            if not name or not sku:
                raise ValueError("Name and SKU are required")

            if sku in seen_skus:
                raise ValueError("Duplicate SKU inside uploaded file")

            seen_skus.add(sku)

            category = db.query(Category).filter(
                Category.id == category_id
            ).first()

            if not category:
                raise ValueError(f"Category ID {category_id} does not exist")

            if db.query(Product).filter(Product.sku == sku).first():
                raise ValueError(f"SKU {sku} already exists")

            cost_price = float(record["cost_price"])
            selling_price = float(record["selling_price"])
            stock_quantity = float(record["stock_quantity"])
            reorder_level = float(record["reorder_level"])

            if min(cost_price, selling_price, stock_quantity, reorder_level) < 0:
                raise ValueError("Prices and stock values cannot be negative")

            normalized.append({
                "name": name,
                "sku": sku,
                "category_id": category_id,
                "description": str(record.get("description") or ""),
                "unit": str(record.get("unit") or "piece"),
                "cost_price": cost_price,
                "selling_price": selling_price,
                "stock_quantity": stock_quantity,
                "reorder_level": reorder_level
            })

        except Exception as exc:
            errors.append({"row": index, "error": str(exc)})

    imported = 0

    try:
        for item in normalized:
            db.add(Product(**item))
            imported += 1

        db.commit()

    except Exception:
        db.rollback()
        raise HTTPException(500, "Import failed. No products were imported.")

    return {
        "message": "Import completed",
        "imported": imported,
        "failed": len(errors),
        "errors": errors
    }


# ---------------- UPLOAD PRODUCT IMAGE ----------------

@router.post("/{product_id}/images")
async def upload_product_image(
    product_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    product = db.query(Product).filter(Product.id == product_id).first()

    if not product:
        raise HTTPException(404, "Product not found")

    extension = Path(file.filename or "").suffix.lower()

    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(400, "Only JPG, PNG and WEBP images are allowed")

    content = await file.read()

    if not content or len(content) > MAX_IMAGE_SIZE:
        raise HTTPException(400, "Image must be smaller than 5 MB")

    filename = f"{uuid.uuid4().hex}{extension}"
    destination = UPLOAD_DIR / filename
    destination.write_bytes(content)

    image = ProductImage(
        product_id=product_id,
        image_url=f"/uploads/products/{filename}",
        file_name=file.filename or filename
    )

    try:
        db.add(image)
        db.commit()
        db.refresh(image)
    except Exception:
        db.rollback()
        destination.unlink(missing_ok=True)
        raise HTTPException(500, "Image upload failed")

    return {
        "id": image.id,
        "product_id": image.product_id,
        "image_url": image.image_url,
        "file_name": image.file_name
    }


# ---------------- GET PRODUCT IMAGES ----------------

@router.get("/{product_id}/images")
def get_product_images(product_id: int, db: Session = Depends(get_db)):
    product = db.query(Product).filter(Product.id == product_id).first()

    if not product:
        raise HTTPException(404, "Product not found")

    images = db.query(ProductImage).filter(
        ProductImage.product_id == product_id
    ).order_by(ProductImage.id.desc()).all()

    return [
        {
            "id": image.id,
            "product_id": image.product_id,
            "image_url": image.image_url,
            "file_name": image.file_name
        }
        for image in images
    ]


# ---------------- DELETE PRODUCT IMAGE ----------------

@router.delete("/images/{image_id}")
def delete_product_image(image_id: int, db: Session = Depends(get_db)):
    image = db.query(ProductImage).filter(ProductImage.id == image_id).first()

    if not image:
        raise HTTPException(404, "Image not found")

    file_path = Path("uploads/products") / Path(image.image_url).name

    db.delete(image)
    db.commit()

    file_path.unlink(missing_ok=True)

    return {"message": "Image deleted successfully"}


# ---------------- BARCODE AND QR CODE ----------------

@router.get("/{product_id}/codes")
def generate_product_codes(product_id: int, db: Session = Depends(get_db)):
    product = db.query(Product).filter(Product.id == product_id).first()

    if not product:
        raise HTTPException(404, "Product not found")

    barcode_buffer = io.BytesIO()
    barcode = Code128(product.sku, writer=ImageWriter())
    barcode.write(barcode_buffer, options={"write_text": True})

    barcode_base64 = base64.b64encode(
        barcode_buffer.getvalue()
    ).decode("utf-8")

    qr = qrcode.make(
        f"Product: {product.name}\nSKU: {product.sku}\nProduct ID: {product.id}"
    )

    qr_buffer = io.BytesIO()
    qr.save(qr_buffer, format="PNG")

    qr_base64 = base64.b64encode(
        qr_buffer.getvalue()
    ).decode("utf-8")

    return {
        "product_id": product.id,
        "name": product.name,
        "sku": product.sku,
        "barcode": f"data:image/png;base64,{barcode_base64}",
        "qr_code": f"data:image/png;base64,{qr_base64}"
    }