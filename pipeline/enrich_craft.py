#!/usr/bin/env python3
"""
Moodvie Craft Enrichment Pipeline.

Enriches ingested movie records with:
  1. Perceptual Color Grading palettes (5 dominant hex colors) extracted from
     local movie stills/posters or TMDB backdrop images (requires Pillow).
  2. Automatic mapping of extracted RGB palettes to Moodvie ColorGradingTag values.
  3. Structured LLM batch enrichment template (GEMINI_API_KEY) for:
       - emotional feeling tags & vibeSummary
       - soundtrackStyles, composer & soundtrackNotes
       - visualNotes, styleTags, pacing & styleNotes
       - groupSuitability scores & contentWarnings
     with disk caching in pipeline/.cache/ so reruns are cheap and resumable.

Usage:
  python3 pipeline/enrich_craft.py \
    --input data/ingested-movies.json \
    --output data/movies-enriched.json \
    --stills-dir pipeline/raw_data/stills \
    --use-gemini
"""

from __future__ import annotations

import argparse
import colorsys
import hashlib
import json
import os
import sys
import time
from pathlib import Path
from typing import List, Tuple

CACHE_DIR = Path("pipeline/.cache")


def rgb_to_hex(rgb: Tuple[int, int, int]) -> str:
    return f"#{rgb[0]:02X}{rgb[1]:02X}{rgb[2]:02X}"


def extract_palette_from_image(image_path: Path, n_colors: int = 5) -> List[str]:
    """Extract 5 dominant hex colors sorted dark-to-light using Pillow median-cut quantization."""
    try:
        from PIL import Image  # type: ignore
    except ImportError:
        raise RuntimeError("Pillow is required for image palette extraction. Run: pip install Pillow")

    with Image.open(image_path) as img:
        rgb_img = img.convert("RGB")
        rgb_img.thumbnail((200, 200))
        quantized = rgb_img.quantize(colors=n_colors, method=Image.Quantize.MEDIANCUT)
        palette_raw = quantized.getpalette()[: n_colors * 3]
        colors = [
            (palette_raw[i], palette_raw[i + 1], palette_raw[i + 2])
            for i in range(0, len(palette_raw), 3)
        ]

    # Sort from deepest shadow to brightest highlight (cinematic strip order)
    colors.sort(key=lambda c: 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2])
    return [rgb_to_hex(c) for c in colors]


def classify_color_grading(hex_palette: List[str]) -> List[str]:
    """Heuristically classify a 5-hex palette into Moodvie ColorGradingTag values."""
    hsv_colors = []
    for h in hex_palette:
        r, g, b = int(h[1:3], 16) / 255.0, int(h[3:5], 16) / 255.0, int(h[5:7], 16) / 255.0
        hsv_colors.append(colorsys.rgb_to_hsv(r, g, b))

    avg_sat = sum(s for _, s, _ in hsv_colors) / len(hsv_colors)
    avg_val = sum(v for _, _, v in hsv_colors) / len(hsv_colors)
    lum_spread = max(v for _, _, v in hsv_colors) - min(v for _, _, v in hsv_colors)
    hues = [h * 360 for h, s, _ in hsv_colors if s > 0.22]

    tags: List[str] = []
    has_warm = any(h < 55 or h > 325 for h in hues)
    has_cool = any(165 < h < 270 for h in hues)
    has_neon = any(s > 0.65 and v > 0.45 for _, s, v in hsv_colors)
    has_magenta_cyan = any(275 < h < 340 for h in hues) and any(165 < h < 225 for h in hues)

    if avg_sat < 0.18 and lum_spread > 0.55:
        tags.append("high-contrast-noir")
    elif avg_sat < 0.24:
        tags.append("bleak-desaturated")

    if has_neon and has_magenta_cyan:
        tags.append("neon-nocturne")
    elif has_warm and has_cool:
        tags.append("teal-amber")
    elif has_warm and avg_val > 0.55:
        tags.append("sun-bleached" if avg_sat < 0.35 else "golden-warmth")
    elif avg_val > 0.62 and 0.2 <= avg_sat <= 0.48:
        tags.append("pastel-symmetry")

    if any(100 < h < 160 for h in hues) and any(h < 20 or h > 340 for h in hues):
        tags.append("lush-emerald-crimson")

    return list(dict.fromkeys(tags))[:2] or ["teal-amber"]


def enrich_with_gemini(movie: dict, api_key: str) -> dict:
    """
    Call Gemini API (optional) with disk caching to infer rich craft metadata.
    Requires `pip install google-genai`.
    """
    cache_key = hashlib.sha256(f"{movie['id']}::{movie['reviewConsensus']}".encode()).hexdigest()[:16]
    cache_file = CACHE_DIR / f"{cache_key}.json"
    if cache_file.exists():
        return json.loads(cache_file.read_text(encoding="utf-8"))

    try:
        from google import genai  # type: ignore
    except ImportError:
        raise RuntimeError("Install google-genai to use --use-gemini: pip install google-genai")

    client = genai.Client(api_key=api_key)
    prompt = f"""
You are a film critic and colorist. Given this movie and aggregated crowd reviews, return strict JSON
matching Moodvie's craft schema.

Title: {movie['title']} ({movie['year']})
Director: {movie['director']}
Genres: {', '.join(movie['genres'])}
Synopsis: {movie['synopsis']}
Review Consensus: {movie['reviewConsensus']}

Return ONLY a JSON object with keys:
- feelings (array of 8-12 lowercase evocative vibe adjectives)
- vibeSummary (2 sentences capturing the exact emotional experience)
- soundtrackStyles (1-3 from: lush-orchestral, synth-ambient, indie-needle-drop, jazz-noir, minimalist-tension, electronic-pulse, folk-acoustic, playful-whimsical, diegetic-minimal)
- soundtrackNotes (1-2 sentences describing score & needle drops)
- visualNotes (1-2 sentences describing cinematography & color grading)
- styleTags (1-3 from: slow-burn, kinetic, deadpan, dreamlike, dialogue-driven, intimate-handheld, epic-sweeping, puzzle-box, lyrical, satirical)
- pacing (one of: meditative, measured, steady, brisk, relentless)
- styleNotes (1-2 sentences describing directorial voice & editing)
- endingTone (one of: uplifting, bittersweet, ambiguous, devastating, cathartic, triumphant)
"""
    response = client.models.generate_content(model="gemini-2.5-flash", contents=prompt)
    text = (response.text or "").strip()
    if text.startswith("```"):
        text = text.strip("`").removeprefix("json").strip()
    data = json.loads(text)

    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    cache_file.write_text(json.dumps(data, indent=2), encoding="utf-8")
    time.sleep(0.15)  # Polite rate limit
    return data


def main() -> None:
    parser = argparse.ArgumentParser(description="Enrich Moodvie movie records with color, score & style metadata.")
    parser.add_argument("--input", required=True, help="Input JSON from ingest_kaggle.py")
    parser.add_argument("--output", required=True, help="Output enriched JSON path")
    parser.add_argument("--stills-dir", help="Optional folder containing <movie-id>.jpg backdrop stills")
    parser.add_argument("--use-gemini", action="store_true", help="Use GEMINI_API_KEY for craft enrichment")
    args = parser.parse_args()

    in_path = Path(args.input)
    if not in_path.exists():
        print(f"Error: file not found: {in_path}", file=sys.stderr)
        sys.exit(1)

    movies = json.loads(in_path.read_text(encoding="utf-8"))
    stills_dir = Path(args.stills_dir) if args.stills_dir else None
    api_key = os.environ.get("GEMINI_API_KEY", "")

    if args.use_gemini and not api_key:
        print("Error: --use-gemini requires GEMINI_API_KEY to be set.", file=sys.stderr)
        sys.exit(1)

    enriched_palettes = 0
    enriched_llm = 0
    for movie in movies:
        # 1. Color grading palette extraction
        if stills_dir:
            for ext in (".jpg", ".jpeg", ".png", ".webp"):
                img_path = stills_dir / f"{movie['id']}{ext}"
                if img_path.exists():
                    palette = extract_palette_from_image(img_path, 5)
                    movie["colorPalette"] = palette
                    movie["colorGradingStyles"] = classify_color_grading(palette)
                    enriched_palettes += 1
                    break

        # 2. Optional LLM craft enrichment
        if args.use_gemini:
            craft = enrich_with_gemini(movie, api_key)
            movie.update(craft)
            enriched_llm += 1

        # Remove internal TMDB helper keys before handing off to build_index.py
        movie.pop("_tmdbPosterPath", None)
        movie.pop("_tmdbBackdropPath", None)

    out_path = Path(args.output)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(movies, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Wrote {len(movies)} records to {out_path}")
    print(f"  Palettes extracted: {enriched_palettes}")
    print(f"  LLM craft profiles: {enriched_llm}")


if __name__ == "__main__":
    main()
