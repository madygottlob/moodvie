/**
 * Shared tokenizer + emotion/craft synonym expansion lexicon.
 * STOPWORDS and normalizeStem MUST stay strictly in sync with pipeline/build_index.py.
 */

export const STOPWORDS = new Set([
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
  "still", "two", "way", "well", "yet",
]);

const TOKEN_RE = /[a-z0-9]+(?:-[a-z0-9]+)*/g;

export function normalizeStem(token: string): string {
  if (token.length <= 3 || token.includes("-")) return token;
  const rules: Array<[string, number, string]> = [
    ["ingly", 8, ""],
    ["ness", 7, ""],
    ["ment", 7, ""],
    ["tion", 7, ""],
    ["ies", 5, "y"],
  ];
  for (const [suffix, minLen, replacement] of rules) {
    if (token.endsWith(suffix) && token.length >= minLen) {
      return token.slice(0, -suffix.length) + replacement;
    }
  }
  if (token.endsWith("ing") && token.length > 6) return token.slice(0, -3);
  if (token.endsWith("ed") && token.length > 5) return token.slice(0, -2);
  if (token.endsWith("s") && !token.endsWith("ss") && token.length > 4) {
    return token.slice(0, -1);
  }
  return token;
}

export function tokenize(text: string): string[] {
  if (!text) return [];
  const lowered = text
    .toLowerCase()
    .replaceAll("’", "'")
    .replaceAll("—", " ")
    .replaceAll("–", " ");
  const raw = lowered.match(TOKEN_RE) ?? [];
  const tokens: string[] = [];
  for (const tok of raw) {
    if (tok.length < 2 || STOPWORDS.has(tok)) continue;
    if (tok.includes("-")) {
      tokens.push(tok);
      for (const part of tok.split("-")) {
        if (part.length >= 2 && !STOPWORDS.has(part)) {
          tokens.push(normalizeStem(part));
        }
      }
    } else {
      tokens.push(normalizeStem(tok));
    }
  }
  return tokens;
}

/**
 * 50+ everyday mood/feeling/aesthetic phrases mapped to rich cinema descriptor terms.
 */
export const VIBE_SYNONYMS: Record<string, string[]> = {
  sad: ["melancholic", "bittersweet", "aching", "wistful", "heartbreak", "cathartic", "devastating", "tender"],
  cry: ["cathartic", "devastating", "bittersweet", "tender", "emotional", "tearjerker", "heartbreaking"],
  cried: ["cathartic", "devastating", "tender", "emotional", "tearjerker"],
  heartbroken: ["heartbreak", "aching", "longing", "melancholic", "bittersweet", "devastating", "breakup"],
  breakup: ["heartbreak", "aching", "melancholic", "bittersweet", "nostalgic", "cathartic"],
  yearning: ["longing", "aching", "restrained", "romantic", "wistful", "melancholic", "intimate"],
  aching: ["aching", "longing", "yearning", "melancholic", "bittersweet", "tender", "wistful"],
  achingly: ["aching", "longing", "yearning", "melancholic", "bittersweet", "tender", "wistful"],
  longing: ["yearning", "aching", "nostalgic", "romantic", "bittersweet", "wistful"],
  lonely: ["lonely", "solitude", "melancholic", "nocturnal", "quiet", "drifting", "intimate", "rainy-night"],
  nostalgic: ["nostalgic", "wistful", "bittersweet", "memory", "35mm"],
  cozy: ["cozy", "warm", "comforting", "gentle", "whimsical", "charming", "wholesome", "hearth"],
  comfort: ["comforting", "cozy", "warm", "gentle", "wholesome", "uplifting", "healing"],
  wholesome: ["wholesome", "cozy", "warm", "uplifting", "joyful", "tender", "kindness", "comforting"],
  happy: ["joyful", "uplifting", "warm", "playful", "feel-good", "comforting", "charming", "triumphant"],
  joy: ["joyful", "uplifting", "euphoric", "warm", "vibrant", "playful", "triumphant"],
  funny: ["hilarious", "witty", "playful", "chaotic", "deadpan", "satirical", "crowd-pleaser", "comedy"],
  laugh: ["hilarious", "witty", "playful", "fun", "rowdy", "goofy", "crowd-pleaser"],
  chill: ["chill", "breezy", "hangout", "gentle", "peaceful", "quiet", "cozy", "comforting"],
  calm: ["peaceful", "quiet", "meditative", "gentle", "healing", "grounding", "serene"],
  peaceful: ["peaceful", "meditative", "quiet", "gentle", "healing", "cozy", "serene"],
  healing: ["healing", "cathartic", "comforting", "gentle", "peaceful", "warm", "hopeful"],
  autumn: ["autumnal", "cozy", "sweater", "hearth", "nostalgic", "warm", "october", "fall"],
  fall: ["autumnal", "cozy", "nostalgic", "warm", "golden-warmth", "october"],
  winter: ["wintry", "snow", "cozy", "bleak", "fireplace", "melancholic", "holiday"],
  summer: ["sun-drenched", "summer", "warm", "nostalgic", "sun-bleached", "poolside", "breezy"],
  rainy: ["rainy-night", "moody", "atmospheric", "melancholic", "storm", "nocturnal"],
  rain: ["rainy-night", "moody", "atmospheric", "melancholic", "cozy", "storm"],
  night: ["nocturnal", "neon", "rainy-night", "moody", "insomnia", "midnight"],
  midnight: ["nocturnal", "neon", "dreamlike", "hypnotic", "rainy-night", "lonely", "moody"],
  neon: ["neon", "neon-nocturne", "cyberpunk", "nocturnal", "synth", "stylish", "hypnotic"],
  romantic: ["romantic", "intimate", "tender", "yearning", "longing", "dreamlike", "aching", "bittersweet"],
  love: ["romantic", "tender", "warm", "intimate", "longing", "sweet", "bittersweet"],
  cute: ["charming", "whimsical", "cozy", "playful", "warm", "sweet", "gentle"],
  whimsical: ["whimsical", "playful", "quirky", "magical", "pastel-symmetry", "charming", "cozy"],
  quirky: ["quirky", "deadpan", "whimsical", "witty", "playful", "charming", "indie"],
  weird: ["surreal", "dreamlike", "unsettling", "absurd", "psychedelic", "quirky", "hypnotic"],
  trippy: ["surreal", "dreamlike", "psychedelic", "hypnotic", "mind-bending", "existential", "eerie"],
  surreal: ["surreal", "dreamlike", "hypnotic", "mind-bending", "eerie", "poetic", "unsettling"],
  dreamy: ["dreamlike", "lyrical", "ethereal", "hazy", "hypnotic", "romantic", "nostalgic"],
  scary: ["unsettling", "eerie", "dread", "chilling", "terrifying", "haunting", "intense", "nightmarish"],
  creepy: ["unsettling", "eerie", "chilling", "dread", "haunting", "creepy", "paranoid"],
  spooky: ["eerie", "gothic", "haunting", "unsettling", "mystery", "autumnal", "moody"],
  tense: ["tense", "gripping", "suspenseful", "intense", "claustrophobic", "adrenaline", "razor-sharp"],
  stressful: ["anxious", "relentless", "sweaty", "tense", "chaotic", "adrenaline", "intense"],
  anxious: ["anxious", "chaotic", "sweaty", "relentless", "tense", "intense", "paranoid"],
  hype: ["electric", "kinetic", "adrenaline", "hype", "wild", "triumphant", "loud", "crowd-pleaser"],
  electric: ["electric", "kinetic", "vibrant", "stylish", "adrenaline", "intense", "pulsing"],
  cool: ["cool", "sleek", "stylish", "swagger", "noir", "nocturnal", "iconic"],
  stylish: ["stylish", "sleek", "cool", "neon", "opulent", "lush", "cinematography"],
  epic: ["epic", "sweeping", "awe", "grand", "mythic", "immersive", "epic-sweeping"],
  awe: ["awe", "transcendent", "epic", "sweeping", "magical", "wonder", "spiritual"],
  mindblowing: ["mind-bending", "twist", "puzzle-box", "shocking", "clever", "cerebral"],
  twist: ["twist", "puzzle-box", "clever", "shocking", "mystery", "gripping", "unpredictable"],
  smart: ["cerebral", "clever", "puzzle-box", "sharp", "dialogue-driven", "witty", "discussion"],
  deep: ["existential", "reflective", "cathartic", "philosophical", "poetic", "transcendent", "cerebral"],
  existential: ["existential", "reflective", "melancholic", "philosophical", "awe", "quiet", "dense"],
  bittersweet: ["bittersweet", "nostalgic", "tender", "aching", "wistful", "gentle", "melancholic"],
  inspiring: ["inspiring", "uplifting", "triumphant", "hopeful", "cathartic", "warm", "free"],
  hopeful: ["hopeful", "uplifting", "cathartic", "warm", "gentle", "triumphant", "light"],
  dark: ["dark", "bleak", "noir", "moody", "gritty", "chilling", "heavy", "ominous"],
  bleak: ["bleak", "stark", "heavy", "devastating", "desaturated", "raw", "cold"],
  gothic: ["gothic", "lush", "haunting", "moody", "noir", "candlelight", "dramatic"],
  music: ["music-driven", "soundtrack", "jazz", "rock", "score", "orchestral", "needle-drop"],
  jazz: ["jazz-noir", "jazz", "saxophone", "trumpet", "smoky", "nocturnal", "smooth"],
  synth: ["synth-ambient", "electronic-pulse", "synthwave", "analog", "cyberpunk", "nocturnal"],
  food: ["delicious", "comfort", "kitchen", "cozy", "warm", "noodle", "bread", "restaurant"],
  twenties: ["restless", "nostalgic", "quarter-life", "relatable", "youthful", "friendship", "indie"],
  party: ["party", "rowdy", "hilarious", "chaotic", "fun", "crowd-pleaser", "electric", "loud"],
  friends: ["friendship", "hangout", "warm", "crowd-pleaser", "found-family", "fun", "witty"],
  // Reddit-native cinema reaction & thread phrasing
  hollow: ["left-me-hollow", "bleak-grim", "devastating", "credits-silence", "haunting", "gut-punch"],
  bawled: ["ugly-cry", "tearjerker", "cathartic-release", "devastating", "emotional", "gut-punch"],
  sobbing: ["ugly-cry", "tearjerker", "cathartic-release", "devastating", "emotional"],
  panic: ["panic-attack", "anxiety-attack", "nonstop-tension", "chaotic-energy", "adrenaline-rush", "relentless"],
  anxiety: ["anxiety-attack", "panic-attack", "nonstop-tension", "edge-of-seat", "anxious", "relentless", "chaotic-energy"],
  fever: ["fever-dream", "surreal", "dreamlike", "hypnotic-trance", "unsettling", "mind-bend"],
  "comfort-watch": ["comfort-watch", "warm-hug", "cozy-vibes", "rewatchable", "comforting", "gentle"],
  "gut-punch": ["gut-punch", "devastating", "credits-silence", "emotionally-wrecked", "cathartic-release"],
  "credits-silence": ["credits-silence", "lingering-afterglow", "devastating", "haunting", "masterpiece"],
  rewatchable: ["rewatchable", "comfort-watch", "crowd-pleaser", "classic", "feel-good"],
  mindfuck: ["mind-bend", "jaw-drop-twist", "puzzle-box", "surreal", "go-in-blind", "cerebral"],
  underrated: ["underrated-gem", "hidden-gem", "cult-gem", "discovery"],
  masterpiece: ["masterpiece", "credits-silence", "acclaimed", "visual-stunner", "lingering-afterglow"],
  slowburn: ["slow-burn", "meditative", "measured", "atmospheric", "creeping-dread"],
};

/**
 * Implicit craft cue extraction from free-text input so typing "neon synth rainy"
 * automatically activates soundtrack, color, and style aspect vectors too.
 */
export const IMPLICIT_SOUNDTRACK_CUES: Record<string, string[]> = {
  synth: ["synth-ambient", "electronic-pulse"],
  synthwave: ["synth-ambient", "electronic-pulse"],
  electronic: ["electronic-pulse", "synth-ambient"],
  techno: ["electronic-pulse"],
  ambient: ["synth-ambient", "diegetic-minimal"],
  orchestral: ["lush-orchestral"],
  strings: ["lush-orchestral"],
  violin: ["lush-orchestral"],
  piano: ["lush-orchestral", "folk-acoustic"],
  score: ["lush-orchestral", "synth-ambient"],
  jazz: ["jazz-noir"],
  sax: ["jazz-noir"],
  saxophone: ["jazz-noir"],
  indie: ["indie-needle-drop", "folk-acoustic"],
  soundtrack: ["indie-needle-drop", "lush-orchestral"],
  rock: ["indie-needle-drop"],
  folk: ["folk-acoustic"],
  acoustic: ["folk-acoustic"],
  guitar: ["folk-acoustic", "indie-needle-drop"],
  whimsical: ["playful-whimsical"],
  accordion: ["playful-whimsical"],
  silent: ["diegetic-minimal"],
  silence: ["diegetic-minimal"],
  quiet: ["diegetic-minimal", "synth-ambient"],
  tense: ["minimalist-tension"],
  dread: ["minimalist-tension"],
};

export const IMPLICIT_COLOR_CUES: Record<string, string[]> = {
  neon: ["neon-nocturne"],
  cyberpunk: ["neon-nocturne"],
  night: ["neon-nocturne", "high-contrast-noir"],
  pink: ["pastel-symmetry", "neon-nocturne"],
  pastel: ["pastel-symmetry"],
  symmetrical: ["pastel-symmetry"],
  symmetry: ["pastel-symmetry"],
  warm: ["golden-warmth"],
  golden: ["golden-warmth"],
  autumn: ["golden-warmth"],
  cozy: ["golden-warmth", "pastel-symmetry"],
  amber: ["golden-warmth", "teal-amber"],
  sunset: ["golden-warmth", "sun-bleached"],
  summer: ["sun-bleached", "golden-warmth"],
  sunny: ["sun-bleached"],
  desert: ["sun-bleached"],
  bleak: ["bleak-desaturated"],
  gray: ["bleak-desaturated"],
  winter: ["bleak-desaturated"],
  rainy: ["bleak-desaturated", "neon-nocturne", "teal-amber"],
  noir: ["high-contrast-noir"],
  monochrome: ["high-contrast-noir"],
  bw: ["high-contrast-noir"],
  green: ["lush-emerald-crimson"],
  emerald: ["lush-emerald-crimson"],
  red: ["lush-emerald-crimson"],
  crimson: ["lush-emerald-crimson"],
  blue: ["teal-amber", "neon-nocturne"],
  teal: ["teal-amber"],
};

export const IMPLICIT_STYLE_CUES: Record<string, string[]> = {
  slow: ["slow-burn", "meditative"],
  meditative: ["slow-burn", "meditative"],
  fast: ["kinetic", "brisk", "relentless"],
  chaotic: ["kinetic", "relentless"],
  intense: ["kinetic", "relentless"],
  deadpan: ["deadpan"],
  dry: ["deadpan"],
  dreamy: ["dreamlike"],
  surreal: ["dreamlike"],
  poetic: ["lyrical"],
  lyrical: ["lyrical"],
  talky: ["dialogue-driven"],
  dialogue: ["dialogue-driven"],
  conversation: ["dialogue-driven"],
  intimate: ["intimate-handheld"],
  raw: ["intimate-handheld"],
  epic: ["epic-sweeping"],
  grand: ["epic-sweeping"],
  puzzle: ["puzzle-box"],
  twist: ["puzzle-box"],
  mystery: ["puzzle-box"],
  satire: ["satirical"],
  satirical: ["satirical"],
  ironic: ["satirical"],
};

export function expandQueryTokens(rawText: string, tags: string[] = []): string[] {
  const baseTokens = tokenize([...tags, rawText].join(" "));
  const rawWords = [...tags, rawText]
    .join(" ")
    .toLowerCase()
    .match(/[a-z0-9-]+/g) ?? [];
  const expanded: string[] = [...baseTokens];
  const seen = new Set<string>(baseTokens);

  // Check exact raw words (e.g. "achingly", "longing") AND stemmed tokens against synonyms
  for (const tok of [...rawWords, ...baseTokens]) {
    const matchKey = VIBE_SYNONYMS[tok]
      ? tok
      : Object.keys(VIBE_SYNONYMS).find((k) => normalizeStem(k) === tok);
    if (matchKey) {
      for (const syn of VIBE_SYNONYMS[matchKey]) {
        for (const subTok of tokenize(syn)) {
          if (!seen.has(subTok)) {
            expanded.push(subTok);
            seen.add(subTok);
          }
        }
      }
    }
  }
  return expanded;
}
