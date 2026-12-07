import os
from pathlib import Path
import numpy as np
import pandas as pd
from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env", override=True)

app = FastAPI(title="Cafe Menu Recommendation Backend API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Muat artefak model & dataset dari Colab
user_embeddings = np.load(BASE_DIR / "user_embeddings.npy")
item_embeddings = np.load(BASE_DIR / "item_embeddings.npy")
menu_items = pd.read_csv(BASE_DIR / "menu_items_processed.csv")

# Peta pencocokan input preferensi backend ke fitur teks di dataset Colab
TASTE_MAP = {
    "sweet": ["sweet", "fruity", "caramel", "chocolate", "vanilla", "milk"],
    "balanced": ["balanced", "smooth", "creamy", "nutty", "classic"],
    "bitter": ["bitter", "strong", "bold", "espresso", "roast", "dark"],
    "sour": ["sour", "citrus", "fruity", "fresh", "acidic", "berry"],
}
CAFFEINE_MAP = {
    "low": ["non_coffee", "decaf", "tea", "milk", "mocktail", "chocolate"],
    "medium": ["latte", "cappuccino", "mocha", "balanced"],
    "high": ["espresso", "americano", "strong", "double", "coffee"],
}
TEMP_MAP = {
    "hot": ["hot", "warm"],
    "cold": ["iced", "cold", "fresh", "squash"],
    "iced": ["iced", "cold", "fresh", "squash"],
}

class PreferenceRequest(BaseModel):
    taste: str
    caffeine: str
    temperature: str

@app.post("/predict")
def predict_menu(req: PreferenceRequest):
    keywords = (
        TASTE_MAP.get(req.taste.lower(), [])
        + CAFFEINE_MAP.get(req.caffeine.lower(), [])
        + TEMP_MAP.get(req.temperature.lower(), [])
    )

    df = menu_items.copy()

    # Hitung kecocokan fitur teks preferensi
    def feature_match(text: str) -> float:
        text_low = str(text).lower()
        hits = sum(1 for kw in keywords if kw in text_low)
        return min(1.0, 0.55 + (hits * 0.12))

    # Gabungkan skor kolaboratif embedding (rata-rata user) dengan preferensi
    mean_user_vec = np.mean(user_embeddings, axis=0)
    raw_emb_scores = mean_user_vec.dot(item_embeddings.T)
    emb_min, emb_max = float(raw_emb_scores.min()), float(raw_emb_scores.max())
    norm_emb = (raw_emb_scores - emb_min) / (emb_max - emb_min + 1e-8)

    df["pref_score"] = df["all_features"].apply(feature_match)
    df["final_score"] = (0.7 * df["pref_score"]) + (0.3 * norm_emb)

    top_items = df.sort_values("final_score", ascending=False).head(5)

    recommendations = [
        {
            "menu_id": int(row["item_id"]),
            "score": round(float(min(0.99, max(0.50, row["final_score"]))), 3),
        }
        for _, row in top_items.iterrows()
    ]

    return {
        "model_version": "collaborative-hybrid-v1",
        "recommendations": recommendations,
    }