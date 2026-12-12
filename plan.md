# Cosmetics Recommendation Chatbot Backend Plan

This original design sketch is superseded by the implemented API described in [backend/README.md](backend/README.md). The supplied model bundle uses precomputed `.npy` and `.npz` arrays rather than the serialized estimator proposed below.

## Goal

Plan a FastAPI backend for the cosmetics product catalog and recommendation system, with LangChain orchestrating an LLM that can call product-search and recommendation tools. The chat response will stream to clients using Server-Sent Events (SSE). This plan does not implement the backend.

## Current project inputs

- `prepared/clean_cosmetics.csv` contains the cleaned product catalog and product attributes.
- `prepared/vocabulary.json` contains the ingredient vocabulary and skin-type column names.
- `prepared/ingredient_affinity.npy` contains ingredient-by-skin-type affinity values.
- `prepared/quality_report.json` describes the prepared dataset.
- A model-parameter file exists outside the repository and is available to the backend at runtime. Configure its location rather than copying it into or committing it to the repository.
- The project currently has no backend application or dependency manifest.

The notebook describes the checked-in affinity values as exploratory statistical estimates, not measured compatibility, clinical suitability, safety, or validated probabilities. API responses and LLM prompts must preserve the documented meaning and limitations of whichever model output is used. Products with no recognized ingredients must be marked insufficient evidence; do not invent a score or present them as a strong match.

## Scope

### Included

- FastAPI application and health check.
- Catalog search, filtering, and product detail.
- Recommendations grounded in the external model-parameter file and prepared catalog.
- LangChain chat orchestration with product search/recommendation tools.
- SSE streaming chat responses.
- SQLite persistence for chat sessions and messages.
- Tests and setup/API documentation.

### Decisions intentionally left open

- LLM provider/model and credentials. Keep the provider configurable; do not hardcode secrets.
- Final display of the exploratory affinity score and exact user-facing disclaimer wording.
- The external model-parameter file's serialization format and exact runtime path; resolve these during implementation without assuming the file is absent.

## Endpoint contract

Use a versioned prefix such as `/api/v1`. Validate request schemas and return explicit client errors for invalid filters, skin types, or session IDs.

### `GET /health`

Return service status and whether the catalog and external model parameters have loaded. Do not expose credentials or internal filesystem details.

### `GET /api/v1/products`

Search and filter the catalog. Proposed query parameters:

- `q`: product-name or brand text search.
- `category`, `brand`, `skin_type`.
- `min_price`, `max_price`.
- `ingredient`: ingredient text to match.
- `limit`, `offset`.

Return a page of products with stable IDs, using the dataset's `source_row` as the initial ID, plus pagination metadata. Handle missing prices/ranks as unavailable rather than inventing values.

### `GET /api/v1/products/{product_id}`

Return one product's available catalog fields, including its ingredients and skin-type tags; return 404 if the ID is unknown.

### `POST /api/v1/recommendations`

Accept a user profile and constraints such as `skin_type`, `category`, budget bounds, preferred ingredients, and ingredients to exclude. Return ranked products with the model's output/score (using its documented meaning), recognized-ingredient count, and evidence warnings.

Use the external model-parameter file as the recommendation source of truth, with the vocabulary and catalog as its feature/product mapping. Resolve the file path through configuration (for example, `RECOMMENDER_MODEL_PATH`), load and validate it at startup, and surface a clear startup error if it cannot be loaded; do not silently substitute another scoring method. The existing affinity artifact can remain available as supporting data, but must not silently replace the external model. Exclusions should be literal ingredient matches against the catalog, not claims that a product is safe or unsafe. Keep ranking criteria transparent and make no clinical claims.

### `POST /api/v1/sessions`

Create a SQLite-backed conversation session and return its ID.

### `GET /api/v1/sessions/{session_id}/messages`

Return persisted messages in chronological order, with bounded pagination.

### `DELETE /api/v1/sessions/{session_id}`

Delete the session and its messages; return 404 when it does not exist.

### `POST /api/v1/chat/stream`

Accept `session_id`, the user's `message`, and optional profile/preferences. Validate the session and request before beginning the stream. The LangChain agent may call the catalog and recommendation services, but should ground its answer in their returned data.

Return `Content-Type: text/event-stream`. Define a small event protocol, for example:

- `event: start` — request/session metadata.
- `event: delta` — incremental assistant text.
- `event: recommendations` — structured product IDs and recommendation details when available.
- `event: done` — completion metadata.
- `event: error` — an explicit stream error if generation fails after the HTTP response has started.

Persist the user message and the completed assistant response in SQLite. Avoid success-shaped fallbacks if the LLM or a tool fails. Document that errors after streaming starts are communicated as SSE events because the HTTP status can no longer be changed.

## Implementation sequence

1. Add backend package structure, dependency configuration, environment-based settings (including the external model-parameter path), and application startup/shutdown handling.
2. Implement a data-loading layer that validates the CSV and vocabulary metadata, loads the external model-parameter file, and checks its compatibility with the expected product/ingredient features at startup.
3. Implement product serialization/search and recommendation ranking through an adapter for the external model parameters.
4. Add FastAPI health, catalog, product-detail, and recommendation routes.
5. Add a SQLite session/message repository and the session routes.
6. Add LangChain orchestration and a configurable LLM adapter; expose product search and recommendation as bounded tools.
7. Implement the SSE route with explicit event schemas, validation before streaming, cancellation/error handling, and persistence of completed turns.
8. Document local setup, environment variables, endpoint examples, SSE consumption, data-artifact requirements, and the affinity-score limitation.

## Suggested module boundaries

- `app/main.py`: FastAPI application and lifespan.
- `app/config.py`: settings and provider configuration.
- `app/schemas/`: request/response models.
- `app/services/catalog.py`: data loading, product lookup, and filtering.
- `app/services/recommendations.py`: model-backed ranking and evidence metadata.
- `app/services/chat.py`: LangChain prompt/tool orchestration and streaming.
- `app/storage/`: SQLite session and message persistence.
- `app/api/`: health, catalog, recommendation, session, and chat routes.
- `tests/`: focused service, API, persistence, and SSE tests.

Keep implementation modular enough to swap the LLM provider without coupling recommendation logic to the model. The recommendation service must work independently of the LLM.

## Validation plan

- Test valid and invalid data-artifact loading, including mismatched vocabulary/affinity dimensions.
- Test product filtering, missing fields, unknown ingredients, and stable product IDs.
- Test external model loading, feature compatibility, model-backed ranking, and insufficient-evidence handling for products with no recognized ingredients.
- Test recommendation constraints and literal ingredient exclusions.
- Test session/message persistence, pagination, and deletion in SQLite.
- Test SSE event ordering, structured recommendation events, client disconnects, and surfaced generation/tool errors with a mocked LLM.
- Test that prompts and API wording do not characterize the exploratory score as clinical compatibility or product safety.
