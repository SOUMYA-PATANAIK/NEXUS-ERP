
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class ProductCreate(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    sku: str = Field(min_length=2, max_length=50)
    category_id: int = Field(gt=0)

    description: str | None = Field(default=None, max_length=500)
    unit: str = Field(default="piece", max_length=30)

    cost_price: Decimal = Field(default=0, ge=0)
    selling_price: Decimal = Field(default=0, ge=0)

    reorder_level: Decimal = Field(default=10, ge=0)


class ProductUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=150)
    sku: str | None = Field(default=None, min_length=2, max_length=50)
    category_id: int | None = Field(default=None, gt=0)

    description: str | None = Field(default=None, max_length=500)
    unit: str | None = Field(default=None, max_length=30)

    cost_price: Decimal | None = Field(default=None, ge=0)
    selling_price: Decimal | None = Field(default=None, ge=0)
    reorder_level: Decimal | None = Field(default=None, ge=0)

    is_active: bool | None = None


class ProductResponse(BaseModel):
    id: int
    name: str
    sku: str
    category_id: int
    description: str | None
    unit: str
    cost_price: Decimal
    selling_price: Decimal
    stock_quantity: Decimal
    reorder_level: Decimal
    is_active: bool

    model_config = ConfigDict(from_attributes=True)
