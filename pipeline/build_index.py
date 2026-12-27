#!/usr/bin/env python3
"""
Moodvie Multi-Aspect Embeddings & Search Index Builder.

Reads data/movies.json, validates every movie record against the Moodvie schema,
computes 5 L2-normalized TF-IDF aspect vectors (vibe, soundtrack, color, style, reviews),
converts each film's 5-color grading palette into perceptual CIELAB coordinates,
and outputs data/movies-index.json.

Optional: Pass --use-neural if `sentence-transformers` is installed to also embed
each aspect with a compact dense transformer model.

Zero mandatory third-party dependencies (runs cleanly on Python 3.9+ stdlib).
"""

from __future__ import annotations

import argparse
import datetime
import json
import math
import re
import sys
from collections import Counter
from pathlib import Path
from typing import Dict, List, Tuple

HEX_RE = re.compile(r"^#[0-9A-Fa-f]{6}$")

VALID_SOUNDTRACK_TAGS = {
    "lush-orchestral",
    "synth-ambient",
    "indie-needle-drop",
    "jazz-noir",
    "minimalist-tension",
    "electronic-pulse",
    "folk-acoustic",
    "playful-whimsical",
    "diegetic-minimal",
}

VALID_COLOR_TAGS = {
    "neon-nocturne",
    "golden-warmth",
    "pastel-symmetry",
    "bleak-desaturated",
    "lush-emerald-crimson",
    "high-contrast-noir",
    "sun-bleached",
    "teal-amber",
}

VALID_STYLE_TAGS = {
    "slow-burn",
    "kinetic",
    "deadpan",
    "dreamlike",
    "dialogue-driven",
    "intimate-handheld",
    "epic-sweeping",
    "puzzle-box",
    "lyrical",
    "satirical",
}

VALID_PACING = {"meditative", "measured", "steady", "brisk", "relentless"}
VALID_ENDING_TONES = {
    "uplifting",
    "bittersweet",
    "ambiguous",
    "devastating",
    "cathartic",
    "triumphant",
}
VALID_GROUP_SIZES = {"solo", "duo", "small-group", "party"}
VALID_WARNINGS = {"gore", "intense-horror", "heavy-trauma", "explicit"}
VALID_TIERS = {
    "mainstream-classic",
    "beloved-hit",
    "cinephile-favorite",
    "cult-gem",
    "hidden-gem",
}

# Keep strictly in sync with STOPWORDS in src/lib/lexicon.ts
STOPWORDS = {
    "a", "an", "and", "are", "as", "at", "be", "been", "being", "but", "by",
    "can", "could", "did", "do", "does", "doing", "done", "each", "even",
    "film", "films", "for", "from", "get", "gets", "got", "had", "has", "have",
    "having", "he", "her", "here", "hers", "him", "his", "how", "i", "if",
    "in", "into", "is", "it", "its", "just", "like", "make", "makes", "made",
    "may", "me", "might", "more", "most", "movie", "movies", "much", "my",
    "no", "not", "of", "on", "one", "only", "or", "other", "our", "out",
    "over", "she", "should", "so", "some", "such", "than", "that", "the",
    "their", "them", "then", "there", "these", "they", "this", "those",
    "through", "to", "too", "up", "us", "very", "was", "watch", "watching",
    "we", "were", "what", "when", "where", "which", "while", "who", "will",
    "with", "would", "you", "your", "about", "all", "also", "because", "both",
    "between", "during", "every", "feel", "feels", "felt", "really", "something",
    "still", "two", "way", "well", "will", "yet",
}

TOKEN_RE = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*")


def normalize_stem(token: str) -> str:
    """Light suffix normalization — MUST match src/lib/lexicon.ts."""
    if len(token) <= 3:
        return token
    if "-" in token:
        return token
    for suffix, min_len in (("ingly", 8), ("ness", 7), ("ment", 7), ("tion", 7), ("ies", 5)):
        if token.endswith(suffix) and len(token) >= min_len:
            if suffix == "ies":
                return token[:-3] + "y"
            return token[: -len(suffix)]
    if token.endswith("ing") and len(token) > 6:
        return token[:-3]
    if token.endswith("ed") and len(token) > 5:
        return token[:-2]
    if token.endswith("s") and not token.endswith("ss") and len(token) > 4:
        return token[:-1]
    return token


def tokenize(text: str) -> List[str]:
    """Tokenize text into normalized unigrams and select hyphen-normalized forms."""
    if not text:
        return []
    lowered = text.lower().replace("’", "'").replace("—", " ").replace("–", " ")
    raw_tokens = TOKEN_RE.findall(lowered)
    tokens: List[str] = []
    for tok in raw_tokens:
        if len(tok) < 2 or tok in STOPWORDS:
            continue
        if "-" in tok:
            # Keep the hyphenated compound AND its component stems
            tokens.append(tok)
            for part in tok.split("-"):
                if len(part) >= 2 and part not in STOPWORDS:
                    tokens.append(normalize_stem(part))
        else:
            tokens.append(normalize_stem(tok))
    return tokens


def hex_to_lab(hex_color: str) -> List[float]:
    """Convert #RRGGBB to perceptual CIELAB [L, a, b] using D65 illuminant."""
    h = hex_color.lstrip("#")
    r, g, b = int(h[0:2], 16) / 255.0, int(h[2:4], 16) / 255.0, int(h[4:6], 16) / 255.0

    def inv_gamma(c: float) -> float:
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    rl, gl, bl = inv_gamma(r), inv_gamma(g), inv_gamma(b)

    x = (rl * 0.4124564 + gl * 0.3575761 + bl * 0.1804375) / 0.95047
    y = (rl * 0.2126729 + gl * 0.7151522 + bl * 0.0721750) / 1.00000
    z = (rl * 0.0193339 + gl * 0.1191920 + bl * 0.9503041) / 1.08883

    def f(t: float) -> float:
        delta = 6 / 29
        return t ** (1 / 3) if t > delta ** 3 else t / (3 * delta ** 2) + 4 / 29

    fx, fy, fz = f(x), f(y), f(z)
    L = 116 * fy - 16
    a = 500 * (fx - fy)
    b_val = 200 * (fy - fz)
    return [round(L, 2), round(a, 2), round(b_val, 2)]


def validate_movies(movies: List[dict]) -> None:
    seen_ids = set()
    errors: List[str] = []
    required_str = [
        "id", "title", "director", "cinematographer", "composer",
        "language", "tagline", "synopsis", "vibeSummary",
        "soundtrackNotes", "visualNotes", "styleNotes", "reviewConsensus",
    ]

    for idx, m in enumerate(movies):
        prefix = f"Movie[{idx}] ({m.get('title', 'UNKNOWN')})"
        mid = m.get("id")
        if mid in seen_ids:
            errors.append(f"{prefix}: duplicate id '{mid}'")
        seen_ids.add(mid)

        for field in required_str:
            if not isinstance(m.get(field), str) or not m[field].strip():
                errors.append(f"{prefix}: missing/empty string field '{field}'")

        year = m.get("year")
        if not isinstance(year, int) or year < 1900 or year > 2030:
            errors.append(f"{prefix}: invalid year {year}")

        runtime = m.get("runtimeMinutes")
        if not isinstance(runtime, int) or runtime < 40 or runtime > 320:
            errors.append(f"{prefix}: invalid runtimeMinutes {runtime}")

        palette = m.get("colorPalette")
        if not isinstance(palette, list) or len(palette) != 5:
            errors.append(f"{prefix}: colorPalette must have exactly 5 hex strings")
        else:
            for c in palette:
                if not isinstance(c, str) or not HEX_RE.match(c):
                    errors.append(f"{prefix}: invalid hex color '{c}'")

        rating = m.get("crowdRating")
        if not isinstance(rating, (int, float)) or not (0.0 <= rating <= 5.0):
            errors.append(f"{prefix}: invalid crowdRating {rating}")

        for score_field in ("crowdPleaserScore", "discussionScore", "accessibilityScore", "comfortScore"):
            val = m.get(score_field)
            if not isinstance(val, (int, float)) or not (0.0 <= val <= 1.0):
                errors.append(f"{prefix}: invalid {score_field} {val}")

        if not m.get("soundtrackStyles") or not set(m["soundtrackStyles"]).issubset(VALID_SOUNDTRACK_TAGS):
            errors.append(f"{prefix}: invalid soundtrackStyles {m.get('soundtrackStyles')}")
        if not m.get("colorGradingStyles") or not set(m["colorGradingStyles"]).issubset(VALID_COLOR_TAGS):
            errors.append(f"{prefix}: invalid colorGradingStyles {m.get('colorGradingStyles')}")
        if not m.get("styleTags") or not set(m["styleTags"]).issubset(VALID_STYLE_TAGS):
            errors.append(f"{prefix}: invalid styleTags {m.get('styleTags')}")
        if m.get("pacing") not in VALID_PACING:
            errors.append(f"{prefix}: invalid pacing {m.get('pacing')}")
        if m.get("endingTone") not in VALID_ENDING_TONES:
            errors.append(f"{prefix}: invalid endingTone {m.get('endingTone')}")
        if m.get("ratingTier") not in VALID_TIERS:
            errors.append(f"{prefix}: invalid ratingTier {m.get('ratingTier')}")
        if not m.get("idealGroupSizes") or not set(m["idealGroupSizes"]).issubset(VALID_GROUP_SIZES):
            errors.append(f"{prefix}: invalid idealGroupSizes {m.get('idealGroupSizes')}")
        if not set(m.get("contentWarnings", [])).issubset(VALID_WARNINGS):
            errors.append(f"{prefix}: invalid contentWarnings {m.get('contentWarnings')}")
        if not m.get("feelings") or len(m["feelings"]) < 4:
            errors.append(f"{prefix}: expected at least 4 feeling tags")
        if not m.get("reviewSnippets") or len(m["reviewSnippets"]) < 2:
            errors.append(f"{prefix}: expected at least 2 reviewSnippets")

        reddit = m.get("reddit")
        if not isinstance(reddit, dict):
            errors.append(f"{prefix}: missing reddit profile object")
        else:
            if not reddit.get("subreddits") or not isinstance(reddit["subreddits"], list):
                errors.append(f"{prefix}: reddit.subreddits must be a non-empty list")
            if not reddit.get("feelingWords") or len(reddit["feelingWords"]) < 4:
                errors.append(f"{prefix}: reddit.feelingWords must have at least 4 entries")
            if not isinstance(reddit.get("threadConsensus"), str) or not reddit["threadConsensus"].strip():
                errors.append(f"{prefix}: reddit.threadConsensus must be a non-empty string")
            if not reddit.get("discussions") or len(reddit["discussions"]) < 2:
                errors.append(f"{prefix}: reddit.discussions must have at least 2 entries")
            if not reddit.get("comparedTo") or len(reddit["comparedTo"]) < 2:
                errors.append(f"{prefix}: reddit.comparedTo must have at least 2 entries")

    # Second pass: verify every reddit comparison target ID exists and is not a self-link
    for idx, m in enumerate(movies):
        reddit = m.get("reddit")
        if not isinstance(reddit, dict):
            continue
        mid = m.get("id")
        for comp in reddit.get("comparedTo", []):
            cid = comp.get("movieId")
            if cid == mid:
                errors.append(f"Movie[{idx}] ({m.get('title')}): reddit.comparedTo self-link '{cid}'")
            elif cid not in seen_ids:
                errors.append(f"Movie[{idx}] ({m.get('title')}): reddit.comparedTo unknown movieId '{cid}'")

    if errors:
        print(f"Schema validation failed with {len(errors)} error(s):", file=sys.stderr)
        for err in errors[:30]:
            print(f"  - {err}", file=sys.stderr)
        sys.exit(1)


def extract_aspect_tokens(movie: dict) -> Dict[str, Counter]:
    """Build weighted token frequency bags for each of the 5 matching aspects."""
    def weighted_bag(weighted_texts: List[Tuple[str, float]]) -> Counter:
        bag: Counter = Counter()
        for text, weight in weighted_texts:
            for tok in tokenize(text):
                bag[tok] += weight
        return bag

    feelings_text = " ".join(movie["feelings"])
    genres_text = " ".join(movie["genres"])
    soundtrack_tags = " ".join(movie["soundtrackStyles"])
    color_tags = " ".join(movie["colorGradingStyles"])
    style_tags = " ".join(movie["styleTags"])
    review_kw = " ".join(movie["reviewKeywords"])
    review_quotes = " ".join(s["quote"] + " " + s["reviewerVibe"] for s in movie["reviewSnippets"])
    reddit = movie["reddit"]
    reddit_feelings = " ".join(reddit["feelingWords"])
    reddit_discussions = " ".join(d["comment"] + " " + d["sentiment"] for d in reddit["discussions"])
    reddit_comps = " ".join(c["title"] + " " + c["reason"] for c in reddit["comparedTo"])

    return {
        "vibe": weighted_bag([
            (feelings_text, 3.0),
            (movie["vibeSummary"], 1.8),
            (movie["tagline"], 1.4),
            (genres_text, 1.3),
            (movie["endingTone"], 1.2),
            (movie["synopsis"], 0.7),
        ]),
        "soundtrack": weighted_bag([
            (soundtrack_tags, 3.2),
            (movie["soundtrackNotes"], 2.0),
            (movie["composer"], 1.8),
        ]),
        "color": weighted_bag([
            (color_tags, 3.2),
            (movie["visualNotes"], 2.0),
            (movie["cinematographer"], 1.5),
        ]),
        "style": weighted_bag([
            (style_tags, 3.2),
            (movie["pacing"], 2.2),
            (movie["styleNotes"], 1.9),
            (movie["director"], 1.4),
        ]),
        "reviews": weighted_bag([
            (review_kw, 3.0),
            (movie["reviewConsensus"], 1.8),
            (review_quotes, 1.4),
            (feelings_text, 0.8),
        ]),
        "reddit": weighted_bag([
            (reddit_feelings, 3.2),
            (reddit["threadConsensus"], 2.0),
            (reddit_discussions, 1.6),
            (reddit_comps, 1.3),
        ]),
    }


def build_tfidf_aspect_vectors(
    movies: List[dict],
) -> Tuple[Dict[str, Dict[str, float]], List[Dict[str, Dict[str, float]]]]:
    aspects = ("vibe", "soundtrack", "color", "style", "reviews", "reddit")
    n_docs = len(movies)
    per_movie_bags = [extract_aspect_tokens(m) for m in movies]

    idf_maps: Dict[str, Dict[str, float]] = {}
    doc_vectors: List[Dict[str, Dict[str, float]]] = [{} for _ in movies]

    for aspect in aspects:
        df: Counter = Counter()
        for bags in per_movie_bags:
            for term in bags[aspect]:
                df[term] += 1

        # Smooth IDF: log((N + 1) / (df + 1)) + 1
        idf = {
            term: round(math.log((n_docs + 1) / (count + 1)) + 1.0, 4)
            for term, count in df.items()
        }
        idf_maps[aspect] = idf

        for i, bags in enumerate(per_movie_bags):
            raw = {}
            for term, tf in bags[aspect].items():
                # Sublinear TF damping
                raw[term] = (1.0 + math.log(tf)) * idf[term]
            norm = math.sqrt(sum(v * v for v in raw.values())) or 1.0
            doc_vectors[i][aspect] = {
                term: round(val / norm, 4) for term, val in raw.items()
            }

    return idf_maps, doc_vectors


def maybe_compute_neural_embeddings(movies: List[dict]) -> List[dict] | None:
    """Optional dense embedding support via sentence-transformers."""
    try:
        from sentence_transformers import SentenceTransformer  # type: ignore
    except ImportError:
        print(
            "[warn] --use-neural requested, but `sentence-transformers` is not installed. "
            "Install with: pip install sentence-transformers numpy\n"
            "Falling back to TF-IDF + CIELAB color vectors.",
            file=sys.stderr,
        )
        return None

    print("[neural] Loading sentence-transformers model 'all-MiniLM-L6-v2'...")
    model = SentenceTransformer("all-MiniLM-L6-v2")
    texts = [
        f"{m['title']} ({m['year']}). Feelings: {', '.join(m['feelings'])}. "
        f"{m['vibeSummary']} Soundtrack: {m['soundtrackNotes']} "
        f"Visuals: {m['visualNotes']} Style: {m['styleNotes']} "
        f"Reviews: {m['reviewConsensus']}"
        for m in movies
    ]
    embeddings = model.encode(texts, normalize_embeddings=True)
    return [
        {"id": m["id"], "embedding": [round(float(x), 5) for x in emb]}
        for m, emb in zip(movies, embeddings)
    ]


def smoke_test_index(index: dict) -> None:
    """Run a quick cosine similarity sanity check."""
    by_id = {m["id"]: m for m in index["movies"]}
    sample_id = "in-the-mood-for-love-2000"
    if sample_id not in by_id:
        sample_id = index["movies"][0]["id"]
    seed = by_id[sample_id]

    def cosine(a: dict, b: dict) -> float:
        if len(a) > len(b):
            a, b = b, a
        return sum(v * b.get(k, 0.0) for k, v in a.items())

    scored = []
    for cand in index["movies"]:
        if cand["id"] == sample_id:
            continue
        score = (
            0.35 * cosine(seed["vectors"]["vibe"], cand["vectors"]["vibe"])
            + 0.20 * cosine(seed["vectors"]["soundtrack"], cand["vectors"]["soundtrack"])
            + 0.20 * cosine(seed["vectors"]["color"], cand["vectors"]["color"])
            + 0.12 * cosine(seed["vectors"]["style"], cand["vectors"]["style"])
            + 0.08 * cosine(seed["vectors"]["reviews"], cand["vectors"]["reviews"])
            + 0.15 * cosine(seed["vectors"]["reddit"], cand["vectors"]["reddit"])
        )
        scored.append((score, cand["title"], cand["year"]))

    scored.sort(reverse=True)
    top3 = ", ".join(f"{t} ({y}) [{s:.2f}]" for s, t, y in scored[:3])
    print(f"[smoke test] Nearest to '{seed['title']}': {top3}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Build Moodvie multi-aspect search index.")
    parser.add_argument("--input", default="data/movies.json", help="Input movies JSON path")
    parser.add_argument("--output", default="data/movies-index.json", help="Output index JSON path")
    parser.add_argument("--use-neural", action="store_true", help="Also generate sentence-transformer embeddings")
    args = parser.parse_args()

    in_path = Path(args.input)
    out_path = Path(args.output)

    if not in_path.exists():
        print(f"Error: input file not found: {in_path}", file=sys.stderr)
        sys.exit(1)

    with in_path.open("r", encoding="utf-8") as f:
        movies = json.load(f)

    if not isinstance(movies, list) or not movies:
        print("Error: input JSON must be a non-empty array of movie objects.", file=sys.stderr)
        sys.exit(1)

    validate_movies(movies)
    idf_maps, doc_vectors = build_tfidf_aspect_vectors(movies)

    indexed_movies = []
    review_snippet_count = 0
    reddit_discussion_count = 0
    reddit_comparison_count = 0
    for movie, vectors in zip(movies, doc_vectors):
        review_snippet_count += len(movie["reviewSnippets"])
        reddit_discussion_count += len(movie["reddit"]["discussions"])
        reddit_comparison_count += len(movie["reddit"]["comparedTo"])
        entry = dict(movie)
        entry["vectors"] = vectors
        entry["paletteLab"] = [hex_to_lab(c) for c in movie["colorPalette"]]
        indexed_movies.append(entry)

    has_neural = False
    if args.use_neural:
        neural = maybe_compute_neural_embeddings(movies)
        if neural:
            has_neural = True
            neural_out = out_path.with_name("movies-neural-embeddings.json")
            with neural_out.open("w", encoding="utf-8") as f:
                json.dump(neural, f)
            print(f"[neural] Saved dense embeddings to {neural_out}")

    index = {
        "meta": {
            "version": "2.0.0",
            "builtAt": datetime.datetime.now(datetime.timezone.utc).isoformat(),
            "movieCount": len(indexed_movies),
            "reviewSnippetCount": review_snippet_count,
            "redditDiscussionCount": reddit_discussion_count,
            "redditComparisonCount": reddit_comparison_count,
            "aspectVocabSizes": {k: len(v) for k, v in idf_maps.items()},
            "hasNeuralEmbeddings": has_neural,
        },
        "idf": idf_maps,
        "movies": indexed_movies,
    }

    out_path.parent.mkdir(parents=True, exist_ok=True)
    with out_path.open("w", encoding="utf-8") as f:
        json.dump(index, f, ensure_ascii=False, separators=(",", ":"))

    size_kb = out_path.stat().st_size / 1024
    print(f"Built {out_path} ({size_kb:.1f} KB)")
    print(f"  Movies indexed:     {index['meta']['movieCount']}")
    print(f"  Review snippets:    {index['meta']['reviewSnippetCount']}")
    print(f"  Reddit discussions: {index['meta']['redditDiscussionCount']}")
    print(f"  Reddit comp edges:  {index['meta']['redditComparisonCount']}")
    print(f"  Aspect vocab sizes: {index['meta']['aspectVocabSizes']}")
    smoke_test_index(index)


if __name__ == "__main__":
    main()
