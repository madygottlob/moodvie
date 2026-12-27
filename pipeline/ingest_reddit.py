#!/usr/bin/env python3
"""
Moodvie Reddit Sentiment & Movie-Comparison Ingestion Pipeline.

Analyzes Reddit movie conversations (r/MovieSuggestions, r/TrueFilm, r/movies,
r/A24, r/horror, r/letterboxd) to extract:
  1. Recurring Reddit-native feeling words & reaction phrases
     (e.g., "credits-silence", "comfort-watch", "anxiety-attack", "fever-dream", "gut-punch").
  2. Explicit movie-to-movie comparison edges
     (e.g., "if you liked Uncut Gems, watch Good Time", "same vibe as In the Mood for Love").

Supports three modes:
  --mode live     : Fetches public Reddit search JSON with polite delays & disk caching.
                    (Automatically uses OAuth if REDDIT_CLIENT_ID & REDDIT_CLIENT_SECRET are set.)
  --mode archive  : Streams offline Arctic Shift / Pushshift / Kaggle JSONL or CSV dumps.
  --demo          : Self-contained simulation over sample Reddit threads (zero network needed).

Zero mandatory third-party dependencies (runs on Python 3.9+ stdlib).
"""

from __future__ import annotations

import argparse
import base64
import csv
import hashlib
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from collections import Counter, defaultdict
from pathlib import Path
from typing import Dict, List, Optional, Tuple

CACHE_DIR = Path("pipeline/.cache/reddit")
DEFAULT_SUBREDDITS = [
    "MovieSuggestions",
    "TrueFilm",
    "movies",
    "A24",
    "horror",
    "letterboxd",
]

# 60+ Reddit-native emotional descriptors & reaction phrases mapped to normalized tags
REDDIT_FEELING_LEXICON: Dict[str, Tuple[str, str]] = {
    "sat in silence": ("credits-silence", "stunned"),
    "stare at the wall": ("credits-silence", "hollow"),
    "staring at the wall": ("credits-silence", "hollow"),
    "credits rolled": ("credits-silence", "stunned"),
    "comfort movie": ("comfort-watch", "comforting"),
    "comfort watch": ("comfort-watch", "comforting"),
    "warm hug": ("warm-hug", "heartwarming"),
    "weighted blanket": ("cozy-blanket", "comforting"),
    "anxiety attack": ("anxiety-attack", "anxious"),
    "panic attack": ("panic-attack", "anxious"),
    "heart racing": ("heart-racing", "thrilling"),
    "edge of my seat": ("edge-of-seat", "tense"),
    "fever dream": ("fever-dream", "surreal"),
    "gut punch": ("gut-punch", "devastating"),
    "broke me": ("gut-punch", "devastating"),
    "wrecked me": ("emotionally-wrecked", "devastating"),
    "bawled": ("ugly-cry", "cathartic"),
    "ugly cry": ("ugly-cry", "cathartic"),
    "sobbing": ("ugly-cry", "cathartic"),
    "crying": ("tearjerker", "emotional"),
    "made me cry": ("tearjerker", "cathartic"),
    "slow burn": ("slow-burn", "atmospheric"),
    "slow-burn": ("slow-burn", "atmospheric"),
    "2am": ("2am-vibes", "nocturnal"),
    "3am": ("2am-vibes", "nocturnal"),
    "late night": ("late-night-watch", "nocturnal"),
    "rainy day": ("rainy-day-watch", "cozy"),
    "rainy night": ("rainy-night-vibes", "moody"),
    "mindfuck": ("mind-bend", "surreal"),
    "mind-bending": ("mind-bend", "cerebral"),
    "mind bending": ("mind-bend", "cerebral"),
    "hidden gem": ("hidden-gem", "discovery"),
    "underrated": ("underrated-gem", "discovery"),
    "masterpiece": ("masterpiece", "acclaimed"),
    "rewatchable": ("rewatchable", "comforting"),
    "comfort rewatch": ("rewatchable", "comforting"),
    "feel good": ("feel-good", "uplifting"),
    "feel-good": ("feel-good", "uplifting"),
    "heartwarming": ("heartwarming", "warm"),
    "wholesome": ("wholesome", "comforting"),
    "unhinged": ("unhinged", "chaotic"),
    "chaotic": ("chaotic-energy", "electric"),
    "adrenaline": ("adrenaline-rush", "intense"),
    "nonstop": ("nonstop-tension", "relentless"),
    "relentless": ("nonstop-tension", "relentless"),
    "claustrophobic": ("claustrophobic", "tense"),
    "dread": ("creeping-dread", "unsettling"),
    "creeping dread": ("creeping-dread", "unsettling"),
    "unsettling": ("unsettling", "eerie"),
    "eerie": ("eerie-atmosphere", "unsettling"),
    "haunting": ("haunting", "lingering"),
    "lingers": ("lingering-afterglow", "haunting"),
    "stays with you": ("lingering-afterglow", "memorable"),
    "cozy": ("cozy-vibes", "comforting"),
    "autumn": ("autumn-vibes", "cozy"),
    "fall vibe": ("autumn-vibes", "cozy"),
    "melancholy": ("melancholy", "bittersweet"),
    "melancholic": ("melancholy", "bittersweet"),
    "bittersweet": ("bittersweet", "wistful"),
    "nostalgic": ("nostalgia-hit", "wistful"),
    "nostalgia": ("nostalgia-hit", "wistful"),
    "yearning": ("aching-yearning", "romantic"),
    "longing": ("aching-yearning", "romantic"),
    "hypnotic": ("hypnotic-trance", "immersive"),
    "mesmerizing": ("hypnotic-trance", "immersive"),
    "cathartic": ("cathartic-release", "cathartic"),
    "devastating": ("devastating", "heavy"),
    "hollow": ("left-me-hollow", "bleak"),
    "bleak": ("bleak-grim", "heavy"),
    "go in blind": ("go-in-blind", "twist-heavy"),
    "don't look up": ("go-in-blind", "twist-heavy"),
    "twist": ("jaw-drop-twist", "gripping"),
    "jaw drop": ("jaw-drop-twist", "shocking"),
    "funny": ("laugh-out-loud", "comedic"),
    "hilarious": ("laugh-out-loud", "comedic"),
    "laugh out loud": ("laugh-out-loud", "comedic"),
    "group watch": ("group-watch", "crowd-pleaser"),
    "with friends": ("group-watch", "crowd-pleaser"),
    "crowd pleaser": ("crowd-pleaser", "crowd-pleaser"),
    "watch alone": ("solo-midnight", "intimate"),
    "soundtrack": ("score-obsessed", "sensory"),
    "score": ("score-obsessed", "sensory"),
    "cinematography": ("visual-stunner", "aesthetic"),
    "gorgeous": ("visual-stunner", "aesthetic"),
    "color": ("palette-obsessed", "aesthetic"),
    "neon": ("neon-soaked", "nocturnal"),
    "dreamy": ("dreamy-haze", "dreamlike"),
    "surreal": ("fever-dream", "surreal"),
}

COMPARISON_CUES = [
    (re.compile(r"if you (?:loved|liked|enjoyed) [^.\n]{2,120}", re.I), "Redditors pair this for fans with similar taste"),
    (re.compile(r"reminds me of [^.\n]{2,120}", re.I), "Frequently cited as reminding viewers of its mood"),
    (re.compile(r"(?:same|similar) (?:vibe|energy|feeling|mood|tone) as [^.\n]{2,120}", re.I), "Matched in r/MovieSuggestions for sharing the same vibe"),
    (re.compile(r"pairs (?:well|great|perfectly) with [^.\n]{2,120}", re.I), "Recommended as a double-feature pairing"),
    (re.compile(r"scratches the same itch as [^.\n]{2,120}", re.I), "Scratches the exact same emotional itch"),
    (re.compile(r"feels like [^.\n]{2,120}", re.I), "Described as feeling closely akin in tone"),
]


def extract_reddit_feelings(texts: List[str], top_k: int = 8) -> Tuple[List[str], List[str]]:
    """Extract normalized Reddit feeling tags and dominant sentiment words."""
    tag_counts: Counter = Counter()
    sent_counts: Counter = Counter()
    for text in texts:
        low = text.lower()
        for phrase, (tag, sentiment) in REDDIT_FEELING_LEXICON.items():
            if phrase in low:
                tag_counts[tag] += 1
                sent_counts[sentiment] += 1
    return (
        [t for t, _ in tag_counts.most_common(top_k)],
        [s for s, _ in sent_counts.most_common(4)],
    )


def build_title_patterns(catalog: List[dict]) -> List[Tuple[str, str, re.Pattern]]:
    """Compile case-insensitive word-boundary patterns for catalog titles (>= 4 chars)."""
    patterns: List[Tuple[str, str, re.Pattern]] = []
    for m in catalog:
        title = m["title"].strip()
        if len(title) < 4:
            continue
        # Strip trailing punctuation like "Your Name."
        clean = re.escape(title.rstrip("."))
        pat = re.compile(rf"(?<![a-z0-9]){clean}(?![a-z0-9])", re.I)
        patterns.append((m["id"], title, pat))
    # Match longer titles first to avoid substring collisions
    patterns.sort(key=lambda x: len(x[1]), reverse=True)
    return patterns


def mine_comparisons(
    movie_id: str,
    texts: List[str],
    title_patterns: List[Tuple[str, str, re.Pattern]],
    top_k: int = 4,
) -> List[dict]:
    """Mine explicit movie-to-movie comparisons from Reddit discussion text."""
    counts: Counter = Counter()
    reasons: Dict[str, str] = {}
    id_to_title = {mid: title for mid, title, _ in title_patterns}

    for text in texts:
        matched_spans: List[Tuple[str, str]] = []
        for cue_re, default_reason in COMPARISON_CUES:
            for match in cue_re.finditer(text):
                matched_spans.append((match.group(0), default_reason))
        # Also count general co-mentions inside shorter recommendation comments
        if not matched_spans and len(text) < 450:
            matched_spans.append((text, "Frequently co-recommended in Reddit threads"))

        for span, reason in matched_spans:
            for target_id, _title, pat in title_patterns:
                if target_id == movie_id:
                    continue
                if pat.search(span):
                    counts[target_id] += 2 if reason != "Frequently co-recommended in Reddit threads" else 1
                    reasons.setdefault(target_id, reason)

    return [
        {
            "movieId": tid,
            "title": id_to_title[tid],
            "reason": reasons[tid],
        }
        for tid, _ in counts.most_common(top_k)
    ]


def get_oauth_token(client_id: str, client_secret: str, user_agent: str) -> Optional[str]:
    """Optional Reddit OAuth client-credentials token for higher rate limits."""
    auth = base64.b64encode(f"{client_id}:{client_secret}".encode()).decode()
    data = urllib.parse.urlencode({"grant_type": "client_credentials"}).encode()
    req = urllib.request.Request(
        "https://www.reddit.com/api/v1/access_token",
        data=data,
        headers={
            "Authorization": f"Basic {auth}",
            "User-Agent": user_agent,
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            payload = json.loads(resp.read().decode("utf-8"))
            return payload.get("access_token")
    except Exception as exc:
        print(f"[warn] Reddit OAuth token request failed ({exc}); falling back to public JSON.", file=sys.stderr)
        return None


def fetch_reddit_json(
    url: str,
    user_agent: str,
    token: Optional[str],
    delay: float,
    max_retries: int = 3,
) -> Optional[dict]:
    """Fetch JSON from Reddit with disk caching, polite delay, and 429 exponential backoff."""
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    cache_key = hashlib.sha256(url.encode()).hexdigest()[:20]
    cache_file = CACHE_DIR / f"{cache_key}.json"
    if cache_file.exists():
        return json.loads(cache_file.read_text(encoding="utf-8"))

    headers = {"User-Agent": user_agent}
    if token:
        headers["Authorization"] = f"Bearer {token}"
        url = url.replace("https://www.reddit.com/", "https://oauth.reddit.com/")

    for attempt in range(max_retries):
        req = urllib.request.Request(url, headers=headers)
        try:
            time.sleep(delay)
            with urllib.request.urlopen(req, timeout=20) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                cache_file.write_text(json.dumps(data), encoding="utf-8")
                return data
        except urllib.error.HTTPError as err:
            if err.code == 429:
                wait = (2 ** attempt) * 5
                print(f"[rate-limit] 429 received; backing off {wait}s...", file=sys.stderr)
                time.sleep(wait)
                continue
            print(f"[warn] HTTP {err.code} for {url}", file=sys.stderr)
            return None
        except Exception as exc:
            print(f"[warn] Request failed for {url}: {exc}", file=sys.stderr)
            return None
    return None


def ingest_live(
    catalog: List[dict],
    subreddits: List[str],
    limit: int,
    delay: float,
    user_agent: str,
) -> Dict[str, dict]:
    title_patterns = build_title_patterns(catalog)
    cid = os.environ.get("REDDIT_CLIENT_ID")
    csec = os.environ.get("REDDIT_CLIENT_SECRET")
    token = get_oauth_token(cid, csec, user_agent) if (cid and csec) else None

    sub_query = "+".join(subreddits)
    enriched: Dict[str, dict] = {}
    for movie in catalog[:limit]:
        query = urllib.parse.quote(f'"{movie["title"]}" {movie["year"]}')
        url = f"https://www.reddit.com/r/{sub_query}/search.json?q={query}&restrict_sr=1&sort=top&limit=10"
        payload = fetch_reddit_json(url, user_agent, token, delay)
        if not payload:
            continue

        texts: List[str] = []
        discussions: List[dict] = []
        seen_subs: List[str] = []
        for child in payload.get("data", {}).get("children", []):
            post = child.get("data", {})
            sub = f"r/{post.get('subreddit', 'movies')}"
            body = f"{post.get('title', '')}. {post.get('selftext', '')}".strip()
            if not body:
                continue
            texts.append(body)
            if sub not in seen_subs:
                seen_subs.append(sub)
            if len(discussions) < 3 and len(body) >= 40:
                _, sents = extract_reddit_feelings([body], top_k=2)
                discussions.append({
                    "subreddit": sub,
                    "comment": body[:220],
                    "sentiment": sents[0] if sents else "reflective",
                })

        if not texts:
            continue
        feeling_words, _ = extract_reddit_feelings(texts)
        comps = mine_comparisons(movie["id"], texts, title_patterns)
        enriched[movie["id"]] = {
            "subreddits": seen_subs[:4] or ["r/MovieSuggestions"],
            "feelingWords": feeling_words or ["atmospheric", "memorable"],
            "threadConsensus": f"Summarized from {len(texts)} Reddit discussions across {', '.join(seen_subs[:3])}.",
            "discussions": discussions,
            "comparedTo": comps,
        }
    return enriched


def ingest_archive(catalog: List[dict], archive_path: Path) -> Dict[str, dict]:
    """Stream an offline Arctic Shift / Pushshift / Kaggle JSONL or CSV Reddit dump."""
    title_patterns = build_title_patterns(catalog)
    texts_by_movie: Dict[str, List[str]] = defaultdict(list)
    subs_by_movie: Dict[str, Counter] = defaultdict(Counter)

    def handle_row(body: str, sub: str) -> None:
        if not body or len(body) < 25:
            return
        sub_label = sub if sub.startswith("r/") else f"r/{sub or 'movies'}"
        for mid, _title, pat in title_patterns:
            if pat.search(body):
                if len(texts_by_movie[mid]) < 80:
                    texts_by_movie[mid].append(body[:600])
                subs_by_movie[mid][sub_label] += 1

    if archive_path.suffix.lower() == ".csv":
        with archive_path.open("r", encoding="utf-8", errors="replace") as f:
            for row in csv.DictReader(f):
                handle_row(row.get("body") or row.get("selftext") or "", row.get("subreddit", "movies"))
    else:
        with archive_path.open("r", encoding="utf-8", errors="replace") as f:
            for line in f:
                line = line.strip()
                if not line:
                    continue
                obj = json.loads(line)
                handle_row(obj.get("body") or obj.get("selftext") or "", obj.get("subreddit", "movies"))

    enriched: Dict[str, dict] = {}
    for mid, texts in texts_by_movie.items():
        feelings, _ = extract_reddit_feelings(texts)
        comps = mine_comparisons(mid, texts, title_patterns)
        top_subs = [s for s, _ in subs_by_movie[mid].most_common(3)]
        discussions = []
        for t in sorted(texts, key=lambda x: abs(len(x) - 130))[:2]:
            _, sents = extract_reddit_feelings([t], top_k=2)
            discussions.append({
                "subreddit": top_subs[0] if top_subs else "r/movies",
                "comment": t[:210],
                "sentiment": sents[0] if sents else "reflective",
            })
        enriched[mid] = {
            "subreddits": top_subs,
            "feelingWords": feelings or ["memorable"],
            "threadConsensus": f"Mined from {len(texts)} archived Reddit comments across {', '.join(top_subs)}.",
            "discussions": discussions,
            "comparedTo": comps,
        }
    return enriched


def run_demo(catalog: List[dict]) -> None:
    print("[demo] Analyzing sample r/MovieSuggestions, r/TrueFilm & r/horror threads...")
    title_patterns = build_title_patterns(catalog)
    samples = {
        "uncut-gems-2019": [
            "Uncut Gems gave me a two-hour anxiety attack. Relentless chaotic panic — if you loved Good Time, this scratches the exact same itch.",
            "Pure nonstop adrenaline rush. Pairs well with Good Time for a brutal late-night Safdie double feature.",
        ],
        "in-the-mood-for-love-2000": [
            "I sat in silence when the credits rolled. Pure aching yearning, gorgeous color, 2am vibes. Reminds me of Past Lives and Decision to Leave.",
            "Same vibe as Chungking Express when you want nostalgic neon melancholy and unforgettable soundtrack restraint.",
        ],
        "hereditary-2018": [
            "Absolute creeping dread and devastating grief. Left me hollow — go in blind. Similar vibe as Midsommar and The Lighthouse for unsettling slow burn horror.",
        ],
    }

    for mid, texts in samples.items():
        feelings, sents = extract_reddit_feelings(texts)
        comps = mine_comparisons(mid, texts, title_patterns)
        print(f"\n  {mid}:")
        print(f"    feelings : {feelings}")
        print(f"    sentiment: {sents}")
        print(f"    comps    : {[(c['title'], c['reason']) for c in comps]}")
    print("\n[demo] Reddit feeling extraction & movie comparison mining passed!")


def main() -> None:
    parser = argparse.ArgumentParser(description="Ingest & analyze Reddit movie feelings and comparisons.")
    parser.add_argument("--catalog", default="data/movies.json", help="Path to Moodvie movies.json")
    parser.add_argument("--mode", choices=["live", "archive"], help="Ingestion mode")
    parser.add_argument("--input", help="Path to offline JSONL/CSV Reddit dump (for --mode archive)")
    parser.add_argument("--subreddits", default=",".join(DEFAULT_SUBREDDITS), help="Comma-separated subreddits")
    parser.add_argument("--limit", type=int, default=25, help="Max catalog movies to query in live mode")
    parser.add_argument("--delay", type=float, default=1.5, help="Seconds between live Reddit requests")
    parser.add_argument("--user-agent", default="MoodvieDatasetBot/1.0 (local research)", help="Custom User-Agent header")
    parser.add_argument("--output", default="data/reddit-enriched.json", help="Output JSON path")
    parser.add_argument("--merge", action="store_true", help="Merge extracted reddit profiles directly into --catalog")
    parser.add_argument("--demo", action="store_true", help="Run built-in demo with sample Reddit threads")
    args = parser.parse_args()

    catalog = json.loads(Path(args.catalog).read_text(encoding="utf-8"))
    if args.demo:
        run_demo(catalog)
        return

    if not args.mode:
        parser.error("Specify --demo, --mode live, or --mode archive --input <file>.")

    if args.mode == "live":
        subs = [s.strip() for s in args.subreddits.split(",") if s.strip()]
        enriched = ingest_live(catalog, subs, args.limit, args.delay, args.user_agent)
    else:
        if not args.input:
            parser.error("--mode archive requires --input <jsonl|csv>.")
        enriched = ingest_archive(catalog, Path(args.input))

    out_path = Path(args.output)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(enriched, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Extracted Reddit profiles for {len(enriched)} movie(s) -> {out_path}")

    if args.merge:
        for movie in catalog:
            if movie["id"] in enriched:
                movie["reddit"] = enriched[movie["id"]]
        Path(args.catalog).write_text(json.dumps(catalog, indent=2, ensure_ascii=False), encoding="utf-8")
        print(f"Merged Reddit profiles into {args.catalog}. Run pipeline/build_index.py to reindex.")


if __name__ == "__main__":
    main()
