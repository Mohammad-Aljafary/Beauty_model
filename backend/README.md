# Beauty Recommendation API

FastAPI serves the catalog, rankings from the provided artifact bundle, and Groq GPT OSS explanations through LangChain. In chat, the language model calls `recommend_products` with filters from the customer's message; the recommendation service selects and ranks products, then returns them for the language model to explain.

## Run locally

```bash
cd backend
uv sync --extra test
cp .env.example .env
# Edit .env with your artifact directory and GROQ_API_KEY.
uv run --env-file .env uvicorn app.main:app --reload
```

The provided artifact directory is `/home/mohammad-boom/Downloads/beauty_artifacts`. It must contain `config.json`, `products.csv`, `skin_pct.npy`, and `ingredient_index.npz`. The API loads and checks these files at startup. The Groq key is needed for chat; catalog and recommendations run without it. API docs are at `http://localhost:8000/docs`.

The bundle contains precomputed skin rankings and ingredient indices, rather than a serialized estimator. The API uses the bundle's catalog order to align rows with the arrays. With no preferred ingredients, products are ordered by the skin rank from `skin_pct.npy`. With preferences, the API combines skin rank and ingredient similarity using `w_skin`, `w_ing`, and `position_tiers` from `config.json`. An excluded curated ingredient is matched through the index; other exclusion terms are matched literally against catalog ingredient tokens. Unknown preference terms are returned in the response so the user can see that they did not affect the ranking.

The score is relative and exploratory. It does not measure clinical compatibility or safety.

## Endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/health` | Catalog and model readiness |
| GET | `/api/v1/categories` | Available product categories |
| GET | `/api/v1/ingredients` | Indexed ingredient preferences |
| GET | `/api/v1/products` | Catalog search and pagination |
| GET | `/api/v1/products/{id}` | One product |
| POST | `/api/v1/recommendations` | Ranked products |
| POST | `/api/v1/chat` | Call the recommendation tool, then answer from its results |
| POST | `/api/v1/chat/stream` | SSE events: `recommendations`, `delta`, `done`, or `error` |

Example recommendation request (add `message` for chat):

```json
{
  "skin_type": "Dry",
  "category": "Moisturizer",
  "max_price": 40,
  "preferred_ingredients": ["glycerin"],
  "excluded_ingredients": ["fragrance"],
  "limit": 5
}
```

Chat can also be called without a form profile: `{"message":"Recommend cleansers for dry skin over $10"}`. It defaults to Combination skin if no skin type is supplied. A form profile is a starting point; chat may replace its filters. For example, a form `max_price` of 10 does not limit a chat request for products over $10. The tool supports inclusive `min_price`/`max_price` and strict `price_above`/`price_below`. Chat requests may include up to eight prior `history` entries with `role` (`user` or `assistant`) and `content` for follow-up references. Chat responses include the filters actually used and the recommendation results in `tool_results`.

The language model responds conversationally to greetings and general skincare routine questions. A prompt guardrail tells it to decline requests outside skincare routines and cosmetic products. Product questions use the recommendation tool; greetings and unrelated requests do not use fixed application responses.

The backend returns 422 for invalid preferences, 503 when chat lacks a Groq key, and 502 when Groq fails. For streaming, errors after the response begins arrive as an `error` SSE event.

Category names are matched case insensitively, and common plurals such as `cleansers` are accepted. Unsupported categories return a clear 422 response.

Run tests with `uv run --extra test pytest -q`.
