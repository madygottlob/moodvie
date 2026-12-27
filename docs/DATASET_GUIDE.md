# Building & Scaling Your Moodvie Dataset

Moodvie ships with a curated, richly profiled starter catalog (~100 films) indexed into `data/movies-index.json`, so everything runs out of the box with zero API keys or external downloads.

Because Letterboxd does **not** offer a public open API and actively blocks scraping, the cleanest and most reliable way to build a **10,000+ movie dataset** is combining public movie/review datasets with TMDB metadata and Moodvie's local `pipeline/` scripts.

---

## 1. Where to Get Large, Free Datasets

| Source | What It Gives You | Best For |
| --- | --- | --- |
| **Kaggle: Letterboxd Movies & Reviews datasets** | Community ratings, short crowd reviews, themes, genres, runtime | Crowd review vibe keywords & Letterboxd-style ratings |
| **Kaggle: Full TMDB Movies Dataset (`TMDB_movie_dataset_v11.csv`)** | 1M+ films, synopses, languages, vote counts, poster/backdrop paths | Coverage, foreign-language filtering, backdrop URLs |
| **TMDB API (free developer key)** | Credits (cinematographer, composer, director), official stills/backdrops | Real color grading extraction & crew matching |
| **MovieLens 25M** | High-volume user rating matrices & tags | Collaborative "if you loved X" taste signals |

Download your chosen CSVs into `pipeline/raw_data/` (already gitignored).

---

## 2. Three-Step Scaling Pipeline

### Step A — Ingest & Aggregate Reviews (`ingest_kaggle.py`)

Merge your Letterboxd and TMDB exports, filter to films with enough crowd reviews, compute crowd rating tiers, and extract top review keywords + representative snippets:

```bash
python3 pipeline/ingest_kaggle.py \
  --letterboxd-movies pipeline/raw_data/movies.csv \
  --letterboxd-reviews pipeline/raw_data/reviews.csv \
  --tmdb-movies pipeline/raw_data/TMDB_movie_dataset_v11.csv \
  --min-reviews 5 \
  --limit 5000 \
  --output data/ingested-movies.json
```

Quick check with built-in demo data (no CSV downloads needed):

```bash
python3 pipeline/ingest_kaggle.py --demo
```

### Step B — Enrich Color Grading, Score & Style (`enrich_craft.py`)

To match movies by **score/soundtrack**, **color grading**, and **directorial style**:

1. **Color Grading Palettes**: Save backdrop stills (e.g., from TMDB) as `pipeline/raw_data/stills/<movie-id>.jpg`. The script uses Pillow median-cut quantization to extract each film's 5 dominant hex colors (sorted shadow → highlight) and classifies them into grading tags (`neon-nocturne`, `golden-warmth`, `pastel-symmetry`, `teal-amber`, `bleak-desaturated`, etc.).
2. **Score, Style & Emotional Vibe**: Optionally pass `--use-gemini` with `GEMINI_API_KEY` set to summarize aggregated crowd reviews into structured `feelings`, `soundtrackStyles`, `soundtrackNotes`, `visualNotes`, `styleTags`, and `pacing`. Every response is disk-cached in `pipeline/.cache/` so reruns are cheap and resumable.

```bash
pip install Pillow google-genai
export GEMINI_API_KEY="your-key-here"

python3 pipeline/enrich_craft.py \
  --input data/ingested-movies.json \
  --output data/movies-enriched.json \
  --stills-dir pipeline/raw_data/stills \
  --use-gemini
```

### Step C — Build the Multi-Aspect Search Index (`build_index.py`)

Validate every record and compile 5 separate L2-normalized TF-IDF vector spaces plus perceptual CIELAB color vectors:

```bash
python3 pipeline/build_index.py \
  --input data/movies-enriched.json \
  --output data/movies-index.json
```

#### Optional: Dense Neural Embeddings

When scaling to 5,000+ movies, install `sentence-transformers` and add `--use-neural` to also compute dense semantic embeddings (`all-MiniLM-L6-v2`):

```bash
pip install sentence-transformers numpy
python3 pipeline/build_index.py --use-neural
```

---

## 3. Adding Reddit Discussions & Movie Comparisons (`ingest_reddit.py`)

Moodvie includes a dedicated Reddit sentiment and comparison-graph analyzer in `pipeline/ingest_reddit.py`. It extracts **60+ Reddit-native feeling words** (`credits-silence`, `comfort-watch`, `anxiety-attack`, `fever-dream`, `gut-punch`, `2am-vibes`, etc.) and mines explicit movie-to-movie comparison edges (`"if you liked X"`, `"same vibe as X"`, `"pairs well with X"`) across `r/MovieSuggestions`, `r/TrueFilm`, `r/movies`, `r/A24`, `r/horror`, and `r/letterboxd`.

### Test with Built-in Demo Data

```bash
python3 pipeline/ingest_reddit.py --demo
```

### Option A — Live Reddit Search (Rate-Limited + Cached)

Uses Reddit's public JSON endpoints with polite delays and disk caching in `pipeline/.cache/reddit/` (automatically switches to OAuth if `REDDIT_CLIENT_ID` and `REDDIT_CLIENT_SECRET` are set):

```bash
python3 pipeline/ingest_reddit.py \
  --mode live \
  --limit 50 \
  --delay 1.5 \
  --merge
```

### Option B — Offline Archive Dump (Best for 10,000+ Movies)

Stream Arctic Shift, Pushshift, or Kaggle Reddit JSONL/CSV comment dumps with zero rate limits:

```bash
python3 pipeline/ingest_reddit.py \
  --mode archive \
  --input pipeline/raw_data/MovieSuggestions_comments.jsonl \
  --merge
```

After merging, always rebuild the index:

```bash
python3 pipeline/build_index.py
```

---

## 4. How Moodvie Compares Films Across All 6 Craft & Crowd Dimensions

Instead of stuffing everything into a single blob of text, Moodvie keeps **6 independent aspect vectors** per film:

1. **Emotional Vibe (`vibe`)**: Feeling adjectives, vibe summary, tagline, genres, ending tone, and synopsis.
2. **Score & Soundtrack (`soundtrack`)**: Composer credits, soundtrack texture tags (e.g., `synth-ambient`, `jazz-noir`, `indie-needle-drop`), and musical notes.
3. **Color Grading (`color` + `paletteLab`)**: Cinematographer credits, grading tags, visual notes, **plus perceptual CIELAB color-palette similarity** using symmetric Chamfer distance between two 5-color palettes.
4. **Directorial Style (`style`)**: Director, pacing, style tags (`slow-burn`, `kinetic`, `deadpan`, `dreamlike`, etc.), and editing/craft notes.
5. **Crowd Reviews (`reviews`)**: Aggregated review consensus, recurring crowd descriptors, and review snippets.
6. **Reddit Sentiment & Comparison Graph (`reddit` + `comparedTo`)**: Recurring Reddit feeling words, thread consensus, discussion excerpts, and bidirectional comparison links that boost canonical pairings when a seed movie is provided.

When a user selects **"Already seen it?"**, Moodvie runs **Rocchio relevance feedback**—pulling the query toward or away from the seen movie's specific aspect vectors (e.g., keeping its `soundtrack` + `color` + `style` while pivoting away from its `vibe`).

---

## 5. Tips for Even Higher Accuracy at Scale

- **Curate your review snippets**: Short, evocative 1–2 sentence reviews (40–200 chars) encode emotional vibe far better than long plot recaps.
- **Extract stills, not just posters**: Movie *posters* are often designed for marketing (bright orange/blue); actual *stills/backdrops* (3–6 frames averaged per film) capture true cinematographic color grading.
- **Keep the catalog quality-filtered**: Even 2,000–5,000 well-reviewed films (`crowdRating >= 3.0`, `>= 5 reviews`) outperform 100,000 noisy stubs for a single-pick oracle.
