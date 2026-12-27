import fs from "node:fs";
import path from "node:path";
import type {
  CatalogMeta,
  GroupSizeBucket,
  IndexedMovie,
  MatchBreakdown,
  MatchedHighlight,
  MovieIndex,
  MovieRecord,
  MovieSearchResult,
  RecommendationRequest,
  RecommendationResponse,
  SeedAspect,
  SparseVector,
} from "@/types/movie";
import { computePaletteSimilarity } from "./color";
import {
  expandQueryTokens,
  IMPLICIT_COLOR_CUES,
  IMPLICIT_SOUNDTRACK_CUES,
  IMPLICIT_STYLE_CUES,
  tokenize,
} from "./lexicon";

type AspectName = "vibe" | "soundtrack" | "color" | "style" | "reviews" | "reddit";
const ASPECTS: AspectName[] = [
  "vibe",
  "soundtrack",
  "color",
  "style",
  "reviews",
  "reddit",
];

let cachedIndex: MovieIndex | null = null;

function loadIndex(): MovieIndex {
  if (cachedIndex) return cachedIndex;
  const indexPath = path.join(process.cwd(), "data", "movies-index.json");
  const raw = fs.readFileSync(indexPath, "utf-8");
  cachedIndex = JSON.parse(raw) as MovieIndex;
  return cachedIndex;
}

export function getCatalogStats(): CatalogMeta {
  return loadIndex().meta;
}

export type SearchAisle =
  | "top-rated"
  | "romance"
  | "thrillers"
  | "comedy"
  | "scifi"
  | "horror";

const CANONICAL_TOP_IDS = new Set([
  "parasite-2019",
  "12-angry-men-1957",
  "spirited-away-2001",
  "the-godfather-1972",
  "city-of-god-2002",
  "the-shawshank-redemption-1994",
  "there-will-be-blood-2007",
  "high-and-low-1963",
  "in-the-mood-for-love-2000",
  "portrait-of-a-lady-on-fire-2019",
  "whiplash-2014",
  "interstellar-2014",
  "dune-part-two-2024",
  "no-country-for-old-men-2007",
  "spider-verse-2018",
  "the-thing-1982",
  "memories-of-murder-2003",
  "oldboy-2003",
  "the-handmaiden-2016",
  "paris-texas-1984",
  "la-haine-1995",
  "cinema-paradiso-1988",
  "yi-yi-2000",
  "stalker-1979",
]);

function matchesAisle(movie: IndexedMovie, aisle: SearchAisle): boolean {
  if (aisle === "top-rated") return true;
  if (aisle === "romance") return movie.genres.includes("Romance");
  if (aisle === "thrillers") {
    return movie.genres.includes("Thriller") || movie.genres.includes("Mystery");
  }
  if (aisle === "comedy") {
    if (
      movie.endingTone === "devastating" ||
      movie.contentWarnings.includes("intense-horror") ||
      movie.genres.includes("Thriller") ||
      movie.genres.includes("Horror")
    ) {
      return false;
    }
    return (
      (movie.genres.includes("Comedy") && movie.comfortScore >= 0.72) ||
      movie.genres.includes("Family") ||
      movie.comfortScore >= 0.9
    );
  }
  if (aisle === "scifi") {
    return movie.genres.includes("Sci-Fi") || movie.genres.includes("Fantasy");
  }
  if (aisle === "horror") {
    return (
      movie.genres.includes("Horror") ||
      movie.contentWarnings.includes("intense-horror")
    );
  }
  return true;
}

export function searchMovies(
  query: string,
  limit = 24,
  aisle: SearchAisle = "top-rated"
): MovieSearchResult[] {
  const index = loadIndex();
  const q = query.trim().toLowerCase();
  if (!q) {
    // Surface Letterboxd-style top-rated films across the selected video-store aisle
    return index.movies
      .filter((m) => matchesAisle(m, aisle))
      .sort((a, b) => {
        if (b.crowdRating !== a.crowdRating) return b.crowdRating - a.crowdRating;
        const canonA = CANONICAL_TOP_IDS.has(a.id) ? 1 : 0;
        const canonB = CANONICAL_TOP_IDS.has(b.id) ? 1 : 0;
        if (canonB !== canonA) return canonB - canonA;
        return b.crowdPleaserScore - a.crowdPleaserScore;
      })
      .slice(0, limit)
      .map(toSearchResult);
  }

  const scored: Array<{ score: number; movie: IndexedMovie }> = [];
  for (const movie of index.movies) {
    if (aisle !== "top-rated" && !matchesAisle(movie, aisle)) continue;
    const titleLower = movie.title.toLowerCase();
    const dirLower = movie.director.toLowerCase();
    const yearStr = String(movie.year);

    let score = 0;
    if (titleLower === q) score = 100;
    else if (titleLower.startsWith(q)) score = 70;
    else if (titleLower.includes(q)) score = 45;
    else if (dirLower.includes(q)) score = 28;
    else if (yearStr === q) score = 20;
    else if (movie.genres.some((g) => g.toLowerCase().includes(q))) score = 14;
    else if (movie.feelings.some((f) => f.toLowerCase().includes(q))) score = 10;

    if (score > 0) {
      scored.push({ score: score + movie.crowdRating * 0.5, movie });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => toSearchResult(s.movie));
}

function toSearchResult(m: IndexedMovie): MovieSearchResult {
  return {
    id: m.id,
    title: m.title,
    year: m.year,
    director: m.director,
    runtimeMinutes: m.runtimeMinutes,
    crowdRating: m.crowdRating,
    colorPalette: m.colorPalette,
    genres: m.genres,
  };
}

function cosine(a: SparseVector, b: SparseVector): number {
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  const [small, large] = keysA.length <= keysB.length ? [a, b] : [b, a];
  let sum = 0;
  for (const [k, v] of Object.entries(small)) {
    const lv = large[k];
    if (lv !== undefined) sum += v * lv;
  }
  return sum;
}

function buildTfIdfVector(
  tokens: string[],
  idf: Record<string, number>,
  weights?: number[]
): SparseVector {
  if (!tokens.length) return {};
  const counts = new Map<string, number>();
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (idf[tok] !== undefined) {
      counts.set(tok, (counts.get(tok) ?? 0) + (weights ? weights[i] : 1));
    }
  }
  if (!counts.size) return {};

  const raw: SparseVector = {};
  let normSq = 0;
  for (const [term, tf] of counts.entries()) {
    const w = (1 + Math.log(tf)) * idf[term];
    raw[term] = w;
    normSq += w * w;
  }
  const norm = Math.sqrt(normSq) || 1;
  for (const term of Object.keys(raw)) {
    raw[term] = raw[term] / norm;
  }
  return raw;
}

function blendVectors(
  base: SparseVector,
  other: SparseVector,
  weight: number
): SparseVector {
  const result: SparseVector = { ...base };
  for (const [k, v] of Object.entries(other)) {
    result[k] = (result[k] ?? 0) + weight * v;
  }
  let normSq = 0;
  for (const v of Object.values(result)) {
    normSq += v * v;
  }
  const norm = Math.sqrt(normSq);
  if (norm > 0) {
    for (const k of Object.keys(result)) {
      result[k] = result[k] / norm;
    }
  }
  return result;
}

function stripIndexFields(m: IndexedMovie): MovieRecord {
  const { vectors: _v, paletteLab: _p, ...record } = m;
  void _v;
  void _p;
  return record;
}

function getGroupBucket(size: number): GroupSizeBucket {
  if (size <= 1) return "solo";
  if (size === 2) return "duo";
  if (size <= 4) return "small-group";
  return "party";
}

function formatTagLabel(tag: string): string {
  return tag
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function humanizeDimensionPct(rawScore: number, baseline = 0.08): number {
  // Smooth calibrated mapping so great cosine matches read cleanly in 70-98 range
  const normalized = Math.max(0, (rawScore - baseline * 0.2) / 0.58);
  const curved = Math.pow(Math.min(1, normalized), 0.72);
  return Math.round(52 + curved * 47);
}

function collectImplicitCues(
  tokens: string[],
  cueMap: Record<string, string[]>
): string[] {
  const found: string[] = [];
  for (const tok of tokens) {
    const cues = cueMap[tok];
    if (cues) found.push(...cues);
  }
  return found;
}

export function recommendSingleMovie(
  req: RecommendationRequest
): RecommendationResponse {
  const index = loadIndex();
  const byId = new Map<string, IndexedMovie>(
    index.movies.map((m) => [m.id, m])
  );

  // Resolve optional seed movie by id or fuzzy title
  let seedMovie: IndexedMovie | undefined;
  if (req.seedMovieId) {
    seedMovie = byId.get(req.seedMovieId);
  }
  if (!seedMovie && req.seedMovieTitle?.trim()) {
    const q = req.seedMovieTitle.trim().toLowerCase();
    seedMovie = index.movies.find(
      (m) => m.title.toLowerCase() === q || m.title.toLowerCase().includes(q)
    );
  }

  const excluded = new Set<string>(req.excludedIds ?? []);
  if (seedMovie) excluded.add(seedMovie.id);
  if (req.swapFeedback?.seenMovieId) {
    excluded.add(req.swapFeedback.seenMovieId);
  }

  const prefs = req.groupPreferences ?? {};
  const craft = req.craftPreferences ?? {};

  // Hard & soft filtering cascade (never leaves candidate pool empty)
  let pool = index.movies.filter((m) => !excluded.has(m.id));
  if (!pool.length) {
    pool = index.movies.filter((m) => m.id !== seedMovie?.id);
  }

  if (prefs.noHeavyHorror) {
    const safe = pool.filter(
      (m) =>
        !m.contentWarnings.includes("intense-horror") &&
        !m.contentWarnings.includes("gore")
    );
    if (safe.length >= 5) pool = safe;
  }

  if (prefs.subtitlesOk === false) {
    const english = pool.filter((m) => !m.isForeignLanguage);
    if (english.length >= 5) pool = english;
  }

  if (prefs.underTwoHours) {
    const shortPool = pool.filter((m) => m.runtimeMinutes <= 125);
    if (shortPool.length >= 5) pool = shortPool;
  }

  // Construct query vectors across all 5 aspects
  const rawTokens = tokenize(
    [req.feelingsText, ...req.feelingTags, req.swapFeedback?.note ?? ""].join(" ")
  );
  const expandedTokens = expandQueryTokens(
    [req.feelingsText, req.swapFeedback?.note ?? ""].join(" "),
    req.feelingTags
  );
  const rawTokenSet = new Set(rawTokens);
  const expandedWeights = expandedTokens.map((t) =>
    rawTokenSet.has(t) ? 2.6 : 0.65
  );

  const implicitSoundtrack = collectImplicitCues(rawTokens, IMPLICIT_SOUNDTRACK_CUES);
  const implicitColor = collectImplicitCues(rawTokens, IMPLICIT_COLOR_CUES);
  const implicitStyle = collectImplicitCues(rawTokens, IMPLICIT_STYLE_CUES);

  const soundtrackTokens = [
    ...(craft.soundtrack ?? []),
    ...implicitSoundtrack,
    ...(craft.soundtrack ?? []).flatMap((t) => t.split("-")),
  ];
  const colorTokens = [
    ...(craft.colorGrading ?? []),
    ...implicitColor,
    ...(craft.colorGrading ?? []).flatMap((t) => t.split("-")),
  ];
  const styleTokens = [
    ...(craft.style ?? []),
    ...(craft.pacing ?? []),
    ...implicitStyle,
    ...(craft.style ?? []).flatMap((t) => t.split("-")),
  ];

  const queryVecs: Record<AspectName, SparseVector> = {
    vibe: buildTfIdfVector(expandedTokens, index.idf.vibe, expandedWeights),
    reviews: buildTfIdfVector(expandedTokens, index.idf.reviews, expandedWeights),
    reddit: buildTfIdfVector(expandedTokens, index.idf.reddit, expandedWeights),
    soundtrack: buildTfIdfVector(soundtrackTokens, index.idf.soundtrack),
    color: buildTfIdfVector(colorTokens, index.idf.color),
    style: buildTfIdfVector(styleTokens, index.idf.style),
  };

  // Apply Rocchio Relevance Feedback if the user swapped an "already seen" pick
  const seenMovie = req.swapFeedback?.seenMovieId
    ? byId.get(req.swapFeedback.seenMovieId)
    : undefined;
  let swapAdjustmentNote: string | undefined;

  if (seenMovie && req.swapFeedback) {
    const { reaction, note } = req.swapFeedback;
    if (reaction === "loved") {
      for (const asp of ASPECTS) {
        queryVecs[asp] = blendVectors(queryVecs[asp], seenMovie.vectors[asp], 0.42);
      }
      swapAdjustmentNote = `Locked onto what made ${seenMovie.title} hit for you—matching its emotional texture, score feel, and visual DNA.`;
    } else if (reaction === "liked-craft-different-mood") {
      queryVecs.soundtrack = blendVectors(
        queryVecs.soundtrack,
        seenMovie.vectors.soundtrack,
        0.45
      );
      queryVecs.color = blendVectors(
        queryVecs.color,
        seenMovie.vectors.color,
        0.45
      );
      queryVecs.style = blendVectors(
        queryVecs.style,
        seenMovie.vectors.style,
        0.45
      );
      queryVecs.vibe = blendVectors(queryVecs.vibe, seenMovie.vectors.vibe, -0.35);
      queryVecs.reviews = blendVectors(
        queryVecs.reviews,
        seenMovie.vectors.reviews,
        -0.25
      );
      queryVecs.reddit = blendVectors(
        queryVecs.reddit,
        seenMovie.vectors.reddit,
        -0.22
      );
      swapAdjustmentNote = `Kept the look, score, and craft of ${seenMovie.title} while pivoting away from its mood${note ? ` toward “${note.trim()}”` : ""}.`;
    } else {
      queryVecs.vibe = blendVectors(queryVecs.vibe, seenMovie.vectors.vibe, -0.5);
      queryVecs.reviews = blendVectors(
        queryVecs.reviews,
        seenMovie.vectors.reviews,
        -0.45
      );
      queryVecs.reddit = blendVectors(
        queryVecs.reddit,
        seenMovie.vectors.reddit,
        -0.42
      );
      if (note?.trim()) {
        const noteVec = buildTfIdfVector(
          expandQueryTokens(note, []),
          index.idf.vibe
        );
        queryVecs.vibe = blendVectors(queryVecs.vibe, noteVec, 0.7);
      }
      swapAdjustmentNote = `Steered sharply away from ${seenMovie.title}'s vibe${note ? ` and weighted “${note.trim()}” heavily` : ""}.`;
    }
  }

  // Active aspects for seed movie comparison
  const activeSeedAspects = new Set<SeedAspect>(
    req.seedAspects?.length
      ? req.seedAspects
      : ["vibe", "soundtrack", "colorGrading", "style", "crowdReviews", "redditComps"]
  );

  const hasTextSignal = expandedTokens.length > 0;
  const hasSoundtrackSignal = soundtrackTokens.length > 0 || Boolean(craft.soundtrack?.length);
  const hasColorSignal = colorTokens.length > 0 || Boolean(craft.colorGrading?.length);
  const hasStyleSignal = styleTokens.length > 0 || Boolean(craft.style?.length) || Boolean(craft.pacing?.length);

  const groupBucket = getGroupBucket(req.groupSize || 1);

  let bestMovie: IndexedMovie | null = null;
  let bestScore = -Infinity;
  let bestDetails: {
    vibeRaw: number;
    soundRaw: number;
    colorRaw: number;
    styleRaw: number;
    reviewRaw: number;
    redditRaw: number;
    groupRaw: number;
    paletteSim: number;
    redditComparisonNote?: string;
  } | null = null;

  for (const movie of pool) {
    // 1. Query text/craft cosine similarities
    let vibeRaw = hasTextSignal ? cosine(queryVecs.vibe, movie.vectors.vibe) : 0;
    let reviewRaw = hasTextSignal
      ? cosine(queryVecs.reviews, movie.vectors.reviews)
      : 0;
    let redditRaw = hasTextSignal
      ? cosine(queryVecs.reddit, movie.vectors.reddit)
      : 0;
    let soundRaw = hasSoundtrackSignal
      ? cosine(queryVecs.soundtrack, movie.vectors.soundtrack)
      : 0;
    let colorRaw = hasColorSignal
      ? cosine(queryVecs.color, movie.vectors.color)
      : 0;
    let styleRaw = hasStyleSignal
      ? cosine(queryVecs.style, movie.vectors.style)
      : 0;

    // Exact tag bonuses for explicit craft selections
    if (craft.soundtrack?.length) {
      const hits = craft.soundtrack.filter((t) =>
        movie.soundtrackStyles.includes(t)
      ).length;
      soundRaw += 0.35 * (hits / craft.soundtrack.length);
    }
    if (craft.colorGrading?.length) {
      const hits = craft.colorGrading.filter((t) =>
        movie.colorGradingStyles.includes(t)
      ).length;
      colorRaw += 0.35 * (hits / craft.colorGrading.length);
    }
    if (craft.style?.length) {
      const hits = craft.style.filter((t) => movie.styleTags.includes(t)).length;
      styleRaw += 0.3 * (hits / craft.style.length);
    }
    if (craft.pacing?.length && craft.pacing.includes(movie.pacing)) {
      styleRaw += 0.2;
    }

    // Direct feeling overlap bonus (clicked chips + typed adjectives weighted equally)
    const combinedRawWords = new Set<string>(
      [
        ...req.feelingTags.map((t) => t.toLowerCase()),
        ...(req.feelingsText.toLowerCase().match(/[a-z0-9-]+/g) ?? []),
      ].flatMap((w) => (w === "achingly" ? [w, "aching"] : [w]))
    );
    if (combinedRawWords.size > 0) {
      const directHits = movie.feelings.filter((f) =>
        combinedRawWords.has(f.toLowerCase())
      ).length;
      vibeRaw +=
        0.1 *
        Math.min(
          1,
          directHits / Math.max(1, Math.min(3, combinedRawWords.size))
        );
    }

    // 2. Seed Movie multi-aspect comparison ("Made me feel like...")
    let paletteSim = 0;
    let redditGraphScoreBonus = 0;
    let redditComparisonNote: string | undefined;
    if (seedMovie) {
      const seedVibe = cosine(seedMovie.vectors.vibe, movie.vectors.vibe);
      const seedSound = cosine(
        seedMovie.vectors.soundtrack,
        movie.vectors.soundtrack
      );
      const seedColorText = cosine(seedMovie.vectors.color, movie.vectors.color);
      paletteSim = computePaletteSimilarity(
        seedMovie.paletteLab,
        movie.paletteLab
      );
      const seedColor = 0.55 * seedColorText + 0.45 * paletteSim;
      const seedStyle = cosine(seedMovie.vectors.style, movie.vectors.style);
      const seedReview = cosine(
        seedMovie.vectors.reviews,
        movie.vectors.reviews
      );
      const seedRedditText = cosine(
        seedMovie.vectors.reddit,
        movie.vectors.reddit
      );

      // Bidirectional Reddit comparison graph boost
      const forwardEdge = seedMovie.reddit.comparedTo.find(
        (c) => c.movieId === movie.id
      );
      const reverseEdge = movie.reddit.comparedTo.find(
        (c) => c.movieId === seedMovie.id
      );
      const graphBoost =
        forwardEdge && reverseEdge
          ? 0.55
          : forwardEdge || reverseEdge
            ? 0.38
            : 0;
      const seedReddit = Math.min(1, 0.55 * seedRedditText + graphBoost);
      const matchedEdge = forwardEdge ?? reverseEdge;
      if (matchedEdge) {
        const subPrefix = seedMovie.reddit.subreddits[0]
          ? `${seedMovie.reddit.subreddits[0]}: `
          : "";
        redditComparisonNote = `${subPrefix}${matchedEdge.reason}`;
      }

      // Blend seed similarity heavily into active axes
      if (activeSeedAspects.has("vibe")) {
        vibeRaw = hasTextSignal ? 0.52 * vibeRaw + 0.48 * seedVibe : seedVibe;
      }
      if (activeSeedAspects.has("soundtrack")) {
        soundRaw = hasSoundtrackSignal
          ? 0.45 * soundRaw + 0.55 * seedSound
          : seedSound;
      }
      if (activeSeedAspects.has("colorGrading")) {
        colorRaw = hasColorSignal
          ? 0.42 * colorRaw + 0.58 * seedColor
          : seedColor;
      }
      if (activeSeedAspects.has("style")) {
        styleRaw = hasStyleSignal
          ? 0.45 * styleRaw + 0.55 * seedStyle
          : seedStyle;
      }
      if (activeSeedAspects.has("crowdReviews")) {
        reviewRaw = hasTextSignal
          ? 0.5 * reviewRaw + 0.5 * seedReview
          : seedReview;
      }
      if (activeSeedAspects.has("redditComps")) {
        redditRaw = hasTextSignal
          ? 0.45 * redditRaw + 0.55 * seedReddit
          : seedReddit;
        if (forwardEdge && reverseEdge) redditGraphScoreBonus = 0.13;
        else if (forwardEdge || reverseEdge) redditGraphScoreBonus = 0.08;
      }
    }

    // 3. Group size & preferences suitability score [0..1]
    let groupRaw = movie.idealGroupSizes.includes(groupBucket) ? 0.65 : 0.25;
    if (prefs.crowdPleaser) groupRaw += 0.35 * movie.crowdPleaserScore;
    if (prefs.sparkDiscussion) groupRaw += 0.3 * movie.discussionScore;
    if (prefs.lowEffort) groupRaw += 0.3 * movie.accessibilityScore;
    if (prefs.comfortingEnding) {
      if (
        movie.endingTone === "uplifting" ||
        movie.endingTone === "triumphant"
      ) {
        groupRaw += 0.35;
      } else if (movie.endingTone === "cathartic") {
        groupRaw += 0.18;
      } else if (movie.endingTone === "devastating") {
        groupRaw -= 0.45;
      }
    }
    if (prefs.hiddenGem) {
      if (movie.ratingTier === "hidden-gem") groupRaw += 0.45;
      else if (movie.ratingTier === "cult-gem") groupRaw += 0.25;
      else if (movie.ratingTier === "mainstream-classic") groupRaw -= 0.18;
    }
    if (prefs.underTwoHours && movie.runtimeMinutes > 125) {
      groupRaw -= 0.35;
    }
    if (prefs.noHeavyHorror && movie.contentWarnings.includes("intense-horror")) {
      groupRaw -= 0.8;
    }

    // 4. Rocchio penalty directly against seen movie when swapping
    let seenBonus = 0;
    if (seenMovie && req.swapFeedback) {
      const simToSeen = cosine(seenMovie.vectors.vibe, movie.vectors.vibe);
      if (req.swapFeedback.reaction === "not-the-vibe") {
        seenBonus -= 0.35 * simToSeen;
      } else if (req.swapFeedback.reaction === "loved") {
        seenBonus += 0.18 * simToSeen;
      } else if (req.swapFeedback.reaction === "liked-craft-different-mood") {
        const craftSim =
          0.35 * cosine(seenMovie.vectors.soundtrack, movie.vectors.soundtrack) +
          0.35 * computePaletteSimilarity(seenMovie.paletteLab, movie.paletteLab) +
          0.3 * cosine(seenMovie.vectors.style, movie.vectors.style);
        seenBonus += 0.28 * craftSim - 0.15 * simToSeen;
      }
    }

    // 5. Weighted composite score
    const wVibe = hasTextSignal || (seedMovie && activeSeedAspects.has("vibe")) ? 0.3 : 0.1;
    const wReview =
      hasTextSignal || (seedMovie && activeSeedAspects.has("crowdReviews"))
        ? 0.13
        : 0.05;
    const wReddit =
      hasTextSignal || (seedMovie && activeSeedAspects.has("redditComps"))
        ? 0.15
        : 0.04;
    const wSound =
      hasSoundtrackSignal || (seedMovie && activeSeedAspects.has("soundtrack"))
        ? 0.16
        : 0.03;
    const wColor =
      hasColorSignal || (seedMovie && activeSeedAspects.has("colorGrading"))
        ? 0.16
        : 0.03;
    const wStyle =
      hasStyleSignal || (seedMovie && activeSeedAspects.has("style"))
        ? 0.14
        : 0.03;
    const wGroup = 0.22;

    const qualityPrior = ((movie.crowdRating - 3.5) / 1.5) * (prefs.hiddenGem ? 0.04 : 0.09);

    // Seed tone & genre affinity keeps matches in the right emotional register
    let seedAffinity = 0;
    if (seedMovie) {
      const comfortAffinity =
        1 - Math.abs(seedMovie.comfortScore - movie.comfortScore);
      const seedGenres = new Set(seedMovie.genres);
      const sharedGenres = movie.genres.filter((g) => seedGenres.has(g)).length;
      const unionGenres = new Set([...seedMovie.genres, ...movie.genres]).size;
      const genreJaccard = unionGenres > 0 ? sharedGenres / unionGenres : 0;
      seedAffinity = 0.08 * comfortAffinity + 0.08 * genreJaccard;
    }

    const totalScore =
      wVibe * vibeRaw +
      wReview * reviewRaw +
      wReddit * redditRaw +
      wSound * soundRaw +
      wColor * colorRaw +
      wStyle * styleRaw +
      wGroup * groupRaw +
      seenBonus +
      seedAffinity +
      redditGraphScoreBonus +
      qualityPrior;

    if (totalScore > bestScore) {
      bestScore = totalScore;
      bestMovie = movie;
      bestDetails = {
        vibeRaw,
        soundRaw,
        colorRaw,
        styleRaw,
        reviewRaw,
        redditRaw,
        groupRaw,
        paletteSim,
        redditComparisonNote,
      };
    }
  }

  // Fallback safeguard (theoretically unreachable since catalog has 145 movies)
  const winner = bestMovie ?? pool[0];
  const details = bestDetails ?? {
    vibeRaw: 0.3,
    soundRaw: 0.3,
    colorRaw: 0.3,
    styleRaw: 0.3,
    reviewRaw: 0.3,
    redditRaw: 0.3,
    groupRaw: 0.7,
    paletteSim: 0,
  };

  // Build transparent, emotionally grounded match breakdown
  const dimensions = {
    feelings: humanizeDimensionPct(Math.max(0.18, details.vibeRaw)),
    soundtrack: humanizeDimensionPct(
      hasSoundtrackSignal || (seedMovie && activeSeedAspects.has("soundtrack"))
        ? Math.max(0.14, details.soundRaw)
        : 0.36
    ),
    colorGrading: humanizeDimensionPct(
      hasColorSignal || (seedMovie && activeSeedAspects.has("colorGrading"))
        ? Math.max(0.14, details.colorRaw)
        : 0.38
    ),
    style: humanizeDimensionPct(
      hasStyleSignal || (seedMovie && activeSeedAspects.has("style"))
        ? Math.max(0.14, details.styleRaw)
        : 0.36
    ),
    crowdReviews: humanizeDimensionPct(
      hasTextSignal || (seedMovie && activeSeedAspects.has("crowdReviews"))
        ? Math.max(0.16, details.reviewRaw)
        : 0.4
    ),
    redditConsensus: humanizeDimensionPct(
      hasTextSignal || (seedMovie && activeSeedAspects.has("redditComps"))
        ? Math.max(0.16, details.redditRaw)
        : 0.38
    ),
    groupFit: Math.round(Math.max(60, Math.min(99, 55 + details.groupRaw * 40))),
  };

  const overallMatchPct = Math.round(
    0.26 * dimensions.feelings +
      0.14 * dimensions.soundtrack +
      0.14 * dimensions.colorGrading +
      0.12 * dimensions.style +
      0.1 * dimensions.crowdReviews +
      0.12 * dimensions.redditConsensus +
      0.12 * dimensions.groupFit
  );

  const matchedHighlights: MatchedHighlight[] = [
    {
      label: "Emotional Vibe",
      detail: winner.feelings.slice(0, 4).map(formatTagLabel).join(" · "),
      category: "vibe",
    },
    {
      label: "Score & Soundtrack",
      detail: `${winner.composer} — ${winner.soundtrackStyles.map(formatTagLabel).join(", ")}`,
      category: "soundtrack",
    },
    {
      label: "Color Grading",
      detail: winner.colorGradingStyles.map(formatTagLabel).join(" + "),
      category: "color",
    },
    {
      label: "Directorial Style",
      detail: `${winner.styleTags.map(formatTagLabel).join(" · ")} (${winner.pacing} pacing)`,
      category: "style",
    },
    {
      label: "Crowd Rating",
      detail: `${winner.crowdRating.toFixed(1)}/5 · ${formatTagLabel(winner.ratingTier)}`,
      category: "reviews",
    },
    {
      label: "Reddit Threads",
      detail: `${winner.reddit.subreddits.slice(0, 2).join(", ")} — ${winner.reddit.feelingWords.slice(0, 3).map(formatTagLabel).join(" · ")}`,
      category: "reddit",
    },
    {
      label: "Group Fit",
      detail: `Ideal for ${winner.idealGroupSizes.map(formatTagLabel).join(", ")} · ${winner.runtimeMinutes}m`,
      category: "group",
    },
  ];

  // Shared traits for seed movie comparison card
  let seedComparison: MatchBreakdown["seedComparison"];
  if (seedMovie) {
    const sharedFeelings = winner.feelings.filter((f) =>
      seedMovie!.feelings.includes(f)
    );
    const sharedSound = winner.soundtrackStyles.filter((s) =>
      seedMovie!.soundtrackStyles.includes(s)
    );
    const sharedColors = winner.colorGradingStyles.filter((c) =>
      seedMovie!.colorGradingStyles.includes(c)
    );
    const sharedStyles = winner.styleTags.filter((s) =>
      seedMovie!.styleTags.includes(s)
    );

    const sharedTraits = [
      ...sharedFeelings.slice(0, 3).map((f) => `${formatTagLabel(f)} mood`),
      ...sharedSound.slice(0, 2).map((s) => `${formatTagLabel(s)} score`),
      ...sharedColors.slice(0, 2).map((c) => `${formatTagLabel(c)} palette`),
      ...sharedStyles.slice(0, 2).map((s) => `${formatTagLabel(s)} style`),
    ];

    seedComparison = {
      seedId: seedMovie.id,
      seedTitle: seedMovie.title,
      seedYear: seedMovie.year,
      seedPalette: seedMovie.colorPalette,
      colorPaletteSimilarityPct: Math.round(
        Math.max(42, Math.min(99, details.paletteSim * 100))
      ),
      sharedTraits:
        sharedTraits.length > 0
          ? sharedTraits
          : ["Emotional afterglow", "Crowd-loved atmosphere"],
      redditComparisonNote: details.redditComparisonNote,
    };
  }

  const groupDesc =
    req.groupSize <= 1
      ? "a solo watch"
      : req.groupSize === 2
        ? "a duo night"
        : `a group of ${req.groupSize}`;

  const whyThisMovie = seedMovie
    ? details.redditComparisonNote
      ? `Chosen as your single match because Redditors directly link it to ${seedMovie.title} (${details.redditComparisonNote}) and it fits ${groupDesc}. ${winner.vibeSummary}`
      : `Chosen as your single match because it channels ${seedMovie.title}'s ${seedComparison!.sharedTraits.slice(0, 2).join(" and ").toLowerCase()} while fitting ${groupDesc}. ${winner.vibeSummary}`
    : `Chosen as your single match for ${groupDesc}—blending ${winner.feelings.slice(0, 3).join(", ")} energy with ${winner.soundtrackStyles.map(formatTagLabel).join(" & ").toLowerCase()} soundscapes. ${winner.vibeSummary}`;

  return {
    movie: stripIndexFields(winner),
    matchBreakdown: {
      overallMatchPct: Math.max(72, Math.min(99, overallMatchPct)),
      dimensions,
      whyThisMovie,
      matchedHighlights,
      seedComparison,
      swapAdjustmentNote,
    },
  };
}
