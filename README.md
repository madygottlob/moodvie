# Moodvie

A **1999 Blockbuster Video**–inspired movie recommender that gives you **strictly one** tailored movie pick based on how you want to feel—no endless scrolling.

Walk through 5 video-store aisles (or switch to the Full Counter Tuner) and pull physical VHS tape spines off the shelf to match:
- Emotional vibe, adjectives, and free-text mood words
- Group size and ground rules (crowd-pleaser, subtitles, runtime, no gore/horror, etc.)
- Optional reference ("seed") movie, including 12 instant Letterboxd top-rated staff picks and 24-title aisle search
- Craft cues: soundtrack/score, 5-swatch CIELAB color grading, directorial style, and pacing
- Letterboxd-style crowd reviews and Reddit sentiment/comparison edges across 145 curated films
- **Where to Watch, Rent, or Buy (US)** right on the checked-out thermal receipt (with 1 free "Already seen it" exchange using Rocchio relevance feedback)

## Quick Start

```bash
npm install
npm run dev
```

Open the local URL printed by Next.js (usually `http://localhost:3000`, or `http://localhost:3001` if port 3000 is busy).

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm test` | Run the matching engine & watch-provider unit tests |
| `npm run build` | Build the production Next.js bundle |
| `npm run start` | Serve the production build |
| `npm run index:build` | Rebuild `data/movies-index.json` via Python (`pipeline/build_index.py`) |

## Optional: Live Streaming Availability

Curated US Stream / Rent / Buy links work out of the box with no API key required. To enable live US availability lookups via TMDB/JustWatch, create a `.env.local` file (gitignored—never commit secrets):

```bash
TMDB_API_KEY=your_tmdb_api_key_here
```

## Project Structure

```text
src/
  app/              Next.js App Router pages, layout, styles, and API routes (/api/*)
  components/       Blockbuster gondola shelves, VHS spines, guided aisles, reveal & receipt UI
  lib/              6-axis matching engine, lexicon, CIELAB color math, watch providers & tests
  types/            Shared TypeScript types
data/
  movies.json       Curated 145-film catalog with reviews, craft metadata & Reddit profiles
  movies-index.json Precomputed 6-axis TF-IDF + CIELAB vector index
pipeline/           Python indexing, Kaggle/Reddit ingestion, and enrichment scripts
docs/
  DATASET_GUIDE.md  Schema and ingestion guide for expanding the movie catalog
```

## Contributing

1. Fork or branch from `main` (e.g., `git checkout -b feat/my-change`).
2. Keep `STOPWORDS` and `normalizeStem` in `src/lib/lexicon.ts` synced with `pipeline/build_index.py`.
3. Run `npm run typecheck && npm test` before opening a pull request.
4. If you update `data/movies.json`, run `npm run index:build` to regenerate `data/movies-index.json`.
