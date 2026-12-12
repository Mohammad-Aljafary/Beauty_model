import json
import logging
import os
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse

from .catalog import Catalog
from .chat import ChatService
from .recommender import Recommender
from .schemas import ChatRequest, RecommendationRequest, SkinType

logger = logging.getLogger(__name__)


def sse(event, data):
    return f"event: {event}\ndata: {json.dumps(data, ensure_ascii=False)}\n\n"


def create_app(artifact_dir=None, chat_factory=ChatService):
    @asynccontextmanager
    async def lifespan(app):
        path = artifact_dir or os.getenv("BEAUTY_ARTIFACT_DIR")
        if not path:
            raise RuntimeError(
                "Set BEAUTY_ARTIFACT_DIR to the directory containing config.json, products.csv, skin_pct.npy and ingredient_index.npz"
            )
        app.state.catalog = Catalog(Path(path))
        app.state.recommender = Recommender(app.state.catalog, Path(path))
        app.state.chat_factory = chat_factory
        yield

    app = FastAPI(title="Beauty Recommendation API", version="0.1.0", lifespan=lifespan)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")],
        allow_credentials=False,
        allow_methods=["GET", "POST"],
        allow_headers=["Content-Type"],
    )

    @app.get("/health")
    async def health(request: Request):
        return {
            "status": "ok",
            "catalog_loaded": bool(request.app.state.catalog.products),
            "model_loaded": True,
        }

    @app.get("/api/v1/categories")
    async def categories(request: Request):
        return {"items": request.app.state.recommender.categories}

    @app.get("/api/v1/ingredients")
    async def ingredients(request: Request):
        return {"items": request.app.state.recommender.config["ingredients"]}

    @app.get("/api/v1/products")
    async def products(
        request: Request,
        q: str | None = None,
        category: str | None = None,
        brand: str | None = None,
        skin_type: SkinType | None = None,
        min_price: float | None = Query(default=None, ge=0),
        max_price: float | None = Query(default=None, ge=0),
        ingredient: str | None = None,
        limit: int = Query(default=20, ge=1, le=100),
        offset: int = Query(default=0, ge=0),
    ):
        if min_price is not None and max_price is not None and min_price > max_price:
            raise HTTPException(422, "min_price must not exceed max_price")
        return request.app.state.catalog.search(
            q=q,
            category=category,
            brand=brand,
            skin_type=skin_type,
            min_price=min_price,
            max_price=max_price,
            ingredient=ingredient,
            limit=limit,
            offset=offset,
        )

    @app.get("/api/v1/products/{product_id}")
    async def product(product_id: int, request: Request):
        found = request.app.state.catalog.by_id.get(product_id)
        if found is None:
            raise HTTPException(404, "Product not found")
        return Catalog.public(found)

    def run_recommendations(request: Request, body: RecommendationRequest):
        try:
            return request.app.state.recommender.recommend(body)
        except ValueError as exc:
            raise HTTPException(422, str(exc)) from exc

    @app.post("/api/v1/recommendations")
    async def recommendations(body: RecommendationRequest, request: Request):
        return run_recommendations(request, body)

    @app.post("/api/v1/chat")
    async def chat(body: ChatRequest, request: Request):
        try:
            service = request.app.state.chat_factory()
        except RuntimeError as exc:
            raise HTTPException(503, str(exc)) from exc
        try:
            return await service.answer(
                body.message, body, request.app.state.recommender
            )
        except ValueError as exc:
            raise HTTPException(422, str(exc)) from exc
        except Exception as exc:
            logger.exception("Chat request failed")
            raise HTTPException(502, "Groq response failed") from exc

    @app.post("/api/v1/chat/stream")
    async def chat_stream(body: ChatRequest, request: Request):
        try:
            service = request.app.state.chat_factory()
        except RuntimeError as exc:
            raise HTTPException(503, str(exc)) from exc

        async def events():
            try:
                async for event, data in service.stream(
                    body.message, body, request.app.state.recommender
                ):
                    yield sse(event, data)
            except ValueError as exc:
                yield sse("error", {"message": str(exc)})
            except Exception:
                logger.exception("Chat stream failed")
                yield sse("error", {"message": "Groq response failed"})

        return StreamingResponse(events(), media_type="text/event-stream")

    return app


app = create_app()
