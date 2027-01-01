
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class StockMovementCreate(BaseModel):
    product_id: int = Field(gt=0)

    movement_type: Literal[
        "stock_in",
        "stock_out",
        "adjustment"
    ]

    quantity: Decimal | None = Field(default=None, gt=0)
    target_quantity: Decimal | None = Field(default=None, ge=0)

    reference_type: str | None = Field(default=None, max_length=30)
    reference_id: int | None = Field(default=None, gt=0)
    remarks: str | None = Field(default=None, max_length=255)


class StockMovementResponse(BaseModel):
    id: int
    product_id: int
    movement_type: str
    quantity: Decimal
    reference_type: str | None
    reference_id: int | None
    remarks: str | None
    created_by: int | None

    model_config = ConfigDict(from_attributes=True)


class StockSummary(BaseModel):
    total_products: int
    total_stock_units: Decimal
    low_stock_products: int
    out_of_stock_products: int
