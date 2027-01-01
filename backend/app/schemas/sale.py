
from datetime import date, datetime
from decimal import Decimal
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field, model_validator


class SaleItemCreate(BaseModel):
    product_id: int
    quantity: Decimal = Field(gt=0)
    unit_price: Decimal = Field(ge=0)
    tax_rate: Decimal = Field(default=Decimal("0"), ge=0, le=100)


class SaleCreate(BaseModel):
    customer_id: int
    sale_date: date
    due_date: Optional[date] = None
    notes: Optional[str] = None
    items: list[SaleItemCreate] = Field(min_length=1)

    @model_validator(mode="after")
    def validate_sale(self):
        product_ids = [item.product_id for item in self.items]

        if len(product_ids) != len(set(product_ids)):
            raise ValueError("Duplicate products are not allowed")

        if self.due_date and self.due_date < self.sale_date:
            raise ValueError("Due date cannot be before sale date")

        return self


class SaleUpdate(BaseModel):
    customer_id: Optional[int] = None
    sale_date: Optional[date] = None
    due_date: Optional[date] = None
    notes: Optional[str] = None
    items: Optional[list[SaleItemCreate]] = Field(default=None, min_length=1)

    @model_validator(mode="after")
    def validate_items(self):
        if self.items is not None:
            product_ids = [item.product_id for item in self.items]

            if len(product_ids) != len(set(product_ids)):
                raise ValueError("Duplicate products are not allowed")

        return self


class SaleItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    product_id: int
    quantity: Decimal
    unit_price: Decimal
    tax_rate: Decimal
    line_total: Decimal


class SaleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    invoice_number: str
    customer_id: int
    sale_date: date
    due_date: Optional[date]
    subtotal: Decimal
    tax_amount: Decimal
    total_amount: Decimal
    status: str
    notes: Optional[str]
    created_by: int
    created_at: Optional[datetime]
    items: list[SaleItemResponse] = []
