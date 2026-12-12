from typing import Literal

from pydantic import BaseModel, Field, field_validator, model_validator

SkinType = Literal["Combination", "Dry", "Normal", "Oily", "Sensitive"]


class RecommendationRequest(BaseModel):
    skin_type: SkinType
    category: str | None = None
    min_price: float | None = Field(default=None, ge=0)
    max_price: float | None = Field(default=None, ge=0)
    price_above: float | None = Field(default=None, ge=0)
    price_below: float | None = Field(default=None, ge=0)
    preferred_ingredients: list[str] = Field(default_factory=list, max_length=30)
    excluded_ingredients: list[str] = Field(default_factory=list, max_length=30)
    limit: int = Field(default=5, ge=1, le=20)

    @field_validator("skin_type", mode="before")
    @classmethod
    def normalize_skin_type(cls, value: str) -> str:
        if isinstance(value, str):
            return value.strip().title()
        return value

    @field_validator("category")
    @classmethod
    def clean_category(cls, value: str | None) -> str | None:
        return value.strip() if value and value.strip() else None

    @field_validator("preferred_ingredients", "excluded_ingredients")
    @classmethod
    def clean_ingredients(cls, values: list[str]) -> list[str]:
        cleaned = [value.strip().lower() for value in values]
        if any(not value or len(value) > 120 for value in cleaned):
            raise ValueError("Ingredient names must be 1 to 120 characters")
        return list(dict.fromkeys(cleaned))

    @model_validator(mode="after")
    def price_range(self):
        if (
            self.min_price is not None
            and self.max_price is not None
            and self.min_price > self.max_price
        ):
            raise ValueError("min_price must not exceed max_price")
        return self


class ChatTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=2000)


class ChatRequest(RecommendationRequest):
    skin_type: SkinType = "Combination"
    message: str = Field(min_length=1, max_length=2000)
    history: list[ChatTurn] = Field(default_factory=list, max_length=8)

    @field_validator("message")
    @classmethod
    def clean_message(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Message cannot be blank")
        return value
