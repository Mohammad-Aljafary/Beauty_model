import asyncio
import csv
import json

import httpx
import numpy as np
import pytest
from langchain_core.messages import AIMessage, AIMessageChunk, HumanMessage

from app.catalog import Catalog
from app.chat import ChatService
from app.main import create_app
from app.recommender import Recommender
from app.schemas import ChatRequest


def fixture_artifacts(path):
    config = {
        "n_products": 3,
        "skin_types": ["Combination", "Dry", "Normal", "Oily", "Sensitive"],
        "categories": ["Moisturizer"],
        "ingredients": ["glycerin", "fragrance"],
        "position_tiers": [[5, 1.0], [None, 0.3]],
        "w_skin": 0.45,
        "w_ing": 0.55,
    }
    (path / "config.json").write_text(json.dumps(config))
    fields = [
        "source_row",
        "Label",
        "Brand",
        "Name",
        "Price",
        "rating",
        "ingredients_tokens",
        "Combination",
        "Dry",
        "Normal",
        "Oily",
        "Sensitive",
    ]
    with (path / "products.csv").open("w", newline="") as file:
        writer = csv.DictWriter(file, fields)
        writer.writeheader()
        for product_id, name, price, ingredients in [
            (11, "First", 20, "glycerin"),
            (22, "Second", 30, "fragrance"),
            (33, "Third", 50, "glycerin|fragrance"),
        ]:
            writer.writerow(
                {
                    "source_row": product_id,
                    "Label": "Moisturizer",
                    "Brand": "Brand",
                    "Name": name,
                    "Price": price,
                    "rating": 4,
                    "ingredients_tokens": ingredients,
                    **{skin: 1 for skin in config["skin_types"]},
                }
            )
    np.save(path / "skin_pct.npy", np.array([[0.2] * 5, [0.9] * 5, [0.8] * 5]))
    np.savez(
        path / "ingredient_index.npz",
        pos=np.array([[1, 0, 1], [0, 1, 2]]),
        cos=np.array([[0.3, 0, 0.2], [0, 0.3, 0.2]]),
    )


def test_recommendations_and_grounded_chat(tmp_path):
    fixture_artifacts(tmp_path)
    tool_results_seen = []

    class FakeModel:
        def bind_tools(self, tools, tool_choice):
            assert tools[0]["function"]["name"] == "recommend_products"
            assert len(tools) == 1
            assert tool_choice == "auto"
            return self

        async def ainvoke(self, messages):
            if "Search results (JSON):\n" in messages[0].content:
                result = json.loads(
                    messages[0].content.split("Search results (JSON):\n", 1)[1]
                )[0]
                tool_results_seen.append(result)
                return AIMessage(
                    content=f"Found {len(result['recommendations']['items'])} products."
                )
            question = next(
                m.content for m in reversed(messages) if isinstance(m, HumanMessage)
            )
            if question.casefold().strip("!") == "hello":
                return AIMessage(
                    content="Hi! I can help with skincare routines and products."
                )
            if "weather" in question:
                return AIMessage(
                    content="I can help with skincare, but weather is outside my scope."
                )
            if "routine" in question:
                return AIMessage(content="Let's discuss your skincare routine.")
            args = {"price_above": 10} if "more than $10" in question else {}
            if "moisturizers" in question:
                args["category"] = "Moisturizers"
            if "serums" in question:
                args["category"] = "Serums"
            return AIMessage(
                content="",
                tool_calls=[
                    {"name": "recommend_products", "args": args, "id": "call_1"}
                ],
            )

        async def astream(self, messages):
            result = json.loads(
                messages[0].content.split("Search results (JSON):\n", 1)[1]
            )[0]
            tool_results_seen.append(result)
            yield AIMessageChunk(content="Found products.")

    app = create_app(tmp_path, lambda: ChatService(FakeModel()))

    async def run():
        async with (
            app.router.lifespan_context(app),
            httpx.AsyncClient(
                transport=httpx.ASGITransport(app=app), base_url="http://test"
            ) as client,
        ):
            assert (await client.get("/health")).json()["model_loaded"] is True
            assert (await client.get("/api/v1/products/11")).json()["name"] == "First"
            assert (await client.get("/api/v1/products/999")).status_code == 404
            greeting = await client.post("/api/v1/chat", json={"message": "Hello!"})
            assert greeting.status_code == 200
            assert greeting.json()["answer"].startswith("Hi!")
            assert greeting.json()["tool_results"] == []
            greeting_stream = await client.post(
                "/api/v1/chat/stream", json={"message": "hello"}
            )
            assert greeting_stream.status_code == 200
            assert "event: delta" in greeting_stream.text
            assert "event: done" in greeting_stream.text
            assert tool_results_seen == []
            outside = await client.post(
                "/api/v1/chat", json={"message": "What is the weather today?"}
            )
            assert outside.status_code == 200
            assert "outside my scope" in outside.json()["answer"]
            assert outside.json()["tool_results"] == []
            outside_stream = await client.post(
                "/api/v1/chat/stream", json={"message": "What is the weather today?"}
            )
            assert outside_stream.status_code == 200
            assert "outside my scope" in outside_stream.text
            assert tool_results_seen == []
            routine = await client.post(
                "/api/v1/chat", json={"message": "How can I build a skincare routine?"}
            )
            assert routine.status_code == 200
            assert "skincare routine" in routine.json()["answer"]
            assert routine.json()["tool_results"] == []
            body = {
                "skin_type": "dry",
                "category": "Moisturizer",
                "max_price": 40,
                "preferred_ingredients": ["glycerin"],
                "excluded_ingredients": ["fragrance"],
            }
            result = (await client.post("/api/v1/recommendations", json=body)).json()
            assert [x["product"]["id"] for x in result["items"]] == [11]
            assert result["total_eligible"] == 1
            answer = (
                await client.post("/api/v1/chat", json={**body, "message": "Why this?"})
            ).json()
            assert answer["recommendations"] == result
            assert tool_results_seen[-1]["recommendations"] == result
            stream = await client.post(
                "/api/v1/chat/stream", json={**body, "message": "Why this?"}
            )
            assert (
                "event: recommendations" in stream.text and "event: done" in stream.text
            )
            assert tool_results_seen[-1]["recommendations"] == result
            changed = (
                await client.post(
                    "/api/v1/chat",
                    json={
                        "skin_type": "Dry",
                        "max_price": 10,
                        "message": "Recommend products more than that",
                        "history": [
                            {
                                "role": "user",
                                "content": "Show me products under 10 dollars",
                            }
                        ],
                    },
                )
            ).json()
            assert [
                x["product"]["id"] for x in changed["recommendations"]["items"]
            ] == [22, 33, 11]
            assert changed["tool_results"][0]["filters"]["max_price"] is None
            assert changed["tool_results"][0]["filters"]["price_above"] == 10
            assert all(
                item["product"]["price"] > 10
                for item in changed["recommendations"]["items"]
            )
            plural = await client.post(
                "/api/v1/chat", json={"message": "Recommend moisturizers"}
            )
            assert plural.status_code == 200
            assert (
                plural.json()["tool_results"][0]["filters"]["category"] == "Moisturizer"
            )
            unsupported = await client.post(
                "/api/v1/chat", json={"message": "Recommend serums"}
            )
            assert unsupported.status_code == 422
            assert "Unknown category" in unsupported.json()["detail"]
            bad = await client.post(
                "/api/v1/recommendations", json={**body, "category": "Serum"}
            )
            assert bad.status_code == 422

    asyncio.run(run())


def test_artifact_alignment_is_checked(tmp_path):
    fixture_artifacts(tmp_path)
    np.save(tmp_path / "skin_pct.npy", np.zeros((2, 5)))
    with pytest.raises(ValueError, match="dimensions"):
        Recommender(Catalog(tmp_path), tmp_path)


def test_chat_tool_can_clear_and_reverse_form_filters():
    base = ChatRequest(
        message="Show me products over $10",
        max_price=10,
        preferred_ingredients=["glycerin"],
        history=[{"role": "user", "content": "Show me products under $10"}],
    )
    query = ChatService._request(
        base, {"price_above": 10, "preferred_ingredients": None}
    )
    assert query.max_price is None
    assert query.price_above == 10
    assert query.preferred_ingredients == []
    assert query.skin_type == "Combination"
