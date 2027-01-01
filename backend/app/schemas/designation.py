
from pydantic import BaseModel, ConfigDict, Field


class DesignationCreate(BaseModel):
    title: str = Field(min_length=2, max_length=100)
    department_id: int
    description: str | None = Field(default=None, max_length=255)


class DesignationUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=100)
    department_id: int | None = None
    description: str | None = Field(default=None, max_length=255)


class DesignationResponse(BaseModel):
    id: int
    title: str
    department_id: int
    description: str | None

    model_config = ConfigDict(from_attributes=True)
