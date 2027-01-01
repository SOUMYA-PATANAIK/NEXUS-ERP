
from datetime import date, datetime
from decimal import Decimal
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field, model_validator


class PurchaseItemCreate(BaseModel):
    product_id: int
    quantity: Decimal = Field(gt=0)
    unit_price: Decimal = Field(ge=0)
    tax_rate: Decimal = Field(default=Decimal("0"), ge=0, le=100)


class PurchaseCreate(BaseModel):
    supplier_id: int
    purchase_date: date
    expected_date: Optional[date] = None
    notes: Optional[str] = None
    items: list[PurchaseItemCreate] = Field(min_length=1)

    @model_validator(mode="after")
    def validate_items(self):
        product_ids = [item.product_id for item in self.items]
        if len(product_ids) != len(set(product_ids)):
            raise ValueError("Duplicate products are not allowed")
        if self.expected_date and self.expected_date < self.purchase_date:
            raise ValueError("Expected date cannot be before purchase date")
        return self


class PurchaseUpdate(BaseModel):
    supplier_id: Optional[int] = None
    purchase_date: Optional[date] = None
    expected_date: Optional[date] = None
    notes: Optional[str] = None
    items: Optional[list[PurchaseItemCreate]] = Field(default=None, min_length=1)

    @model_validator(mode="after")
    def validate_items(self):
        if self.items is not None:
            product_ids = [item.product_id for item in self.items]
            if len(product_ids) != len(set(product_ids)):
                raise ValueError("Duplicate products are not allowed")
        return self


class PurchaseItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    product_id: int
    quantity: Decimal
    unit_price: Decimal
    tax_rate: Decimal
    line_total: Decimal


class PurchaseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    purchase_number: str
    supplier_id: int
    purchase_date: date
    expected_date: Optional[date]
    subtotal: Decimal
    tax_amount: Decimal
    total_amount: Decimal
    status: str
    notes: Optional[str]
    created_by: int
    created_at: Optional[datetime]
    items: list[PurchaseItemResponse] = []
