export type SoundtrackTag =
  | "lush-orchestral"
  | "synth-ambient"
  | "indie-needle-drop"
  | "jazz-noir"
  | "minimalist-tension"
  | "electronic-pulse"
  | "folk-acoustic"
  | "playful-whimsical"
  | "diegetic-minimal";

export type ColorGradingTag =
  | "neon-nocturne"
  | "golden-warmth"
  | "pastel-symmetry"
  | "bleak-desaturated"
  | "lush-emerald-crimson"
  | "high-contrast-noir"
  | "sun-bleached"
  | "teal-amber";

export type StyleTag =
  | "slow-burn"
  | "kinetic"
  | "deadpan"
  | "dreamlike"
  | "dialogue-driven"
  | "intimate-handheld"
  | "epic-sweeping"
  | "puzzle-box"
  | "lyrical"
  | "satirical";

export type Pacing =
  | "meditative"
  | "measured"
  | "steady"
  | "brisk"
  | "relentless";

export type EndingTone =
  | "uplifting"
  | "bittersweet"
  | "ambiguous"
  | "devastating"
  | "cathartic"
  | "triumphant";

export type GroupSizeBucket = "solo" | "duo" | "small-group" | "party";

export type ContentWarning =
  | "gore"
  | "intense-horror"
  | "heavy-trauma"
  | "explicit";

export type RatingTier =
  | "mainstream-classic"
  | "beloved-hit"
  | "cinephile-favorite"
  | "cult-gem"
  | "hidden-gem";

export type SeedAspect =
  | "vibe"
  | "soundtrack"
  | "colorGrading"
  | "style"
  | "crowdReviews"
  | "redditComps";

export interface ReviewSnippet {
  quote: string;
  rating: number;
  reviewerVibe: string;
}

export interface RedditDiscussion {
  subreddit: string;
  comment: string;
  sentiment: string;
}

export interface RedditComparison {
  movieId: string;
  title: string;
  reason: string;
}

export interface RedditProfile {
  subreddits: string[];
  feelingWords: string[];
  threadConsensus: string;
  discussions: RedditDiscussion[];
  comparedTo: RedditComparison[];
}

export interface MovieRecord {
  id: string;
  title: string;
  year: number;
  director: string;
  cinematographer: string;
  composer: string;
  runtimeMinutes: number;
  genres: string[];
  language: string;
  isForeignLanguage: boolean;
  tagline: string;
  synopsis: string;
  feelings: string[];
  vibeSummary: string;
  soundtrackStyles: SoundtrackTag[];
  soundtrackNotes: string;
  colorGradingStyles: ColorGradingTag[];
  colorPalette: [string, string, string, string, string];
  visualNotes: string;
  styleTags: StyleTag[];
  pacing: Pacing;
  styleNotes: string;
  crowdRating: number;
  ratingTier: RatingTier;
  reviewConsensus: string;
  reviewKeywords: string[];
  reviewSnippets: ReviewSnippet[];
  idealGroupSizes: GroupSizeBucket[];
  crowdPleaserScore: number;
  discussionScore: number;
  accessibilityScore: number;
  comfortScore: number;
  endingTone: EndingTone;
  contentWarnings: ContentWarning[];
  reddit: RedditProfile;
}

export type SparseVector = Record<string, number>;
export type LabColor = [number, number, number];

export interface IndexedMovie extends MovieRecord {
  vectors: {
    vibe: SparseVector;
    soundtrack: SparseVector;
    color: SparseVector;
    style: SparseVector;
    reviews: SparseVector;
    reddit: SparseVector;
  };
  paletteLab: LabColor[];
}

export interface CatalogMeta {
  version: string;
  builtAt: string;
  movieCount: number;
  reviewSnippetCount: number;
  redditDiscussionCount: number;
  redditComparisonCount: number;
  aspectVocabSizes: {
    vibe: number;
    soundtrack: number;
    color: number;
    style: number;
    reviews: number;
    reddit: number;
  };
  hasNeuralEmbeddings: boolean;
}

export interface MovieIndex {
  meta: CatalogMeta;
  idf: {
    vibe: Record<string, number>;
    soundtrack: Record<string, number>;
    color: Record<string, number>;
    style: Record<string, number>;
    reviews: Record<string, number>;
    reddit: Record<string, number>;
  };
  movies: IndexedMovie[];
}

export interface GroupPreferences {
  crowdPleaser?: boolean;
  subtitlesOk?: boolean;
  underTwoHours?: boolean;
  noHeavyHorror?: boolean;
  sparkDiscussion?: boolean;
  lowEffort?: boolean;
  hiddenGem?: boolean;
  comfortingEnding?: boolean;
}

export interface CraftPreferences {
  soundtrack?: SoundtrackTag[];
  colorGrading?: ColorGradingTag[];
  style?: StyleTag[];
  pacing?: Pacing[];
}

export interface SwapFeedback {
  seenMovieId: string;
  reaction: "loved" | "liked-craft-different-mood" | "not-the-vibe";
  note?: string;
}

export interface RecommendationRequest {
  feelingsText: string;
  feelingTags: string[];
  groupSize: number;
  groupPreferences: GroupPreferences;
  craftPreferences: CraftPreferences;
  seedMovieId?: string;
  seedMovieTitle?: string;
  seedAspects?: SeedAspect[];
  excludedIds?: string[];
  swapFeedback?: SwapFeedback;
}

export interface MatchedHighlight {
  label: string;
  detail: string;
  category: "vibe" | "soundtrack" | "color" | "style" | "reviews" | "group" | "reddit";
}

export interface SeedComparison {
  seedId: string;
  seedTitle: string;
  seedYear: number;
  seedPalette: [string, string, string, string, string];
  colorPaletteSimilarityPct: number;
  sharedTraits: string[];
  redditComparisonNote?: string;
}

export interface MatchBreakdown {
  overallMatchPct: number;
  dimensions: {
    feelings: number;
    soundtrack: number;
    colorGrading: number;
    style: number;
    crowdReviews: number;
    redditConsensus: number;
    groupFit: number;
  };
  whyThisMovie: string;
  matchedHighlights: MatchedHighlight[];
  seedComparison?: SeedComparison;
  swapAdjustmentNote?: string;
}

export interface RecommendationResponse {
  movie: MovieRecord;
  matchBreakdown: MatchBreakdown;
}

export interface MovieSearchResult {
  id: string;
  title: string;
  year: number;
  director: string;
  runtimeMinutes: number;
  crowdRating: number;
  colorPalette: [string, string, string, string, string];
  genres: string[];
}

export interface WatchPlatform {
  name: string;
  type: "stream" | "rent" | "buy";
  url: string;
  badgeColor: string;
  note?: string;
}

export interface WatchAvailability {
  source: "live-tmdb" | "curated";
  region: string;
  stream: WatchPlatform[];
  rent: WatchPlatform[];
  buy: WatchPlatform[];
  justWatchUrl: string;
}
