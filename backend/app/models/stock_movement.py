
from sqlalchemy import (
    Column, Integer, String, Numeric,
    ForeignKey, DateTime
)
from sqlalchemy.sql import func

from app.database.session import Base


class StockMovement(Base):
    __tablename__ = "stock_movements"

    id = Column(Integer, primary_key=True, index=True)

    product_id = Column(
        Integer,
        ForeignKey("products.id"),
        nullable=False
    )

    movement_type = Column(String(20), nullable=False)
    quantity = Column(Numeric(12, 2), nullable=False)

    reference_type = Column(String(30), nullable=True)
    reference_id = Column(Integer, nullable=True)

    remarks = Column(String(255), nullable=True)

    created_by = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=True
    )

    created_at = Column(DateTime(timezone=True), server_default=func.now())
