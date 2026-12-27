"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Clapperboard,
  Disc3,
  Film,
  Flame,
  HeartCrack,
  Laugh,
  Minus,
  Palette,
  Search,
  Skull,
  SlidersHorizontal,
  Sparkles,
  Star,
  Users,
  X,
} from "lucide-react";
import type {
  ColorGradingTag,
  CraftPreferences,
  GroupPreferences,
  MovieSearchResult,
  Pacing,
  RecommendationRequest,
  SeedAspect,
  SoundtrackTag,
  StyleTag,
} from "@/types/movie";
import { COLOR_GRADING_META } from "@/lib/color";
import { BlockbusterGondola, VhsShelfRow, VhsSpine, type HoverTapeReadout } from "./VhsSpine";

interface GuidedPromptFlowProps {
  onSubmit: (req: RecommendationRequest) => void;
  onSwitchToFull: () => void;
}

type IntentId = "laugh" | "cry" | "scared" | "like-movie" | "vibe" | "thrill";
type AisleId = "top-rated" | "romance" | "thrillers" | "comedy" | "scifi" | "horror";

interface IntentOption {
  id: IntentId;
  label: string;
  desc: string;
  icon: typeof Laugh;
  feelings: string[];
  band: string;
  tag: string;
}

interface FlavorOption {
  id: string;
  label: string;
  desc: string;
  feelings: string[];
  soundtrack?: SoundtrackTag[];
  colorGrading?: ColorGradingTag[];
  style?: StyleTag[];
  pacing?: Pacing[];
  groupPrefs?: Partial<GroupPreferences>;
  band: string;
}

const AISLE_TABS: Array<{ id: AisleId; label: string }> = [
  { id: "top-rated", label: "Letterboxd Top Rated" },
  { id: "romance", label: "Romance" },
  { id: "thrillers", label: "Thrillers" },
  { id: "comedy", label: "Comedy & Cozy" },
  { id: "scifi", label: "Sci-Fi" },
  { id: "horror", label: "Horror" },
];

const QUICK_SEED_ANCHORS: Array<{ title: string; band: string; tag: string }> = [
  { title: "Parasite", band: "bg-[#1B5E3F] text-[#FFFDF5]", tag: "★ 4.6" },
  { title: "In the Mood for Love", band: "bg-[#8F1D21] text-[#FFFDF5]", tag: "★ 4.4" },
  { title: "Spirited Away", band: "bg-[#2A6B82] text-[#FFFDF5]", tag: "★ 4.5" },
  { title: "Whiplash", band: "bg-[#09173D] text-[#FFD000]", tag: "★ 4.4" },
  { title: "The Godfather", band: "bg-[#4A2E18] text-[#FFD000]", tag: "★ 4.5" },
  { title: "Eternal Sunshine of the Spotless Mind", band: "bg-[#2E5470] text-[#FFFDF5]", tag: "★ 4.3" },
  { title: "The Grand Budapest Hotel", band: "bg-[#9E3654] text-[#FFFDF5]", tag: "★ 4.2" },
  { title: "Aftersun", band: "bg-[#2B7A8B] text-[#FFFDF5]", tag: "★ 4.3" },
  { title: "Interstellar", band: "bg-[#1F364D] text-[#FFD000]", tag: "★ 4.4" },
  { title: "Drive", band: "bg-[#C22B5B] text-[#FFFDF5]", tag: "★ 4.0" },
  { title: "Goodfellas", band: "bg-[#591A1A] text-[#FFFDF5]", tag: "★ 4.4" },
  { title: "Hereditary", band: "bg-[#29221C] text-[#FFE899]", tag: "★ 4.0" },
];

const INTENT_OPTIONS: IntentOption[] = [
  {
    id: "laugh",
    label: "Laugh a little",
    desc: "Sharp wit & effortless charm",
    icon: Laugh,
    feelings: ["hilarious", "witty", "playful", "fun"],
    band: "bg-[#FFD000] text-[#09173D]",
    tag: "COMEDY",
  },
  {
    id: "cry",
    label: "Have a good cry",
    desc: "Tender & achingly human",
    icon: HeartCrack,
    feelings: ["cathartic", "tender", "bittersweet", "emotional", "aching"],
    band: "bg-[#E84227] text-[#FFFDF5]",
    tag: "DRAMA",
  },
  {
    id: "scared",
    label: "Be scared",
    desc: "Creeping dread & unease",
    icon: Skull,
    feelings: ["unsettling", "eerie", "tense", "chilling", "dread"],
    band: "bg-[#1B5E3F] text-[#FFFDF5]",
    tag: "HORROR",
  },
  {
    id: "like-movie",
    label: "Like another movie",
    desc: "Match a tape you loved",
    icon: Film,
    feelings: [],
    band: "bg-[#0E2E85] text-[#FFD000]",
    tag: "STAFF PICK",
  },
  {
    id: "vibe",
    label: "Chase a vibe",
    desc: "Cozy, rainy 2am, dreamy",
    icon: Sparkles,
    feelings: [],
    band: "bg-[#36347A] text-[#FFFDF5]",
    tag: "VIBES",
  },
  {
    id: "thrill",
    label: "Heart racing",
    desc: "Electric pace & clever twists",
    icon: Flame,
    feelings: ["electric", "thrilling", "kinetic", "gripping", "adrenaline"],
    band: "bg-[#D95D1E] text-[#FFFDF5]",
    tag: "THRILLER",
  },
];

const FLAVOR_CONFIG: Record<
  Exclude<IntentId, "like-movie">,
  { question: string; subtitle: string; options: FlavorOption[] }
> = {
  laugh: {
    question: "What kind of laugh are we after?",
    subtitle: "Pull a tape off the comedy shelf.",
    options: [
      {
        id: "cozy-whimsical",
        label: "Cozy & whimsical",
        desc: "Storybook charm, warm hearts",
        feelings: ["cozy", "whimsical", "charming", "warm"],
        soundtrack: ["playful-whimsical"],
        band: "bg-[#D97724] text-[#FFFDF5]",
      },
      {
        id: "chaotic-party",
        label: "Chaotic party",
        desc: "Loud laughs, pure crowd fun",
        feelings: ["chaotic", "hilarious", "rowdy", "crowd-pleaser"],
        groupPrefs: { crowdPleaser: true },
        band: "bg-[#E84227] text-[#FFFDF5]",
      },
      {
        id: "dry-deadpan",
        label: "Dry & deadpan",
        desc: "Razor wit & straight-faced irony",
        feelings: ["witty", "deadpan", "satirical", "clever"],
        style: ["deadpan"],
        band: "bg-[#0E2E85] text-[#FFD000]",
      },
      {
        id: "warm-hangout",
        label: "Warm hangout",
        desc: "Easygoing nostalgic comedy",
        feelings: ["nostalgic", "warm", "breezy", "comforting"],
        band: "bg-[#1B5E3F] text-[#FFFDF5]",
      },
    ],
  },
  cry: {
    question: "What kind of cry?",
    subtitle: "Pick the emotional release you want tonight.",
    options: [
      {
        id: "bittersweet-longing",
        label: "Romantic longing",
        desc: "Missed timing & aching memory",
        feelings: ["aching", "longing", "romantic", "bittersweet", "melancholic"],
        band: "bg-[#8F1D21] text-[#FFFDF5]",
      },
      {
        id: "warm-cathartic",
        label: "Warm & healing",
        desc: "Happy tears, lighter afterwards",
        feelings: ["cathartic", "tender", "warm", "hopeful", "uplifting"],
        groupPrefs: { comfortingEnding: true },
        band: "bg-[#D97724] text-[#FFFDF5]",
      },
      {
        id: "quietly-devastating",
        label: "Quietly devastating",
        desc: "Raw honesty that lingers",
        feelings: ["devastating", "raw", "melancholic", "quiet", "haunting"],
        band: "bg-[#2C3E50] text-[#FFFDF5]",
      },
      {
        id: "coming-of-age",
        label: "Growing up nostalgia",
        desc: "Summers you can’t replay",
        feelings: ["nostalgic", "tender", "coming-of-age", "bittersweet", "warm"],
        band: "bg-[#2B7A8B] text-[#FFFDF5]",
      },
    ],
  },
  scared: {
    question: "How dark do you want to go?",
    subtitle: "Pull a tape from the horror/suspense shelf.",
    options: [
      {
        id: "full-nightmare",
        label: "Nightmare horror",
        desc: "Unflinching lights-on terror",
        feelings: ["terrifying", "nightmarish", "dread", "chilling", "unsettling"],
        soundtrack: ["minimalist-tension"],
        band: "bg-[#7F1D1D] text-[#FFFDF5]",
      },
      {
        id: "eerie-folk",
        label: "Eerie folk dread",
        desc: "Surreal ritual & hypnotic unease",
        feelings: ["eerie", "surreal", "unsettling", "folk", "hypnotic"],
        style: ["slow-burn", "dreamlike"],
        band: "bg-[#1B5E3F] text-[#FFFDF5]",
      },
      {
        id: "rainy-noir",
        label: "Rain-soaked noir",
        desc: "Bleak alleys & obsession",
        feelings: ["rainy-night", "tense", "noir", "bleak", "gripping"],
        style: ["puzzle-box"],
        band: "bg-[#1E293B] text-[#FFD000]",
      },
      {
        id: "clever-no-gore",
        label: "Tense, no gore",
        desc: "Sharp paranoia minus gore",
        feelings: ["tense", "clever", "satirical", "gripping", "sharp"],
        groupPrefs: { noHeavyHorror: true },
        band: "bg-[#0E2E85] text-[#FFFDF5]",
      },
    ],
  },
  thrill: {
    question: "What kind of rush?",
    subtitle: "Choose the engine driving tonight's tape.",
    options: [
      {
        id: "neon-heist",
        label: "Neon & sleek heist",
        desc: "Midnight asphalt & pulsing synth",
        feelings: ["neon", "cool", "stylish", "electric", "sleek"],
        colorGrading: ["neon-nocturne"],
        band: "bg-[#C22B5B] text-[#FFFDF5]",
      },
      {
        id: "mind-bending",
        label: "Twist puzzle",
        desc: "Clues & jaw-dropping reveals",
        feelings: ["twist", "mind-bending", "clever", "gripping"],
        style: ["puzzle-box"],
        band: "bg-[#36347A] text-[#FFD000]",
      },
      {
        id: "relentless-adrenaline",
        label: "Pure adrenaline",
        desc: "Nonstop velocity to credits",
        feelings: ["adrenaline", "relentless", "kinetic", "intense", "wild"],
        pacing: ["relentless"],
        band: "bg-[#E84227] text-[#FFFDF5]",
      },
      {
        id: "high-stakes-obsession",
        label: "High-stakes sweat",
        desc: "Ambition & razor pressure",
        feelings: ["obsessive", "intense", "sharp", "electric", "tense"],
        band: "bg-[#09173D] text-[#FFD000]",
      },
    ],
  },
  vibe: {
    question: "Paint the vibe tonight",
    subtitle: "Pull a mood tape or pick adjectives below.",
    options: [
      {
        id: "rainy-2am",
        label: "Rainy 2am neon",
        desc: "Wet glass & city solitude",
        feelings: ["rainy-night", "neon", "nocturnal", "lonely", "melancholic"],
        colorGrading: ["neon-nocturne"],
        band: "bg-[#1E3A5C] text-[#5CE1FF]",
      },
      {
        id: "sun-drenched-nostalgia",
        label: "Golden nostalgia",
        desc: "Warm 35mm summer glow",
        feelings: ["sun-drenched", "nostalgic", "warm", "bittersweet", "summer"],
        colorGrading: ["golden-warmth", "sun-bleached"],
        band: "bg-[#C47D2C] text-[#FFFDF5]",
      },
      {
        id: "cozy-autumn",
        label: "Cozy autumn",
        desc: "Crisp leaves & warm hearths",
        feelings: ["cozy", "autumnal", "warm", "comforting", "gentle"],
        colorGrading: ["golden-warmth"],
        band: "bg-[#8A331C] text-[#FFD000]",
      },
      {
        id: "dreamlike-awe",
        label: "Dreamlike awe",
        desc: "Poetic wonder & big questions",
        feelings: ["dreamlike", "existential", "awe", "transcendent", "lyrical"],
        style: ["dreamlike", "lyrical"],
        band: "bg-[#36347A] text-[#FFFDF5]",
      },
    ],
  },
};

const FEELING_CHIPS: Array<{ label: string; band: string }> = [
  { label: "Melancholic", band: "bg-[#2B4366] text-[#FFFDF5]" },
  { label: "Cozy", band: "bg-[#A85C24] text-[#FFFDF5]" },
  { label: "Electric", band: "bg-[#C22B5B] text-[#FFFDF5]" },
  { label: "Unsettling", band: "bg-[#1B5E3F] text-[#FFFDF5]" },
  { label: "Dreamlike", band: "bg-[#36347A] text-[#FFFDF5]" },
  { label: "Cathartic", band: "bg-[#8F1D21] text-[#FFFDF5]" },
  { label: "Chaotic", band: "bg-[#E84227] text-[#FFFDF5]" },
  { label: "Bittersweet", band: "bg-[#5E4A6E] text-[#FFFDF5]" },
  { label: "Sun-drenched", band: "bg-[#D99A26] text-[#09173D]" },
  { label: "Hypnotic", band: "bg-[#1E4D59] text-[#FFFDF5]" },
  { label: "Witty", band: "bg-[#0E2E85] text-[#FFD000]" },
  { label: "Existential", band: "bg-[#242429] text-[#FFFDF5]" },
  { label: "Romantic", band: "bg-[#9E3654] text-[#FFFDF5]" },
  { label: "Rainy-night", band: "bg-[#1C3848] text-[#9ED4E0]" },
  { label: "Nostalgic", band: "bg-[#7A5228] text-[#FFE899]" },
  { label: "Awe", band: "bg-[#1439A8] text-[#FFFDF5]" },
];

const SOUNDTRACK_OPTIONS: Array<{ id: SoundtrackTag; label: string; desc: string; band: string }> = [
  { id: "lush-orchestral", label: "Lush Orchestral", desc: "Strings & choirs", band: "bg-[#8F1D21] text-[#FFFDF5]" },
  { id: "synth-ambient", label: "Synth Ambient", desc: "Analog waves", band: "bg-[#1E3A5C] text-[#5CE1FF]" },
  { id: "indie-needle-drop", label: "Indie Needle Drops", desc: "Iconic songs", band: "bg-[#A85C24] text-[#FFFDF5]" },
  { id: "jazz-noir", label: "Jazz Noir", desc: "Sax & late bars", band: "bg-[#1F2429] text-[#FFD000]" },
  { id: "minimalist-tension", label: "Min. Tension", desc: "Sub-bass dread", band: "bg-[#3B1D1D] text-[#FFFDF5]" },
  { id: "electronic-pulse", label: "Electronic Pulse", desc: "Driving beats", band: "bg-[#C22B5B] text-[#FFFDF5]" },
  { id: "folk-acoustic", label: "Folk Acoustic", desc: "Warm guitar", band: "bg-[#4F6B42] text-[#FFFDF5]" },
  { id: "playful-whimsical", label: "Whimsical", desc: "Accordion & charm", band: "bg-[#D99A26] text-[#09173D]" },
  { id: "diegetic-minimal", label: "Nearly Silent", desc: "Wind & real rooms", band: "bg-[#344654] text-[#FFFDF5]" },
];

const STYLE_OPTIONS: Array<{ id: StyleTag; label: string; band: string }> = [
  { id: "slow-burn", label: "Slow Burn", band: "bg-[#2C3E50] text-[#FFFDF5]" },
  { id: "kinetic", label: "Kinetic", band: "bg-[#E84227] text-[#FFFDF5]" },
  { id: "deadpan", label: "Deadpan", band: "bg-[#0E2E85] text-[#FFD000]" },
  { id: "dreamlike", label: "Dreamlike", band: "bg-[#36347A] text-[#FFFDF5]" },
  { id: "dialogue-driven", label: "Dialogue", band: "bg-[#8A331C] text-[#FFFDF5]" },
  { id: "intimate-handheld", label: "Handheld", band: "bg-[#4F6B42] text-[#FFFDF5]" },
  { id: "epic-sweeping", label: "Epic Scale", band: "bg-[#1F364D] text-[#FFD000]" },
  { id: "puzzle-box", label: "Puzzle-Box", band: "bg-[#5E4A6E] text-[#FFFDF5]" },
  { id: "lyrical", label: "Lyrical", band: "bg-[#2B7A8B] text-[#FFFDF5]" },
  { id: "satirical", label: "Satirical", band: "bg-[#D99A26] text-[#09173D]" },
];

const PACING_OPTIONS: Array<{ id: Pacing; label: string; band: string }> = [
  { id: "meditative", label: "Meditative", band: "bg-[#1E4D59] text-[#FFFDF5]" },
  { id: "measured", label: "Measured", band: "bg-[#3B4A59] text-[#FFFDF5]" },
  { id: "steady", label: "Steady", band: "bg-[#0E2E85] text-[#FFD000]" },
  { id: "brisk", label: "Brisk", band: "bg-[#D97724] text-[#FFFDF5]" },
  { id: "relentless", label: "Relentless", band: "bg-[#E84227] text-[#FFFDF5]" },
];

const SEED_ASPECT_OPTIONS: Array<{ id: SeedAspect; label: string }> = [
  { id: "vibe", label: "Overall Vibe" },
  { id: "soundtrack", label: "Score & Soundtrack" },
  { id: "colorGrading", label: "Color Grading" },
  { id: "style", label: "Directorial Style" },
  { id: "crowdReviews", label: "Crowd Reviews" },
  { id: "redditComps", label: "Reddit Comparisons" },
];

const GROUP_PREF_OPTIONS: Array<{
  key: keyof GroupPreferences;
  label: string;
  tag: string;
  band: string;
}> = [
  { key: "crowdPleaser", label: "Crowd-pleaser", tag: "HIT", band: "bg-[#FFD000] text-[#09173D]" },
  { key: "subtitlesOk", label: "Subtitles fine", tag: "INTL", band: "bg-[#0E2E85] text-[#FFFDF5]" },
  { key: "underTwoHours", label: "Under 2 hours", tag: "SHORT", band: "bg-[#1B5E3F] text-[#FFFDF5]" },
  { key: "noHeavyHorror", label: "No gore/horror", tag: "SAFE", band: "bg-[#2B7A8B] text-[#FFFDF5]" },
  { key: "sparkDiscussion", label: "Deep convo", tag: "TALK", band: "bg-[#36347A] text-[#FFFDF5]" },
  { key: "lowEffort", label: "Easygoing", tag: "CHILL", band: "bg-[#D97724] text-[#FFFDF5]" },
  { key: "hiddenGem", label: "Hidden gem", tag: "RARE", band: "bg-[#8F1D21] text-[#FFFDF5]" },
  { key: "comfortingEnding", label: "Cozy ending", tag: "WARM", band: "bg-[#7A5228] text-[#FFE899]" },
];

const GROUP_PRESETS = [
  { label: "Just me", size: 1, tag: "SOLO", desc: "1 viewer", band: "bg-[#36347A] text-[#FFFDF5]" },
  { label: "Two of us", size: 2, tag: "DUO", desc: "Date / friend", band: "bg-[#9E3654] text-[#FFFDF5]" },
  { label: "Small crew", size: 4, tag: "3–4 PPL", desc: "Living room", band: "bg-[#0E2E85] text-[#FFD000]" },
  { label: "Watch party", size: 6, tag: "5+ PPL", desc: "Full couch", band: "bg-[#E84227] text-[#FFFDF5]" },
];

function toggleItem<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

function dedupe<T>(list: T[]): T[] {
  return Array.from(new Set(list));
}

export default function GuidedPromptFlow({
  onSubmit,
  onSwitchToFull,
}: GuidedPromptFlowProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [selectedIntents, setSelectedIntents] = useState<IntentId[]>([]);
  const [selectedFlavor, setSelectedFlavor] = useState<FlavorOption | null>(null);
  const [feelingsText, setFeelingsText] = useState("");
  const [feelingTags, setFeelingTags] = useState<string[]>([]);

  const [seedQuery, setSeedQuery] = useState("");
  const [seedAisle, setSeedAisle] = useState<AisleId>("top-rated");
  const [seedResults, setSeedResults] = useState<MovieSearchResult[]>([]);
  const [seedOpen, setSeedOpen] = useState(false);
  const [selectedSeed, setSelectedSeed] = useState<MovieSearchResult | null>(null);
  const [seedAspects, setSeedAspects] = useState<SeedAspect[]>([
    "vibe",
    "soundtrack",
    "colorGrading",
    "style",
    "crowdReviews",
    "redditComps",
  ]);
  const seedBoxRef = useRef<HTMLDivElement>(null);

  const [groupSize, setGroupSize] = useState(2);
  const [groupPreferences, setGroupPreferences] = useState<GroupPreferences>({
    subtitlesOk: true,
  });

  const [craftTab, setCraftTab] = useState<"color" | "sound" | "style">("color");
  const [soundtrack, setSoundtrack] = useState<SoundtrackTag[]>([]);
  const [colorGrading, setColorGrading] = useState<ColorGradingTag[]>([]);
  const [style, setStyle] = useState<StyleTag[]>([]);
  const [pacing, setPacing] = useState<Pacing[]>([]);
  const [hoveredTape, setHoveredTape] = useState<HoverTapeReadout | null>(null);

  const isMoviePath = selectedIntents.includes("like-movie");
  const primaryNonMovieIntent = (selectedIntents.find((id) => id !== "like-movie") ??
    "vibe") as Exclude<IntentId, "like-movie">;
  const flavorConfig = FLAVOR_CONFIG[primaryNonMovieIntent];

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      const limit = seedQuery.trim() ? 16 : 24;
      fetch(
        `/api/movies/search?q=${encodeURIComponent(seedQuery)}&aisle=${encodeURIComponent(seedAisle)}&limit=${limit}`,
        { signal: controller.signal }
      )
        .then((r) => r.json())
        .then((data: { results: MovieSearchResult[] }) => {
          setSeedResults(data.results ?? []);
        })
        .catch(() => {});
    }, 120);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [seedQuery, seedAisle]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (seedBoxRef.current && !seedBoxRef.current.contains(e.target as Node)) {
        setSeedOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  function toggleIntent(id: IntentId) {
    setSelectedIntents((prev) => {
      let next: IntentId[];
      if (prev.includes(id)) {
        next = prev.filter((x) => x !== id);
      } else if (prev.length >= 2) {
        next = [prev[1], id];
      } else {
        next = [...prev, id];
      }
      setSelectedFlavor(null);
      const hasScared = next.includes("scared");
      const hasLaugh = next.includes("laugh");
      setGroupPreferences((gp) => ({
        ...gp,
        noHeavyHorror: hasScared ? false : hasLaugh ? true : gp.noHeavyHorror,
      }));
      return next;
    });
  }

  function handleSelectFlavor(flavor: FlavorOption) {
    const next = selectedFlavor?.id === flavor.id ? null : flavor;
    setSelectedFlavor(next);
    if (next?.groupPrefs) {
      setGroupPreferences((gp) => ({
        ...gp,
        ...next.groupPrefs,
      }));
    }
  }

  async function pickQuickSeedAnchor(title: string) {
    try {
      const res = await fetch(
        `/api/movies/search?q=${encodeURIComponent(title)}&limit=8`
      );
      const data = (await res.json()) as { results: MovieSearchResult[] };
      const exact =
        data.results?.find((m) => m.title.toLowerCase() === title.toLowerCase()) ??
        data.results?.[0];
      if (exact) {
        setSelectedSeed(exact);
        setSeedOpen(false);
        setSeedQuery("");
      }
    } catch {
      // Ignore network hiccup
    }
  }

  function buildRequest(): RecommendationRequest {
    const intentFeelings = selectedIntents.flatMap((id) => {
      const opt = INTENT_OPTIONS.find((o) => o.id === id);
      return opt ? opt.feelings : [];
    });
    const mergedFeelings = dedupe([
      ...intentFeelings,
      ...(selectedFlavor?.feelings ?? []),
      ...feelingTags,
    ]);

    const mergedSoundtrack = dedupe([
      ...(selectedFlavor?.soundtrack ?? []),
      ...soundtrack,
    ]);
    const mergedColor = dedupe([
      ...(selectedFlavor?.colorGrading ?? []),
      ...colorGrading,
    ]);
    const mergedStyle = dedupe([...(selectedFlavor?.style ?? []), ...style]);
    const mergedPacing = dedupe([...(selectedFlavor?.pacing ?? []), ...pacing]);

    const craftPreferences: CraftPreferences = {
      soundtrack: mergedSoundtrack.length ? mergedSoundtrack : undefined,
      colorGrading: mergedColor.length ? mergedColor : undefined,
      style: mergedStyle.length ? mergedStyle : undefined,
      pacing: mergedPacing.length ? mergedPacing : undefined,
    };

    return {
      feelingsText: feelingsText.trim(),
      feelingTags: mergedFeelings,
      groupSize,
      groupPreferences,
      craftPreferences,
      seedMovieId: selectedSeed?.id,
      seedMovieTitle: selectedSeed?.title,
      seedAspects: selectedSeed ? seedAspects : undefined,
    };
  }

  function goNext() {
    if (step === 1 && selectedIntents.length === 0) return;
    if (step === 2 && isMoviePath && !selectedSeed && !seedQuery.trim()) return;
    if (step < 5) {
      setHoveredTape(null);
      setStep((s) => (s + 1) as 1 | 2 | 3 | 4 | 5);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function goBack() {
    if (step > 1) {
      setHoveredTape(null);
      setStep((s) => (s - 1) as 1 | 2 | 3 | 4 | 5);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  const intentLabels = selectedIntents
    .map((id) => INTENT_OPTIONS.find((o) => o.id === id)?.label)
    .filter((x): x is string => Boolean(x));

  const aisleSignTitle: Record<1 | 2 | 3 | 4 | 5, string> = {
    1: "AISLE 1 • MOOD SELECTION",
    2: isMoviePath ? "AISLE 2 • STAFF PICK LOOKALIKE" : "AISLE 2 • FLAVOR CHECK",
    3: isMoviePath ? "AISLE 3 • STEER THE MOOD" : "AISLE 3 • REFERENCE SHELF",
    4: "AISLE 4 • WHO'S WATCHING?",
    5: "CHECKOUT • CRAFT & SLIP",
  };

  const summaryPills: string[] = [
    ...intentLabels,
    ...(selectedFlavor ? [selectedFlavor.label] : []),
    ...(selectedSeed ? [`Like ${selectedSeed.title}`] : []),
    ...(step >= 4 ? [`${groupSize} ${groupSize === 1 ? "person" : "people"}`] : []),
    ...(colorGrading.length
      ? [`${colorGrading.length} palette${colorGrading.length > 1 ? "s" : ""}`]
      : []),
    ...(soundtrack.length
      ? [`${soundtrack.length} score${soundtrack.length > 1 ? "s" : ""}`]
      : []),
    ...(style.length + pacing.length > 0
      ? [`${style.length + pacing.length} style cue${style.length + pacing.length > 1 ? "s" : ""}`]
      : []),
  ];

  const renderFeelingShelf = () => (
    <div className="space-y-0">
      <VhsShelfRow
        label="ADJECTIVE SHELF • ROW 1 OF 2"
        rightLabel={`${feelingTags.length} PULLED`}
        hoverReadout={hoveredTape}
        shelfSize="compact"
        fillerCount={2}
      >
        {FEELING_CHIPS.slice(0, 8).map((chip) => {
          const lower = chip.label.toLowerCase();
          const active = feelingTags.includes(lower);
          return (
            <VhsSpine
              key={chip.label}
              title={chip.label}
              topLabel="VIBE"
              bottomLabel={active ? "ON" : "VHS"}
              bandClassName={chip.band}
              active={active}
              onClick={() => setFeelingTags((prev) => toggleItem(prev, lower))}
              onHoverChange={(h) => setHoveredTape(h ? { title: chip.label } : null)}
              size="compact"
            />
          );
        })}
      </VhsShelfRow>
      <VhsShelfRow
        label="ADJECTIVE SHELF • ROW 2 OF 2"
        rightLabel="CLICK TO PULL"
        hoverReadout={hoveredTape}
        shelfSize="compact"
        fillerCount={2}
      >
        {FEELING_CHIPS.slice(8, 16).map((chip) => {
          const lower = chip.label.toLowerCase();
          const active = feelingTags.includes(lower);
          return (
            <VhsSpine
              key={chip.label}
              title={chip.label}
              topLabel="VIBE"
              bottomLabel={active ? "ON" : "VHS"}
              bandClassName={chip.band}
              active={active}
              onClick={() => setFeelingTags((prev) => toggleItem(prev, lower))}
              onHoverChange={(h) => setHoveredTape(h ? { title: chip.label } : null)}
              size="compact"
            />
          );
        })}
      </VhsShelfRow>
    </div>
  );

  const renderSeedPicker = () => (
    <div className="space-y-4">
      {!selectedSeed ? (
        <>
          <div ref={seedBoxRef} className="relative">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0E2E85]" />
              <input
                type="text"
                value={seedQuery}
                onFocus={() => setSeedOpen(true)}
                onChange={(e) => {
                  setSeedQuery(e.target.value);
                  setSeedOpen(true);
                }}
                placeholder="Click to browse 24 Letterboxd top-rated picks by aisle, or type a title…"
                className="w-full rounded-[4px] border-2 border-[#09173D] bg-[#FFFDF5] py-3 pl-10 pr-4 text-sm font-medium text-[#09173D] placeholder:text-[#5B6E9A] shadow-[inset_0_2px_0_rgba(9,23,61,0.12)] focus:border-[#FFD000] focus:outline-none"
              />
            </div>

            {seedOpen && (
              <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 overflow-hidden rounded-[5px] border-[3px] border-[#09173D] bg-[#131C35] shadow-[6px_6px_0_#071333]">
                <div className="flex items-center gap-1.5 overflow-x-auto border-b-[3px] border-[#09173D] bg-[#F5F0E1] px-2.5 py-2">
                  {AISLE_TABS.map((tab) => {
                    const active = seedAisle === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setSeedAisle(tab.id)}
                        className={`shrink-0 rounded-[3px] border-2 border-[#09173D] px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider transition ${
                          active
                            ? "bg-[#FFD000] text-[#09173D] shadow-[2px_2px_0_#09173D]"
                            : "bg-[#FFFDF5] text-[#0E2E85] hover:bg-[#E8E2CE]"
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <div className="max-h-96 overflow-y-auto p-1.5">
                  <div className="flex items-center justify-between px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#FFD000]">
                    <span>
                      {seedQuery.trim()
                        ? `Search matches (${seedResults.length})`
                        : `Shelf: ${AISLE_TABS.find((t) => t.id === seedAisle)?.label} (${seedResults.length})`}
                    </span>
                    <span className="text-[#F5F0E1]/80">Pick a tape</span>
                  </div>

                  {seedResults.length === 0 ? (
                    <p className="px-3 py-6 text-center text-xs text-[#F5F0E1]">
                      No tapes on this aisle — try switching to &ldquo;Letterboxd Top Rated&rdquo;.
                    </p>
                  ) : (
                    seedResults.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setSelectedSeed(m);
                          setSeedOpen(false);
                          setSeedQuery("");
                        }}
                        className="mb-1 flex w-full items-center justify-between gap-3 rounded-[4px] border border-white/10 bg-[#1B2848] px-3 py-2 text-left transition hover:border-[#FFD000] hover:bg-[#0E2E85]"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="truncate text-sm font-bold text-[#FFFDF5]">
                              {m.title}{" "}
                              <span className="font-mono text-xs font-normal text-[#FFE899]">
                                ({m.year})
                              </span>
                            </p>
                            <span className="inline-flex shrink-0 items-center gap-0.5 rounded-[2px] border border-[#09173D] bg-[#FFD000] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#09173D]">
                              <Star className="h-2.5 w-2.5 fill-[#09173D]" />
                              {m.crowdRating.toFixed(1)}
                            </span>
                          </div>
                          <p className="truncate text-xs text-[#DCE7FF]">
                            {m.director} · {m.genres.join(" / ")} · {m.runtimeMinutes}m
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-0.5 rounded-[3px] border border-[#09173D] bg-[#F5F0E1] p-0.5">
                          {m.colorPalette.map((hex, i) => (
                            <span
                              key={`${m.id}-${i}`}
                              className="h-3 w-3 rounded-[2px]"
                              style={{ backgroundColor: hex }}
                              title={hex}
                            />
                          ))}
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* 2-Tier Physical Staff-Pick VHS Movie Wall */}
          <div className="space-y-0">
            <VhsShelfRow
              label="STAFF-PICK SHELF • TOP ROW (LETTERBOXD TOP RATED)"
              rightLabel="6 OF 12"
              hoverReadout={hoveredTape}
              shelfSize="compact"
              fillerCount={3}
            >
              {QUICK_SEED_ANCHORS.slice(0, 6).map((item) => (
                <VhsSpine
                  key={item.title}
                  title={item.title}
                  topLabel={item.tag}
                  bottomLabel="PICK"
                  bandClassName={item.band}
                  active={false}
                  onClick={() => pickQuickSeedAnchor(item.title)}
                  onHoverChange={(h) =>
                    setHoveredTape(h ? { title: item.title, subtitle: `Letterboxd ${item.tag}` } : null)
                  }
                  size="compact"
                />
              ))}
            </VhsShelfRow>
            <VhsShelfRow
              label="STAFF-PICK SHELF • BOTTOM ROW"
              rightLabel="12 INSTANT PICKS"
              hoverReadout={hoveredTape}
              shelfSize="compact"
              fillerCount={3}
            >
              {QUICK_SEED_ANCHORS.slice(6, 12).map((item) => (
                <VhsSpine
                  key={item.title}
                  title={item.title}
                  topLabel={item.tag}
                  bottomLabel="PICK"
                  bandClassName={item.band}
                  active={false}
                  onClick={() => pickQuickSeedAnchor(item.title)}
                  onHoverChange={(h) =>
                    setHoveredTape(h ? { title: item.title, subtitle: `Letterboxd ${item.tag}` } : null)
                  }
                  size="compact"
                />
              ))}
            </VhsShelfRow>
          </div>
        </>
      ) : (
        <div className="space-y-4">
          <div className="paper-card p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[4px] border-2 border-[#09173D] bg-[#0E2E85] text-[#FFD000]">
                  <Film className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-base font-bold text-[#0E2E85]">
                    {selectedSeed.title}{" "}
                    <span className="font-mono text-xs font-normal text-[#3B4C7A]">
                      ({selectedSeed.year})
                    </span>
                  </p>
                  <p className="text-xs font-medium text-[#2D3B61]">
                    {selectedSeed.director} · ★ {selectedSeed.crowdRating.toFixed(1)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="hidden items-center gap-0.5 rounded-[3px] border border-[#09173D] bg-[#FFFDF5] p-1 sm:flex">
                  {selectedSeed.colorPalette.map((hex, i) => (
                    <span
                      key={i}
                      className="h-3.5 w-3.5 rounded-[2px]"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedSeed(null)}
                  className="rounded-[4px] border-2 border-[#09173D] bg-[#FFFDF5] p-1.5 text-[#09173D] hover:bg-[#FFD000]"
                  aria-label="Remove seed movie"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          <VhsShelfRow
            label={`MATCH THESE FROM ${selectedSeed.title.toUpperCase()}`}
            rightLabel={`${seedAspects.length} ACTIVE`}
            hoverReadout={hoveredTape}
            shelfSize="compact"
            fillerCount={3}
          >
            {SEED_ASPECT_OPTIONS.map(({ id, label }) => (
              <VhsSpine
                key={id}
                title={label}
                topLabel="MATCH"
                bottomLabel={seedAspects.includes(id) ? "ON" : "OFF"}
                bandClassName="bg-[#0E2E85] text-[#FFD000]"
                active={seedAspects.includes(id)}
                onClick={() =>
                  setSeedAspects((prev) => {
                    const next = toggleItem(prev, id);
                    return next.length ? next : [id];
                  })
                }
                onHoverChange={(h) => setHoveredTape(h ? { title: label } : null)}
                size="compact"
              />
            ))}
          </VhsShelfRow>
        </div>
      )}
    </div>
  );

  const craftCount = soundtrack.length + colorGrading.length + style.length + pacing.length;

  return (
    <div
      className="mx-auto w-full max-w-5xl pb-24 pt-6 md:pt-8"
      onKeyDown={(e) => {
        if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
          if (step < 5) goNext();
          else onSubmit(buildRequest());
        }
      }}
    >
      {/* Top Aisle Controls */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          {step > 1 && (
            <button
              type="button"
              onClick={goBack}
              className="aisle-plaque inline-flex items-center gap-1 px-3 py-1.5 font-mono text-[11px] font-bold uppercase hover:bg-[#FFD000]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </button>
          )}
          <span className="aisle-plaque px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.18em]">
            Aisle {step} of 5
          </span>
        </div>

        <button
          type="button"
          onClick={onSwitchToFull}
          className="kiosk-btn-blue inline-flex items-center gap-1.5 px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-[#FFD000]" />
          <span>Full Counter Tuner</span>
        </button>
      </div>

      {/* Collected Answer Breadcrumbs */}
      {step > 1 && summaryPills.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-1.5">
          {summaryPills.map((pill, i) => (
            <span
              key={`${pill}-${i}`}
              className="rounded-[3px] border border-[#09173D] bg-[#FFD000] px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#09173D] shadow-[2px_2px_0_#071333]"
            >
              {pill}
            </span>
          ))}
        </div>
      )}

      {/* Authentic Matte-Black Blockbuster Video Gondola with White Topper Signs & Slatwall Endcap */}
      <BlockbusterGondola
        key={step}
        className="animate-curtain"
        aisleTitle={aisleSignTitle[step]}
        secondarySign={step === 1 ? "VHS RENTALS" : "MOODVIE VIDEO"}
        stickerText={step === 1 ? "PULL 1 OR 2!" : undefined}
        progressStep={step > 1 ? step : undefined}
      >
        <div className="p-4 sm:p-5">
            {/* Q1: 6 Tall VHS Tape Spines on a Physical Shelf */}
            {step === 1 && (
              <div>
                <h1 className="store-sign-text text-4xl leading-[1.0] text-[#FFFDF5] sm:text-5xl">
                  How do you want to <span className="text-[#FFD000]">feel</span> tonight?
                </h1>
                <p className="mt-2 mb-5 text-sm text-[#E5E0D5]">
                  Pull one or two VHS tapes off the shelf — we&apos;ll check out strictly one
                  movie at the end.
                </p>

                <VhsShelfRow
                  label="AISLE 1 • PULL 1 OR 2 TAPES OFF THE SHELF"
                  rightLabel={`${selectedIntents.length}/2 PULLED`}
                  hoverReadout={hoveredTape}
                  shelfSize="tall"
                  fillerCount={4}
                >
                  {INTENT_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const active = selectedIntents.includes(opt.id);
                    return (
                      <VhsSpine
                        key={opt.id}
                        title={opt.label}
                        subtitle={opt.desc}
                        topLabel={opt.tag}
                        bottomLabel="VHS"
                        bandClassName={opt.band}
                        icon={<Icon className="h-3.5 w-3.5" />}
                        active={active}
                        onClick={() => toggleIntent(opt.id)}
                        onHoverChange={(h) =>
                          setHoveredTape(h ? { title: opt.label, subtitle: opt.desc } : null)
                        }
                        size="tall"
                      />
                    );
                  })}
                </VhsShelfRow>

                <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="font-mono text-[11px] font-semibold text-[#FFE899]">
                    {selectedIntents.length === 0
                      ? "Click a tape spine above to pull it off the shelf"
                      : `${selectedIntents.length} of 2 tapes pulled — ready for Aisle 2`}
                  </p>
                  <button
                    type="button"
                    disabled={selectedIntents.length === 0}
                    onClick={goNext}
                    className="kiosk-btn-yellow group inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-extrabold uppercase tracking-wide disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next Aisle
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </button>
                </div>
              </div>
            )}

            {/* Q2 Path A: Seed Movie */}
            {step === 2 && isMoviePath && (
              <div>
                <h2 className="store-sign-text text-4xl leading-tight text-[#FFFDF5] sm:text-5xl">
                  Which movie gave you that <span className="text-[#FFD000]">feeling</span>?
                </h2>
                <p className="mt-2 mb-5 text-sm text-[#DCE7FF]">
                  Pull a Letterboxd top-rated tape right off the staff-pick shelf, or search all
                  145 titles above.
                </p>

                {renderSeedPicker()}

                <div className="mt-6 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setStep(3);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="px-3 py-2 font-mono text-xs font-bold uppercase text-[#F5F0E1] underline-offset-4 hover:underline"
                  >
                    Skip for now
                  </button>
                  <button
                    type="button"
                    disabled={!selectedSeed}
                    onClick={goNext}
                    className="kiosk-btn-yellow group inline-flex items-center gap-2 px-6 py-3 text-sm font-extrabold uppercase tracking-wide disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next Aisle
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </button>
                </div>
              </div>
            )}

            {/* Q2 Path B: Dynamic Flavor VHS Shelf */}
            {step === 2 && !isMoviePath && (
              <div className="space-y-5">
                <div>
                  <h2 className="store-sign-text text-4xl leading-tight text-[#FFFDF5] sm:text-5xl">
                    {flavorConfig.question}
                  </h2>
                  <p className="mt-2 text-sm text-[#DCE7FF]">{flavorConfig.subtitle}</p>
                </div>

                <VhsShelfRow
                  label="AISLE 2 • FLAVOR TAPES"
                  rightLabel={selectedFlavor ? "1 PULLED" : "OPTIONAL"}
                  hoverReadout={hoveredTape}
                  shelfSize="tall"
                  fillerCount={4}
                >
                  {flavorConfig.options.map((flavor) => (
                    <VhsSpine
                      key={flavor.id}
                      title={flavor.label}
                      subtitle={flavor.desc}
                      topLabel="FLAVOR"
                      bottomLabel="HI-FI"
                      bandClassName={flavor.band}
                      active={selectedFlavor?.id === flavor.id}
                      onClick={() => handleSelectFlavor(flavor)}
                      onHoverChange={(h) =>
                        setHoveredTape(h ? { title: flavor.label, subtitle: flavor.desc } : null)
                      }
                      size="tall"
                    />
                  ))}
                </VhsShelfRow>

                {primaryNonMovieIntent === "vibe" && renderFeelingShelf()}

                <div>
                  <label
                    htmlFor="guided-feeling-words"
                    className="mb-1.5 block font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#FFD000]"
                  >
                    Add any feeling words of your own (optional)
                  </label>
                  <input
                    id="guided-feeling-words"
                    type="text"
                    value={feelingsText}
                    onChange={(e) => setFeelingsText(e.target.value)}
                    placeholder="e.g., rainy 2am longing, slightly hopeful, cozy autumn..."
                    className="w-full rounded-[4px] border-2 border-[#09173D] bg-[#FFFDF5] px-4 py-3 text-sm font-medium text-[#09173D] placeholder:text-[#5B6E9A] focus:border-[#FFD000] focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={goNext}
                    className="kiosk-btn-yellow group inline-flex items-center gap-2 px-6 py-3 text-sm font-extrabold uppercase tracking-wide"
                  >
                    Next Aisle
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </button>
                </div>
              </div>
            )}

            {/* Q3 Path A: Steer mood with VHS Adjective Shelf */}
            {step === 3 && isMoviePath && (
              <div className="space-y-5">
                <div>
                  <h2 className="store-sign-text text-4xl leading-tight text-[#FFFDF5] sm:text-5xl">
                    Steer the <span className="text-[#FFD000]">feeling</span> with your own words
                  </h2>
                  <p className="mt-2 text-sm text-[#DCE7FF]">
                    Optional — pull extra mood tapes or type a nudge below.
                  </p>
                </div>

                <textarea
                  rows={2}
                  value={feelingsText}
                  onChange={(e) => setFeelingsText(e.target.value)}
                  placeholder="e.g., a little warmer and more comforting, or even dreamier..."
                  className="w-full resize-none rounded-[4px] border-2 border-[#09173D] bg-[#FFFDF5] px-4 py-3 text-sm font-medium text-[#09173D] placeholder:text-[#5B6E9A] focus:border-[#FFD000] focus:outline-none"
                />

                {renderFeelingShelf()}

                <div className="flex flex-wrap items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={goNext}
                    className="px-3 py-2 font-mono text-xs font-bold uppercase text-[#F5F0E1] underline-offset-4 hover:underline"
                  >
                    {selectedSeed ? `Skip — just match ${selectedSeed.title} →` : "Skip →"}
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    className="kiosk-btn-yellow group inline-flex items-center gap-2 px-6 py-3 text-sm font-extrabold uppercase tracking-wide"
                  >
                    Next Aisle
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </button>
                </div>
              </div>
            )}

            {/* Q3 Path B: Optional Reference Tape Shelf */}
            {step === 3 && !isMoviePath && (
              <div className="space-y-5">
                <div>
                  <h2 className="store-sign-text text-4xl leading-tight text-[#FFFDF5] sm:text-5xl">
                    Ever seen a tape that hit this <span className="text-[#FFD000]">exact</span> way?
                  </h2>
                  <p className="mt-2 text-sm text-[#DCE7FF]">
                    Optional — pull a reference tape to blend its vibe, score, color grade, and
                    Reddit comparisons.
                  </p>
                </div>

                {renderSeedPicker()}

                <div className="flex flex-wrap items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSeed(null);
                      goNext();
                    }}
                    className="px-3 py-2 font-mono text-xs font-bold uppercase text-[#F5F0E1] underline-offset-4 hover:underline"
                  >
                    Skip — stick to my vibe →
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    className="kiosk-btn-yellow group inline-flex items-center gap-2 px-6 py-3 text-sm font-extrabold uppercase tracking-wide"
                  >
                    Next Aisle
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </button>
                </div>
              </div>
            )}

            {/* Q4: Group Size & Rules on 2 VHS Shelves */}
            {step === 4 && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h2 className="store-sign-text text-4xl leading-tight text-[#FFFDF5] sm:text-5xl">
                      Who&apos;s on the <span className="text-[#FFD000]">couch</span> tonight?
                    </h2>
                    <p className="mt-2 text-sm text-[#DCE7FF]">
                      Pull a crowd-size tape and any ground rules for tonight&apos;s rental.
                    </p>
                  </div>

                  <div className="inline-flex items-center gap-2.5 rounded-[4px] border-2 border-[#09173D] bg-[#F5F0E1] p-1 text-[#09173D] shadow-[3px_3px_0_#071333]">
                    <button
                      type="button"
                      onClick={() => setGroupSize((s) => Math.max(1, s - 1))}
                      className="flex h-7 w-7 items-center justify-center rounded-[3px] border border-[#09173D] bg-[#FFFDF5] hover:bg-[#FFD000]"
                      aria-label="Decrease viewers"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="inline-flex min-w-[84px] items-center justify-center gap-1.5 font-mono text-xs font-bold">
                      <Users className="h-3.5 w-3.5 text-[#E84227]" />
                      {groupSize} {groupSize === 1 ? "person" : "people"}
                    </span>
                    <button
                      type="button"
                      onClick={() => setGroupSize((s) => Math.min(12, s + 1))}
                      className="flex h-7 w-7 items-center justify-center rounded-[3px] border border-[#09173D] bg-[#FFFDF5] hover:bg-[#FFD000]"
                      aria-label="Increase viewers"
                    >
                      <PlusIcon />
                    </button>
                  </div>
                </div>

                <div className="space-y-0">
                  <VhsShelfRow
                    label="COUCH SIZE SHELF"
                    rightLabel={`${groupSize} VIEWER${groupSize > 1 ? "S" : ""}`}
                    hoverReadout={hoveredTape}
                    shelfSize="tall"
                    fillerCount={4}
                  >
                    {GROUP_PRESETS.map((preset) => {
                      const active =
                        (preset.size === 1 && groupSize === 1) ||
                        (preset.size === 2 && groupSize === 2) ||
                        (preset.size === 4 && groupSize >= 3 && groupSize <= 4) ||
                        (preset.size === 6 && groupSize >= 5);
                      return (
                        <VhsSpine
                          key={preset.label}
                          title={preset.label}
                          subtitle={preset.desc}
                          topLabel={preset.tag}
                          bottomLabel="GROUP"
                          bandClassName={preset.band}
                          active={active}
                          onClick={() => setGroupSize(preset.size)}
                          onHoverChange={(h) =>
                            setHoveredTape(h ? { title: preset.label, subtitle: preset.desc } : null)
                          }
                          size="tall"
                        />
                      );
                    })}
                  </VhsShelfRow>

                  <VhsShelfRow
                    label="GROUND RULES SHELF • TOGGLE ANY TAPES"
                    rightLabel="OPTIONAL"
                    hoverReadout={hoveredTape}
                    shelfSize="compact"
                    fillerCount={2}
                  >
                    {GROUP_PREF_OPTIONS.map(({ key, label, tag, band }) => (
                      <VhsSpine
                        key={key}
                        title={label}
                        topLabel={tag}
                        bottomLabel={groupPreferences[key] ? "ON" : "OFF"}
                        bandClassName={band}
                        active={Boolean(groupPreferences[key])}
                        onClick={() =>
                          setGroupPreferences((prev) => ({
                            ...prev,
                            [key]: !prev[key],
                          }))
                        }
                        onHoverChange={(h) => setHoveredTape(h ? { title: label } : null)}
                        size="compact"
                      />
                    ))}
                  </VhsShelfRow>
                </div>

                <div className="flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={goNext}
                    className="kiosk-btn-yellow group inline-flex items-center gap-2 px-6 py-3 text-sm font-extrabold uppercase tracking-wide"
                  >
                    To Checkout
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </button>
                </div>
              </div>
            )}

            {/* Q5: Craft VHS Shelves + Rental Slip + Pull One Tape */}
            {step === 5 && (
              <div className="space-y-5">
                <div>
                  <h2 className="store-sign-text text-4xl leading-tight text-[#FFFDF5] sm:text-5xl">
                    Dial in the <span className="text-[#FFD000]">look, score &amp; pace</span>
                  </h2>
                  <p className="mt-2 text-sm text-[#DCE7FF]">
                    Completely optional — check out right now or pull specific craft tapes off the
                    shelf.
                  </p>
                </div>

                {/* Craft Tabs */}
                <div className="flex gap-1.5 rounded-[4px] border-2 border-[#09173D] bg-[#F5F0E1] p-1">
                  {[
                    { id: "color" as const, label: "Color Grading", icon: Palette, count: colorGrading.length },
                    { id: "sound" as const, label: "Score & Sound", icon: Disc3, count: soundtrack.length },
                    { id: "style" as const, label: "Style & Pacing", icon: Clapperboard, count: style.length + pacing.length },
                  ].map(({ id, label, icon: Icon, count }) => {
                    const active = craftTab === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setCraftTab(id)}
                        className={`flex flex-1 items-center justify-center gap-1.5 rounded-[3px] border-2 px-3 py-2 text-xs font-bold transition ${
                          active
                            ? "border-[#09173D] bg-[#FFD000] text-[#09173D]"
                            : "border-transparent text-[#0E2E85] hover:bg-[#E8E2CE]"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">{label}</span>
                        {count > 0 && (
                          <span className="rounded-[2px] bg-[#E84227] px-1.5 font-mono text-[9px] font-bold text-[#FFFDF5]">
                            {count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {craftTab === "color" && (
                  <VhsShelfRow
                    label="COLOR GRADING SHELF • 5-SWATCH FILM PALETTES"
                    rightLabel={`${colorGrading.length} PULLED`}
                    hoverReadout={hoveredTape}
                    shelfSize="compact"
                    fillerCount={2}
                  >
                    {(Object.keys(COLOR_GRADING_META) as ColorGradingTag[]).map((tag) => {
                      const meta = COLOR_GRADING_META[tag];
                      return (
                        <VhsSpine
                          key={tag}
                          title={meta.label}
                          subtitle={meta.description}
                          paletteSwatches={meta.swatch}
                          bottomLabel="COLOR"
                          active={colorGrading.includes(tag)}
                          onClick={() => setColorGrading((prev) => toggleItem(prev, tag))}
                          onHoverChange={(h) =>
                            setHoveredTape(h ? { title: meta.label, subtitle: meta.description } : null)
                          }
                          size="compact"
                        />
                      );
                    })}
                  </VhsShelfRow>
                )}

                {craftTab === "sound" && (
                  <VhsShelfRow
                    label="SCORE & SOUNDTRACK SHELF"
                    rightLabel={`${soundtrack.length} PULLED`}
                    hoverReadout={hoveredTape}
                    shelfSize="compact"
                    fillerCount={2}
                  >
                    {SOUNDTRACK_OPTIONS.map((opt) => (
                      <VhsSpine
                        key={opt.id}
                        title={opt.label}
                        subtitle={opt.desc}
                        topLabel="AUDIO"
                        bottomLabel="HI-FI"
                        bandClassName={opt.band}
                        active={soundtrack.includes(opt.id)}
                        onClick={() => setSoundtrack((prev) => toggleItem(prev, opt.id))}
                        onHoverChange={(h) =>
                          setHoveredTape(h ? { title: opt.label, subtitle: opt.desc } : null)
                        }
                        size="compact"
                      />
                    ))}
                  </VhsShelfRow>
                )}

                {craftTab === "style" && (
                  <div className="space-y-0">
                    <VhsShelfRow
                      label="DIRECTORIAL STYLE SHELF"
                      rightLabel={`${style.length} PULLED`}
                      hoverReadout={hoveredTape}
                      shelfSize="compact"
                      fillerCount={1}
                    >
                      {STYLE_OPTIONS.map((opt) => (
                        <VhsSpine
                          key={opt.id}
                          title={opt.label}
                          topLabel="STYLE"
                          bottomLabel="DIR."
                          bandClassName={opt.band}
                          active={style.includes(opt.id)}
                          onClick={() => setStyle((prev) => toggleItem(prev, opt.id))}
                          onHoverChange={(h) => setHoveredTape(h ? { title: opt.label } : null)}
                          size="compact"
                        />
                      ))}
                    </VhsShelfRow>

                    <VhsShelfRow
                      label="PACING SHELF"
                      rightLabel={`${pacing.length} PULLED`}
                      hoverReadout={hoveredTape}
                      shelfSize="compact"
                      fillerCount={3}
                    >
                      {PACING_OPTIONS.map((opt) => (
                        <VhsSpine
                          key={opt.id}
                          title={opt.label}
                          topLabel="PACE"
                          bottomLabel="BPM"
                          bandClassName={opt.band}
                          active={pacing.includes(opt.id)}
                          onClick={() => setPacing((prev) => toggleItem(prev, opt.id))}
                          onHoverChange={(h) => setHoveredTape(h ? { title: opt.label } : null)}
                          size="compact"
                        />
                      ))}
                    </VhsShelfRow>
                  </div>
                )}

                {/* Printed Paper Rental Slip Recap */}
                <div className="receipt-paper p-4">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#0E2E85]">
                    Your Rental Slip • Moodvie Video
                  </p>
                  <p className="mt-1.5 font-mono text-xs font-medium leading-relaxed text-[#161412]">
                    {intentLabels.join(" + ")}
                    {selectedFlavor ? ` · ${selectedFlavor.label}` : ""}
                    {selectedSeed ? ` · Like ${selectedSeed.title}` : ""}
                    {feelingsText.trim() ? ` · “${feelingsText.trim()}”` : ""}
                    {` · ${groupSize} ${groupSize === 1 ? "person" : "people"}`}
                    {craftCount > 0 ? ` · ${craftCount} craft cue${craftCount > 1 ? "s" : ""}` : ""}
                  </p>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => onSubmit(buildRequest())}
                    className="kiosk-btn-yellow group flex w-full items-center justify-center gap-2.5 px-6 py-4 text-base font-extrabold uppercase tracking-wide"
                  >
                    Pull My One Tape Off The Shelf
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </button>
                  <p className="mt-2.5 text-center font-mono text-[11px] text-[#FFE899]">
                    Strictly one tape tonight. Zero scrolling. (1 free exchange included.)
                  </p>
                </div>
              </div>
            )}
        </div>
      </BlockbusterGondola>
    </div>
  );
}

function PlusIcon() {
  return (
    <svg
      className="h-4 w-4"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 12h14" />
      <path d="M12 5v14" />
    </svg>
  );
}
