
from sqlalchemy import (
    Column, Integer, String, Numeric,
    Boolean, ForeignKey, DateTime
)
from sqlalchemy.sql import func

from app.database.session import Base


class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(150), nullable=False)
    sku = Column(String(50), unique=True, nullable=False, index=True)

    category_id = Column(
        Integer,
        ForeignKey("categories.id"),
        nullable=False
    )

    description = Column(String(500), nullable=True)
    unit = Column(String(30), default="piece", nullable=False)

    cost_price = Column(Numeric(12, 2), default=0, nullable=False)
    selling_price = Column(Numeric(12, 2), default=0, nullable=False)

    stock_quantity = Column(Numeric(12, 2), default=0, nullable=False)
    reorder_level = Column(Numeric(12, 2), default=10, nullable=False)

    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
