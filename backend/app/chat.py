import json
import os
import re

from langchain_core.messages import AIMessage, HumanMessage, SystemMessage
from langchain_groq import ChatGroq
from pydantic import BaseModel, Field

from .schemas import ChatRequest, RecommendationRequest, SkinType


class RecommendationQuery(BaseModel):
    """Rank catalog products for the customer's current request."""

    skin_type: SkinType | None = Field(
        default=None,
        description="Skin type to rank for; omit to use the current profile",
    )
    category: str | None = Field(
        default=None, description="Catalog category; null clears the current category"
    )
    min_price: float | None = Field(
        default=None, ge=0, description="Inclusive minimum price; null clears it"
    )
    max_price: float | None = Field(
        default=None, ge=0, description="Inclusive maximum price; null clears it"
    )
    price_above: float | None = Field(
        default=None,
        ge=0,
        description="Strictly greater than this price, for requests like 'over $10'",
    )
    price_below: float | None = Field(
        default=None,
        ge=0,
        description="Strictly less than this price, for requests like 'under $10'",
    )
    preferred_ingredients: list[str] | None = Field(
        default=None,
        max_length=30,
        description="Preferred ingredients; null clears current preferences",
    )
    excluded_ingredients: list[str] | None = Field(
        default=None,
        max_length=30,
        description="Ingredients to exclude; null clears current exclusions",
    )
    limit: int | None = Field(
        default=None, ge=1, le=10, description="Maximum number of ranked products"
    )


RECOMMEND_TOOL = {
    "type": "function",
    "function": {
        "name": "recommend_products",
        "description": "Run the recommendation model on the catalog with the requested skin type, category, price, and ingredient filters. Use this for every recommendation or question about products. Fields not supplied use the current form profile; explicit null clears a form filter.",
        "parameters": RecommendationQuery.model_json_schema(),
    },
}

SYSTEM = """You are a friendly skincare and cosmetic product assistant. Reply conversationally to greetings and explain how you can help. You can discuss skincare routines in general, but do not diagnose conditions or make medical claims. If the latest request is unrelated to skincare routines or cosmetic products, politely decline in your own words, say it is outside your scope, and invite a skincare question. Do not call a tool for greetings, general routine questions, or unrelated requests.

For a product recommendation, product comparison, or question about a catalog product, call recommend_products before answering. Never invent product facts from memory. The form profile is only a starting point, not a fixed limit:
{profile}
Available catalog categories: {categories}

Interpret the customer's latest message as the active request. Earlier conversation messages may clarify references such as 'that price', but they are not evidence about any product. Override conflicting form filters. For example, if the form says max_price=10 and the customer asks for products over $10, call the tool with price_above=10 and max_price=null. For 'under $10', use price_below=10. You may call the tool up to three times to compare different searches.

When answering from product results, use ONLY the returned products and fields. Never invent a product, price, ingredient, skin benefit, safety claim, or model score. Skin tags are catalog labels, not proof of suitability. If there are no matching products, say so. Do not claim clinical compatibility. Use concise Markdown with short paragraphs and bullets; no tables or raw HTML."""

FINAL_SYSTEM = """The product search is complete. Write a text answer to the customer's latest question using ONLY the search results below. Do not call any function or request another search. Never invent a product, price, ingredient, skin benefit, safety claim, or score. Describe products as 'ranked for' the requested skin type, never as 'suitable for', 'good for', or 'effective for' it. Skin tags are catalog labels, not proof of suitability; mention a tag only when it actually appears in that product's skin_type_tags. If no products match, say so. The scores are relative and exploratory, not clinical compatibility. Use concise Markdown with short paragraphs and bullets; no tables or raw HTML.

Search results (JSON):
{results}"""


class ChatService:
    def __init__(self, model=None):
        if model is None:
            if not os.getenv("GROQ_API_KEY"):
                raise RuntimeError("GROQ_API_KEY is required for chat")
            model = ChatGroq(
                model=os.getenv("GROQ_MODEL", "openai/gpt-oss-120b"), temperature=0
            )
        self.model = model
        self.tool_model = model.bind_tools([RECOMMEND_TOOL], tool_choice="auto")

    @staticmethod
    def _price_amount(text: str):
        match = re.search(
            r"(?:\$\s*|USD\s*)(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*(?:dollars|USD)\b",
            text,
            re.IGNORECASE,
        )
        return float(match.group(1) or match.group(2)) if match else None

    @staticmethod
    def _price_followup(base: ChatRequest, message: str):
        higher = re.search(
            r"\b(more than|over|above|greater than|higher than)\b",
            message,
            re.IGNORECASE,
        )
        lower = re.search(
            r"\b(less than|under|below|cheaper than)\b", message, re.IGNORECASE
        )
        if bool(higher) == bool(lower):
            return {}
        amount = ChatService._price_amount(message)
        if amount is None and re.search(r"\bthat\b", message, re.IGNORECASE):
            for turn in reversed(base.history):
                if turn.role == "user":
                    amount = ChatService._price_amount(turn.content)
                    if amount is not None:
                        break
        threshold = (
            amount
            if amount is not None
            else (base.max_price if higher else base.min_price)
        )
        if threshold is None:
            return {}
        return (
            {"price_above": threshold, "max_price": None, "price_below": None}
            if higher
            else {"price_below": threshold, "min_price": None, "price_above": None}
        )

    @staticmethod
    def _request(base: ChatRequest, args: dict, message: str = ""):
        overrides = RecommendationQuery.model_validate(args).model_dump(
            exclude_unset=True
        )
        overrides.update(ChatService._price_followup(base, message))
        values = base.model_dump(exclude={"message", "history"})
        # A new price direction replaces a conflicting limit inherited from the form.
        lower = max(
            (
                overrides[key]
                for key in ("price_above", "min_price")
                if overrides.get(key) is not None
            ),
            default=None,
        )
        upper = min(
            (
                overrides[key]
                for key in ("price_below", "max_price")
                if overrides.get(key) is not None
            ),
            default=None,
        )
        if lower is not None:
            for key in ("max_price", "price_below"):
                if (
                    key not in overrides
                    and values.get(key) is not None
                    and lower >= values[key]
                ):
                    values[key] = None
        if upper is not None:
            for key in ("min_price", "price_above"):
                if (
                    key not in overrides
                    and values.get(key) is not None
                    and upper <= values[key]
                ):
                    values[key] = None
        values.update(overrides)
        if values.get("skin_type") is None:
            values["skin_type"] = base.skin_type
        for key in ("preferred_ingredients", "excluded_ingredients"):
            if values.get(key) is None:
                values[key] = []
        if values.get("limit") is None:
            values["limit"] = 5
        return RecommendationRequest.model_validate(values)

    async def _prepare(self, message: str, profile: ChatRequest, recommender):
        messages = [
            SystemMessage(
                content=SYSTEM.format(
                    profile=json.dumps(
                        profile.model_dump(exclude={"message", "history"}),
                        ensure_ascii=False,
                    ),
                    categories=json.dumps(recommender.categories, ensure_ascii=False),
                )
            ),
        ]
        messages.extend(
            HumanMessage(content=turn.content)
            if turn.role == "user"
            else AIMessage(content=turn.content)
            for turn in profile.history
        )
        messages.append(HumanMessage(content=message))
        tool_reply = await self.tool_model.ainvoke(messages)
        calls = tool_reply.tool_calls
        if not calls:
            if (
                not isinstance(tool_reply.content, str)
                or not tool_reply.content.strip()
            ):
                raise RuntimeError("Groq returned no answer")
            return tool_reply.content, None
        if len(calls) > 3:
            raise RuntimeError("Too many recommendation tool calls")
        tool_results = []
        for call in calls:
            if call["name"] != "recommend_products":
                raise RuntimeError("Unexpected tool requested")
            query = self._request(profile, call["args"], message)
            query.category = recommender.normalize_category(query.category)
            recommendations = recommender.recommend(query)
            result = {"filters": query.model_dump(), "recommendations": recommendations}
            tool_results.append(result)
        return None, tool_results

    @staticmethod
    def _final_messages(message: str, tool_results):
        return [
            SystemMessage(
                content=FINAL_SYSTEM.format(
                    results=json.dumps(tool_results, ensure_ascii=False)
                )
            ),
            HumanMessage(content=message),
        ]

    async def answer(self, message: str, profile: ChatRequest, recommender):
        direct_answer, tool_results = await self._prepare(message, profile, recommender)
        if direct_answer is not None:
            return {
                "answer": direct_answer,
                "recommendations": None,
                "tool_results": [],
            }
        reply = await self.model.ainvoke(self._final_messages(message, tool_results))
        if not isinstance(reply.content, str) or not reply.content.strip():
            raise RuntimeError("Groq returned no answer")
        return {
            "answer": reply.content,
            "recommendations": tool_results[0]["recommendations"],
            "tool_results": tool_results,
        }

    async def stream(self, message: str, profile: ChatRequest, recommender):
        direct_answer, tool_results = await self._prepare(message, profile, recommender)
        if direct_answer is not None:
            yield "delta", {"text": direct_answer}
            yield "done", {}
            return
        for result in tool_results:
            yield "recommendations", result
        async for chunk in self.model.astream(
            self._final_messages(message, tool_results)
        ):
            if isinstance(chunk.content, str) and chunk.content:
                yield "delta", {"text": chunk.content}
        yield "done", {}
