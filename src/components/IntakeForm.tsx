"use client";

import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Search,
  Users,
  X,
  Minus,
  Plus,
  ArrowRight,
  Film,
  Star,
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

interface IntakeFormProps {
  onSubmit: (req: RecommendationRequest) => void;
}

type AisleId = "top-rated" | "romance" | "thrillers" | "comedy" | "scifi" | "horror";

const AISLE_TABS: Array<{ id: AisleId; label: string }> = [
  { id: "top-rated", label: "Letterboxd Top Rated" },
  { id: "romance", label: "Romance" },
  { id: "thrillers", label: "Thrillers" },
  { id: "comedy", label: "Comedy & Cozy" },
  { id: "scifi", label: "Sci-Fi" },
  { id: "horror", label: "Horror" },
];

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
  { key: "subtitlesOk", label: "Subtitles ok", tag: "INTL", band: "bg-[#0E2E85] text-[#FFFDF5]" },
  { key: "underTwoHours", label: "Under 2 hrs", tag: "SHORT", band: "bg-[#1B5E3F] text-[#FFFDF5]" },
  { key: "noHeavyHorror", label: "No gore/horror", tag: "SAFE", band: "bg-[#2B7A8B] text-[#FFFDF5]" },
  { key: "sparkDiscussion", label: "Deep convo", tag: "TALK", band: "bg-[#36347A] text-[#FFFDF5]" },
  { key: "lowEffort", label: "Easygoing", tag: "CHILL", band: "bg-[#D97724] text-[#FFFDF5]" },
  { key: "hiddenGem", label: "Hidden gem", tag: "RARE", band: "bg-[#8F1D21] text-[#FFFDF5]" },
  { key: "comfortingEnding", label: "Cozy ending", tag: "WARM", band: "bg-[#7A5228] text-[#FFE899]" },
];

const GROUP_PRESETS = [
  { label: "Solo", size: 1, tag: "1 PPL", band: "bg-[#36347A] text-[#FFFDF5]" },
  { label: "Duo", size: 2, tag: "2 PPL", band: "bg-[#9E3654] text-[#FFFDF5]" },
  { label: "Small Group", size: 4, tag: "3–4", band: "bg-[#0E2E85] text-[#FFD000]" },
  { label: "Watch Party", size: 6, tag: "5+", band: "bg-[#E84227] text-[#FFFDF5]" },
];

function toggleItem<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

export default function IntakeForm({ onSubmit }: IntakeFormProps) {
  const [feelingsText, setFeelingsText] = useState("");
  const [feelingTags, setFeelingTags] = useState<string[]>([]);
  const [groupSize, setGroupSize] = useState(2);
  const [groupPreferences, setGroupPreferences] = useState<GroupPreferences>({
    subtitlesOk: true,
  });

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

  const [craftOpen, setCraftOpen] = useState(false);
  const [soundtrack, setSoundtrack] = useState<SoundtrackTag[]>([]);
  const [colorGrading, setColorGrading] = useState<ColorGradingTag[]>([]);
  const [style, setStyle] = useState<StyleTag[]>([]);
  const [pacing, setPacing] = useState<Pacing[]>([]);
  const [hoveredTape, setHoveredTape] = useState<HoverTapeReadout | null>(null);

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

  const craftCount =
    soundtrack.length + colorGrading.length + style.length + pacing.length;

  const hasSignal =
    feelingsText.trim().length > 0 ||
    feelingTags.length > 0 ||
    Boolean(selectedSeed) ||
    craftCount > 0;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!hasSignal) return;
    const craftPreferences: CraftPreferences = {
      soundtrack: soundtrack.length ? soundtrack : undefined,
      colorGrading: colorGrading.length ? colorGrading : undefined,
      style: style.length ? style : undefined,
      pacing: pacing.length ? pacing : undefined,
    };
    onSubmit({
      feelingsText: feelingsText.trim(),
      feelingTags,
      groupSize,
      groupPreferences,
      craftPreferences,
      seedMovieId: selectedSeed?.id,
      seedMovieTitle: selectedSeed?.title,
      seedAspects: selectedSeed ? seedAspects : undefined,
    });
  }

  return (
    <form onSubmit={handleSubmit} className="mx-auto w-full max-w-5xl pb-24 pt-4">
      <BlockbusterGondola
        aisleTitle="FULL COUNTER TUNER • ONE TAPE ONLY"
        secondarySign="ALL AISLES"
        stickerText="1 TAPE ONLY"
      >
        <div className="space-y-6 p-4 sm:p-5">
            {/* Section 1: Feelings Shelf */}
            <section className="space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <label
                  htmlFor="feelings-input"
                  className="store-sign-text text-2xl text-[#FFFDF5]"
                >
                  1. How do you want to feel?
                </label>
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#FFD000]">
                  Type or pull tapes
                </span>
              </div>
              <textarea
                id="feelings-input"
                rows={2}
                value={feelingsText}
                onChange={(e) => setFeelingsText(e.target.value)}
                placeholder="e.g., achingly nostalgic, rainy 2am longing, slightly hopeful with lush strings..."
                className="w-full resize-none rounded-[4px] border-2 border-[#09173D] bg-[#FFFDF5] px-4 py-3 text-sm font-medium text-[#09173D] placeholder:text-[#5B6E9A] focus:border-[#FFD000] focus:outline-none"
              />
              <div className="space-y-0">
                <VhsShelfRow
                  label="FEELING ADJECTIVE SHELF • ROW 1 OF 2"
                  rightLabel={`${feelingTags.length} PULLED`}
                  hoverReadout={hoveredTape}
                  shelfSize="compact"
                  fillerCount={2}
                >
                  {FEELING_CHIPS.slice(0, 8).map((chip) => {
                    const lower = chip.label.toLowerCase();
                    return (
                      <VhsSpine
                        key={chip.label}
                        title={chip.label}
                        topLabel="VIBE"
                        bottomLabel={feelingTags.includes(lower) ? "ON" : "VHS"}
                        bandClassName={chip.band}
                        active={feelingTags.includes(lower)}
                        onClick={() => setFeelingTags((prev) => toggleItem(prev, lower))}
                        onHoverChange={(h) => setHoveredTape(h ? { title: chip.label } : null)}
                        size="compact"
                      />
                    );
                  })}
                </VhsShelfRow>
                <VhsShelfRow
                  label="FEELING ADJECTIVE SHELF • ROW 2 OF 2"
                  rightLabel="CLICK TO PULL"
                  hoverReadout={hoveredTape}
                  shelfSize="compact"
                  fillerCount={2}
                >
                  {FEELING_CHIPS.slice(8, 16).map((chip) => {
                    const lower = chip.label.toLowerCase();
                    return (
                      <VhsSpine
                        key={chip.label}
                        title={chip.label}
                        topLabel="VIBE"
                        bottomLabel={feelingTags.includes(lower) ? "ON" : "VHS"}
                        bandClassName={chip.band}
                        active={feelingTags.includes(lower)}
                        onClick={() => setFeelingTags((prev) => toggleItem(prev, lower))}
                        onHoverChange={(h) => setHoveredTape(h ? { title: chip.label } : null)}
                        size="compact"
                      />
                    );
                  })}
                </VhsShelfRow>
              </div>
            </section>

            {/* Section 2: Seed Movie */}
            <section className="space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="store-sign-text text-2xl text-[#FFFDF5]">
                  2. Made me feel like…
                </h2>
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#FFD000]">
                  Optional seed tape
                </span>
              </div>

              {!selectedSeed ? (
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
                      placeholder="Click to browse 24 Letterboxd top-rated picks by aisle…"
                      className="w-full rounded-[4px] border-2 border-[#09173D] bg-[#FFFDF5] py-3 pl-10 pr-4 text-sm font-medium text-[#09173D] placeholder:text-[#5B6E9A] focus:border-[#FFD000] focus:outline-none"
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
                        <p className="px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#FFD000]">
                          {seedQuery.trim()
                            ? `Search matches (${seedResults.length})`
                            : `Shelf: ${AISLE_TABS.find((t) => t.id === seedAisle)?.label} (${seedResults.length})`}
                        </p>
                        {seedResults.map((m) => (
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
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="paper-card flex items-start justify-between gap-3 p-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[4px] border-2 border-[#09173D] bg-[#0E2E85] text-[#FFD000]">
                        <Film className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-[#0E2E85]">
                          {selectedSeed.title}{" "}
                          <span className="font-mono text-xs font-normal text-[#3B4C7A]">
                            ({selectedSeed.year})
                          </span>
                        </p>
                        <p className="text-xs text-[#2D3B61]">{selectedSeed.director}</p>
                      </div>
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
                  <VhsShelfRow
                    label={`MATCH THESE FROM ${selectedSeed.title.toUpperCase()}`}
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
            </section>

            {/* Section 3: Who's Watching Shelves */}
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="store-sign-text text-2xl text-[#FFFDF5]">
                  3. Who&apos;s watching?
                </h2>

                <div className="flex items-center gap-2 rounded-[4px] border-2 border-[#09173D] bg-[#F5F0E1] p-1 text-[#09173D] shadow-[3px_3px_0_#071333]">
                  <button
                    type="button"
                    onClick={() => setGroupSize((s) => Math.max(1, s - 1))}
                    className="flex h-7 w-7 items-center justify-center rounded-[3px] border border-[#09173D] bg-[#FFFDF5] hover:bg-[#FFD000]"
                    aria-label="Decrease viewers"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="inline-flex min-w-[82px] items-center justify-center gap-1.5 font-mono text-xs font-bold">
                    <Users className="h-3.5 w-3.5 text-[#E84227]" />
                    {groupSize} {groupSize === 1 ? "person" : "people"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setGroupSize((s) => Math.min(12, s + 1))}
                    className="flex h-7 w-7 items-center justify-center rounded-[3px] border border-[#09173D] bg-[#FFFDF5] hover:bg-[#FFD000]"
                    aria-label="Increase viewers"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="space-y-0">
                <VhsShelfRow
                  label="CROWD SIZE SHELF"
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
                        topLabel={preset.tag}
                        bottomLabel="GROUP"
                        bandClassName={preset.band}
                        active={active}
                        onClick={() => setGroupSize(preset.size)}
                        onHoverChange={(h) => setHoveredTape(h ? { title: preset.label } : null)}
                        size="tall"
                      />
                    );
                  })}
                </VhsShelfRow>

                <VhsShelfRow
                  label="GROUND RULES SHELF"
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
            </section>

            {/* Section 4: Craft Accordion with VHS Shelves */}
            <section>
              <button
                type="button"
                onClick={() => setCraftOpen((o) => !o)}
                className="paper-card flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-[#FFFDF5]"
              >
                <div>
                  <span className="store-sign-text text-xl text-[#0E2E85]">
                    4. Tune Score, Color Grading &amp; Style Shelves
                  </span>
                  <p className="text-xs text-[#2D3B61]">
                    Optional — pull soundtrack, color-palette, or directing-style tapes
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {craftCount > 0 && (
                    <span className="rounded-[2px] bg-[#E84227] px-2 py-0.5 font-mono text-[10px] font-bold text-[#FFFDF5]">
                      {craftCount} set
                    </span>
                  )}
                  {craftOpen ? (
                    <ChevronUp className="h-4 w-4 text-[#0E2E85]" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-[#0E2E85]" />
                  )}
                </div>
              </button>

              {craftOpen && (
                <div className="mt-4 space-y-0">
                  <VhsShelfRow
                    label="SCORE & SOUNDTRACK SHELF"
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

                  <VhsShelfRow
                    label="COLOR GRADING SHELF"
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

                  <VhsShelfRow
                    label="DIRECTORIAL STYLE SHELF"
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
            </section>

            {/* Submit */}
            <div className="pt-1">
              <button
                type="submit"
                disabled={!hasSignal}
                className="kiosk-btn-yellow group flex w-full items-center justify-center gap-2.5 px-6 py-4 text-base font-extrabold uppercase tracking-wide disabled:cursor-not-allowed disabled:opacity-40"
              >
                Pull Our One Tape Off The Shelf
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </button>
              <p className="mt-2.5 text-center font-mono text-[11px] text-[#FFE899]">
                {hasSignal
                  ? "Strictly one pick. No infinite carousels. (1 free exchange included.)"
                  : "Pull at least one feeling tape, type a mood, or pick a seed tape above."}
              </p>
            </div>
        </div>
      </BlockbusterGondola>
    </form>
  );
}
