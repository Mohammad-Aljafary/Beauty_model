import json
import math
from pathlib import Path

import numpy as np

from .catalog import Catalog
from .schemas import RecommendationRequest

SCORE_NOTE = "Relative ranking from precomputed ingredient and skin-type artifacts; not a clinical compatibility percentage or a safety assessment."


class Recommender:
    def __init__(self, catalog: Catalog, artifact_dir: Path):
        self.catalog = catalog
        self.config = json.loads((artifact_dir / "config.json").read_text())
        with np.load(
            artifact_dir / "ingredient_index.npz", allow_pickle=False
        ) as index:
            self.position = index["pos"]
            self.similarity = index["cos"]
        self.skin_scores = np.load(artifact_dir / "skin_pct.npy", allow_pickle=False)
        n = len(catalog.products)
        ingredients = self.config["ingredients"]
        skins = self.config["skin_types"]
        if (
            self.config["n_products"] != n
            or self.position.shape != (len(ingredients), n)
            or self.similarity.shape != (len(ingredients), n)
            or self.skin_scores.shape != (n, len(skins))
        ):
            raise ValueError(
                "Recommendation artifact dimensions do not match the catalog"
            )
        if (
            not np.isfinite(self.similarity).all()
            or not np.isfinite(self.skin_scores).all()
        ):
            raise ValueError("Recommendation artifacts contain non-finite values")
        if not np.all((0 <= self.skin_scores) & (self.skin_scores <= 1)):
            raise ValueError("Skin ranking values must be between 0 and 1")
        if skins != ["Combination", "Dry", "Normal", "Oily", "Sensitive"]:
            raise ValueError("Unexpected skin type order in artifact")
        self.ingredient_index = {
            name.casefold(): i for i, name in enumerate(ingredients)
        }
        self.categories = self.config["categories"]

    def normalize_category(self, category: str | None) -> str | None:
        if not category:
            return None
        aliases = {
            alias.casefold(): name
            for name in self.categories
            for alias in (name, f"{name}s")
        }
        if "Sun protect" in self.categories:
            aliases.update(
                {
                    name: "Sun protect"
                    for name in (
                        "sunscreen",
                        "sunscreens",
                        "sun protection",
                        "sunblock",
                    )
                }
            )
        normalized = aliases.get(category.strip().casefold())
        if normalized is None:
            raise ValueError(
                "Unknown category; use a category from GET /api/v1/categories"
            )
        return normalized

    def _tier(self, position):
        for max_position, weight in self.config["position_tiers"]:
            if max_position is None or position <= max_position:
                return float(weight)
        return 0.0

    def recommend(self, request: RecommendationRequest):
        category = self.normalize_category(request.category)
        preferred = set(request.preferred_ingredients)
        excluded = set(request.excluded_ingredients)
        if preferred & excluded:
            raise ValueError("An ingredient cannot be both preferred and excluded")
        skin_index = self.config["skin_types"].index(request.skin_type)
        preferred_indices = [
            self.ingredient_index[name]
            for name in preferred
            if name in self.ingredient_index
        ]
        excluded_indices = [
            self.ingredient_index[name]
            for name in excluded
            if name in self.ingredient_index
        ]
        results = []
        for product in self.catalog.products:
            index = product["artifact_index"]
            if category and product["category"] != category:
                continue
            if request.min_price is not None and (
                product["price"] is None or product["price"] < request.min_price
            ):
                continue
            if request.max_price is not None and (
                product["price"] is None or product["price"] > request.max_price
            ):
                continue
            if request.price_above is not None and (
                product["price"] is None or product["price"] <= request.price_above
            ):
                continue
            if request.price_below is not None and (
                product["price"] is None or product["price"] >= request.price_below
            ):
                continue
            if excluded.intersection(product["ingredients"]) or any(
                self.position[i, index] > 0 for i in excluded_indices
            ):
                continue
            skin_score = float(self.skin_scores[index, skin_index])
            ingredient_matches = [
                i for i in preferred_indices if self.position[i, index] > 0
            ]
            ingredient_score = 0.0
            if preferred_indices:
                ingredient_score = sum(
                    float(self.similarity[i, index])
                    * self._tier(int(self.position[i, index]))
                    for i in ingredient_matches
                ) / len(preferred_indices)
            score = (
                (
                    self.config["w_skin"] * skin_score
                    + self.config["w_ing"] * ingredient_score
                )
                if preferred_indices
                else skin_score
            )
            if not math.isfinite(score):
                raise ValueError("Model returned an invalid ranking value")
            matched = [self.config["ingredients"][i] for i in ingredient_matches]
            matched.extend(
                sorted(preferred.intersection(product["ingredients"]) - set(matched))
            )
            results.append(
                {
                    "product": Catalog.public(product),
                    "rank_score": round(score, 6),
                    "skin_rank": round(skin_score, 6),
                    "matched_preferred_ingredients": matched,
                }
            )
        results.sort(key=lambda item: (-item["rank_score"], item["product"]["id"]))
        selected = []
        per_brand = {}
        brand_cap = self.config.get("max_per_brand")
        for item in results:
            brand = item["product"]["brand"].casefold()
            if brand_cap is not None and per_brand.get(brand, 0) >= brand_cap:
                continue
            selected.append(item)
            per_brand[brand] = per_brand.get(brand, 0) + 1
            if len(selected) == request.limit:
                break
        return {
            "items": selected,
            "total_eligible": len(results),
            "score_meaning": SCORE_NOTE,
            "unrecognized_preference_terms": sorted(
                preferred - set(self.ingredient_index)
            ),
            "unrecognized_exclusion_terms": sorted(
                excluded - set(self.ingredient_index)
            ),
        }
