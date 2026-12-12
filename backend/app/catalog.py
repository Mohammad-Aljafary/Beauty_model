import csv
from pathlib import Path


class Catalog:
    def __init__(self, artifact_dir: Path):
        self.products = []
        with (artifact_dir / "products.csv").open(newline="", encoding="utf-8") as file:
            for index, row in enumerate(csv.DictReader(file)):
                self.products.append(
                    {
                        "id": int(row["source_row"]),
                        "artifact_index": index,
                        "name": row["Name"],
                        "brand": row["Brand"],
                        "category": row["Label"],
                        "price": self._number(row["Price"]),
                        "rating": self._number(row["rating"]),
                        "ingredients": list(
                            dict.fromkeys(
                                x.strip().lower()
                                for x in row["ingredients_tokens"].split("|")
                                if x.strip()
                            )
                        ),
                        "skin_type_tags": [
                            skin
                            for skin in (
                                "Combination",
                                "Dry",
                                "Normal",
                                "Oily",
                                "Sensitive",
                            )
                            if row[skin] == "1"
                        ],
                    }
                )
        self.by_id = {product["id"]: product for product in self.products}
        if len(self.by_id) != len(self.products):
            raise ValueError("Catalog contains duplicate product IDs")

    @staticmethod
    def _number(value):
        try:
            return float(value) if value.strip() else None
        except ValueError:
            return None

    @staticmethod
    def public(product):
        return {key: value for key, value in product.items() if key != "artifact_index"}

    def search(
        self,
        *,
        q=None,
        category=None,
        brand=None,
        skin_type=None,
        min_price=None,
        max_price=None,
        ingredient=None,
        limit=20,
        offset=0,
    ):
        matches = self.products
        if q:
            query = q.casefold()
            matches = [
                p
                for p in matches
                if query in p["name"].casefold() or query in p["brand"].casefold()
            ]
        if category:
            matches = [
                p for p in matches if p["category"].casefold() == category.casefold()
            ]
        if brand:
            matches = [p for p in matches if p["brand"].casefold() == brand.casefold()]
        if skin_type:
            matches = [p for p in matches if skin_type in p["skin_type_tags"]]
        if min_price is not None:
            matches = [
                p for p in matches if p["price"] is not None and p["price"] >= min_price
            ]
        if max_price is not None:
            matches = [
                p for p in matches if p["price"] is not None and p["price"] <= max_price
            ]
        if ingredient:
            matches = [p for p in matches if ingredient.casefold() in p["ingredients"]]
        return {
            "items": [self.public(p) for p in matches[offset : offset + limit]],
            "total": len(matches),
            "limit": limit,
            "offset": offset,
        }
