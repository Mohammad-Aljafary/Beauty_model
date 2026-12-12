# Beauty Model

Beauty Model is a full-stack cosmetic product recommender. It combines a React
product-discovery website with a FastAPI backend that ranks cosmetic products
from a precomputed catalog, skin-type affinity data, and ingredient index.

The application provides:

- Skin-type and ingredient preference selection
- Catalog search by product name, brand, category, price, and ingredient
- Ranked product recommendations
- A conversational skincare assistant powered by Groq and LangChain
- Streaming assistant responses through Server-Sent Events
- GSAP-driven, responsive frontend scenes

## Tech stack

| Area | Technology |
| --- | --- |
| Frontend | React 18, Vite 8, GSAP, React Markdown |
| Backend | Python 3.11+, FastAPI, Uvicorn, Pydantic |
| Data and ranking | NumPy, precomputed catalog artifacts |
| AI chat | LangChain Groq integration |
| Backend tooling | `uv`, pytest, Ruff |

## Repository structure

```text
Beauty_model/
├── backend/
│   ├── app/
│   │   ├── main.py         # FastAPI application and routes
│   │   ├── catalog.py      # Product catalog loading and search
│   │   ├── recommender.py  # Ingredient and skin-type ranking
│   │   ├── chat.py         # Groq/LangChain assistant behavior
│   │   └── schemas.py      # Request and response validation
│   └── tests/              # API and chat integration tests
├── frontend/
│   ├── src/components/     # Page and interactive UI components
│   ├── src/animations/     # GSAP scroll animations
│   └── src/data/           # Frontend content data
├── beauty_artifacts/       # Runtime catalog and ranking artifacts
├── prepared/               # Prepared datasets and manifests
├── feature_engineering_output/
└── *.ipynb                 # Data exploration and preprocessing notebooks
```

## Prerequisites

- Python 3.11 or newer
- [uv](https://docs.astral.sh/uv/) for Python environment and dependency management
- Node.js 20.19+ on Node 20, or 22.12+
- npm
- A Groq API key only if the conversational assistant is used

## Quick start

The runtime artifacts are already included in `beauty_artifacts/`. Start the
backend and frontend in separate terminals.

### 1. Configure and start the backend

```bash
cd backend
uv sync --extra test
cp .env.example .env
```

Edit `backend/.env` and set `BEAUTY_ARTIFACT_DIR` to the absolute path of
`beauty_artifacts`. The bundled repository path can be used on this machine:

```dotenv
BEAUTY_ARTIFACT_DIR=/home/mohammad-boom/Beauty_model/beauty_artifacts
GROQ_API_KEY=your_groq_key
GROQ_MODEL=openai/gpt-oss-120b
FRONTEND_ORIGIN=http://localhost:5173
```

`GROQ_API_KEY` is optional for catalog search and form-based recommendations,
but required for the chat assistant.

Start the API:

```bash
uv run --env-file .env uvicorn app.main:app --reload
```

The API runs at `http://localhost:8000`. Interactive documentation is available
at `http://localhost:8000/docs`.

### 2. Start the frontend

```bash
cd frontend
npm ci
npm run dev
```

Open the local URL printed by Vite, normally `http://localhost:5173`.

By default, the frontend calls `http://localhost:8000`. To use another API
origin, set `VITE_API_URL` before starting Vite:

```bash
VITE_API_URL=https://api.example.com npm run dev
```

## Runtime artifacts

The backend requires an artifact directory containing:

- `config.json`
- `products.csv`
- `skin_pct.npy`
- `ingredient_index.npz`

The API loads these files at startup and validates their dimensions. The
catalog is not a standalone machine-learning estimator: product rankings use
precomputed skin affinity values and ingredient position/similarity indices.

The included bundle contains 1,263 products and supports:

- Combination, Dry, Normal, Oily, and Sensitive skin types
- Cleanser, Eye cream, Face Mask, Moisturizer, Sun protect, and Treatment categories
- Preferred and excluded curated ingredients

## API overview

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Check API and catalog readiness |
| `GET` | `/api/v1/categories` | List available categories |
| `GET` | `/api/v1/ingredients` | List indexed ingredients |
| `GET` | `/api/v1/products` | Search and paginate the catalog |
| `GET` | `/api/v1/products/{id}` | Retrieve one product |
| `POST` | `/api/v1/recommendations` | Rank matching products |
| `POST` | `/api/v1/chat` | Send a grounded chat request |
| `POST` | `/api/v1/chat/stream` | Receive assistant events with SSE |

Example recommendation request:

```bash
curl -X POST http://localhost:8000/api/v1/recommendations \
  -H "Content-Type: application/json" \
  -d '{
    "skin_type": "Dry",
    "category": "Moisturizer",
    "max_price": 40,
    "preferred_ingredients": ["glycerin"],
    "excluded_ingredients": ["fragrance"],
    "limit": 5
  }'
```

## Testing

Run the backend tests from the backend directory:

```bash
cd backend
uv run --extra test pytest -q
```

Check the frontend build and formatting:

```bash
cd frontend
npm run format:check
npm run build
```

## Data and model notes

Ranking scores are relative and exploratory. They combine skin affinity and
ingredient matching according to the weights and position tiers in
`beauty_artifacts/config.json`.

Catalog skin tags and generated scores are not a clinical compatibility
assessment or safety certification. The project does not diagnose skin
conditions or make medical claims.