
from pydantic import BaseModel, ConfigDict, EmailStr, Field


class SupplierCreate(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    email: EmailStr | None = None
    phone: str | None = Field(default=None, max_length=20)
    address: str | None = Field(default=None, max_length=500)
    company_name: str | None = Field(default=None, max_length=150)


class SupplierUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=150)
    email: EmailStr | None = None
    phone: str | None = Field(default=None, max_length=20)
    address: str | None = Field(default=None, max_length=500)
    company_name: str | None = Field(default=None, max_length=150)
    is_active: str | None = Field(
        default=None,
        pattern="^(active|inactive)$"
    )


class SupplierResponse(BaseModel):
    id: int
    name: str
    email: str | None
    phone: str | None
    address: str | None
    company_name: str | None
    is_active: str

    model_config = ConfigDict(from_attributes=True)
