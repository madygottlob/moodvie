"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Clapperboard,
  Disc3,
  ExternalLink,
  Lock,
  MessageSquareQuote,
  Palette,
  RefreshCcw,
  ShoppingBag,
  Star,
  Clock,
  Globe,
  Ticket,
  Tv,
  MessagesSquare,
  GitCompareArrows,
} from "lucide-react";
import type { RecommendationResponse, WatchAvailability } from "@/types/movie";

interface SinglePickRevealProps {
  result: RecommendationResponse;
  swapUsed: boolean;
  lockedIn: boolean;
  onLockIn: () => void;
  onOpenSwapModal: () => void;
  onResetNight: () => void;
}

function formatLabel(slug: string): string {
  return slug
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export default function SinglePickReveal({
  result,
  swapUsed,
  lockedIn,
  onLockIn,
  onOpenSwapModal,
  onResetNight,
}: SinglePickRevealProps) {
  const { movie, matchBreakdown } = result;
  const [c1, c2, c3, c4, c5] = movie.colorPalette;
  const [watchInfo, setWatchInfo] = useState<WatchAvailability | null>(null);

  useEffect(() => {
    let cancelled = false;
    setWatchInfo(null);
    fetch(
      `/api/watch?id=${encodeURIComponent(movie.id)}&title=${encodeURIComponent(movie.title)}&year=${movie.year}`
    )
      .then((r) => r.json())
      .then((data: WatchAvailability) => {
        if (!cancelled) setWatchInfo(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [movie.id, movie.title, movie.year]);

  const meters = [
    { label: "Emotional Vibe", value: matchBreakdown.dimensions.feelings },
    { label: "Score & Soundtrack", value: matchBreakdown.dimensions.soundtrack },
    { label: "Color Grading", value: matchBreakdown.dimensions.colorGrading },
    { label: "Directorial Style", value: matchBreakdown.dimensions.style },
    { label: "Crowd Reviews", value: matchBreakdown.dimensions.crowdReviews },
    { label: "Reddit Threads", value: matchBreakdown.dimensions.redditConsensus },
    { label: "Group Fit", value: matchBreakdown.dimensions.groupFit },
  ];

  const skuDigits = String(movie.year * 7 + movie.runtimeMinutes * 13).padStart(5, "0");

  return (
    <div className="relative mx-auto w-full max-w-6xl pb-24 pt-6 md:pt-8">
      {/* Store Shelf Status Header */}
      <div className="animate-curtain mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="aisle-plaque inline-flex items-center gap-2 px-4 py-1.5">
          {lockedIn ? (
            <Lock className="h-3.5 w-3.5 text-[#E84227]" />
          ) : (
            <span className="h-2.5 w-2.5 rounded-full bg-[#E84227]" />
          )}
          <span className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[#0E2E85]">
            {lockedIn
              ? "Checked Out For Tonight"
              : swapUsed
                ? "Final Tape • No More Exchanges"
                : "Your Single Shelf Pick"}
          </span>
        </div>

        <div className="price-sticker -rotate-2 rounded-full px-4 py-1.5 font-mono text-xs font-bold uppercase tracking-wider">
          {matchBreakdown.overallMatchPct}% EXACT MATCH
        </div>
      </div>

      {/* Main Split Shelf Layout */}
      <div className="grid grid-cols-1 gap-7 lg:grid-cols-12 lg:items-stretch">
        {/* Left: Authentic Chunky Blockbuster VHS Clamshell Case */}
        <div className="animate-curtain lg:col-span-5">
          <div className="sticky top-6">
          <div className="flex overflow-hidden rounded-[6px] border-[3px] border-[#09173D] bg-[#0B1E54] shadow-[8px_8px_0_#071333]">
            {/* Left vertical VHS clamshell spine */}
            <div className="flex w-7 shrink-0 flex-col items-center justify-between border-r-2 border-[#09173D] bg-[#FFD000] py-4 text-[#09173D]">
              <span className="font-mono text-[9px] font-bold tracking-widest [writing-mode:vertical-rl]">
                BE KIND, REWIND
              </span>
              <span className="font-mono text-[9px] font-bold [writing-mode:vertical-rl]">
                HI-FI STEREO
              </span>
            </div>

            <div className="flex-1 p-2.5">
              {/* Top Rental Case Band */}
              <div className="mb-2 flex items-center justify-between rounded-[3px] border-2 border-[#09173D] bg-[#FFD000] px-2.5 py-1">
                <span className="store-sign-text text-sm leading-none text-[#0E2E85]">
                  MOODVIE VIDEO
                </span>
                <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-[#09173D]">
                  1-NIGHT RENTAL
                </span>
              </div>

              {/* Inner Sleeve Artwork */}
              <div
                className="relative flex aspect-[3/4] flex-col justify-between overflow-hidden rounded-[3px] border-2 border-[#09173D] p-5 sm:p-6"
                style={{
                  background: `radial-gradient(circle at 20% 18%, ${c4}55 0%, transparent 45%),
                               radial-gradient(circle at 82% 72%, ${c3}88 0%, transparent 52%),
                               linear-gradient(160deg, ${c1} 0%, ${c2} 58%, ${c1} 100%)`,
                }}
              >
                <div className="vhs-sheen pointer-events-none absolute inset-0 z-20" />
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(to bottom, rgba(0,0,0,0.34) 0%, rgba(0,0,0,0.08) 40%, rgba(0,0,0,0.82) 100%)",
                  }}
                />

                {/* Top Credit + Red-Orange Staff Pick Sticker */}
                <div className="relative z-10 flex items-start justify-between gap-2">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#FFFDF5]">
                    A {movie.director} Film
                  </p>
                  <span className="price-sticker rotate-6 rounded-full px-2.5 py-1 text-center font-mono text-[9px] font-bold uppercase leading-tight">
                    STAFF
                    <br />
                    PICK
                  </span>
                </div>

                {/* Title */}
                <div className="relative z-10 my-auto py-6">
                  <div className="mb-2.5 flex flex-wrap gap-1.5">
                    {movie.genres.map((g) => (
                      <span
                        key={g}
                        className="rounded-[2px] border border-[#09173D] bg-[#F5F0E1] px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-[#0E2E85]"
                      >
                        {g}
                      </span>
                    ))}
                  </div>
                  <h1 className="store-sign-text text-5xl leading-[0.95] text-[#FFFDF5] drop-shadow-[0_3px_0_rgba(0,0,0,0.75)] sm:text-[54px]">
                    {movie.title}
                  </h1>
                  <p className="mt-3 max-w-xs text-sm italic leading-snug text-[#FFF6D6]">
                    “{movie.tagline}”
                  </p>
                </div>

                {/* Bottom Sleeve Metadata */}
                <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-t-2 border-[#FFD000]/70 pt-3 font-mono text-[11px] font-bold text-[#FFFDF5]">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-[#FFD000]" /> {movie.runtimeMinutes}m
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Globe className="h-3.5 w-3.5 text-[#FFE899]" /> {movie.year}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-[2px] bg-[#FFD000] px-1.5 py-0.5 text-[#09173D]">
                    <Star className="h-3 w-3 fill-[#09173D]" />
                    {movie.crowdRating.toFixed(1)}
                  </span>
                </div>
              </div>

              {/* 5-Color Film Palette Strip */}
              <div className="mt-2 rounded-[3px] border-2 border-[#09173D] bg-[#F5F0E1] p-2">
                <div className="flex h-5 overflow-hidden rounded-[2px] border border-[#09173D]">
                  {[c1, c2, c3, c4, c5].map((hex, i) => (
                    <div
                      key={`${hex}-${i}`}
                      className="group relative flex flex-1 items-end justify-center pb-0.5 transition-all hover:flex-[1.6]"
                      style={{ backgroundColor: hex }}
                      title={hex}
                    >
                      <span className="rounded bg-black/75 px-1 font-mono text-[8px] uppercase text-white opacity-0 transition group-hover:opacity-100">
                        {hex}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mt-1.5 flex items-center justify-between font-mono text-[9px] font-bold uppercase tracking-wider text-[#0E2E85]">
                  <span>Color Grade</span>
                  <span>{movie.colorGradingStyles.map(formatLabel).join(" · ")}</span>
                </div>
              </div>

              {/* Paper Barcode Label */}
              <div className="mt-2 flex items-center justify-between rounded-[3px] border-2 border-[#09173D] bg-[#FAF7EE] px-2.5 py-1.5 text-[#09173D]">
                <div className="flex h-5 items-stretch gap-[2px]" aria-hidden="true">
                  {[2, 1, 3, 1, 2, 2, 1, 3, 1, 1, 2, 1, 3, 2, 1, 2].map((w, i) => (
                    <span key={i} className="bg-[#09173D]" style={{ width: `${w}px` }} />
                  ))}
                </div>
                <span className="font-mono text-[9px] font-bold tracking-wider">
                  SKU #MDV-{skuDigits}
                </span>
              </div>
            </div>
          </div>
          {/* Physical Featured Endcap Shelf Ledge directly beneath the VHS Clamshell */}
          <div className="shelf-ledge mt-0 flex items-center justify-between rounded-b-[4px] border-x-[3px] border-[#09173D] px-3 py-1.5">
            <span className="font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-[#FFD000]">
              FEATURED END-CAP • 1 TAPE
            </span>
            <span className="font-mono text-[9px] font-bold uppercase text-[#F5F0E1]">
              {movie.year}
            </span>
          </div>
          </div>
        </div>

        {/* Right: Warm Paper Index Cards & Dark Blue Store Shelf Plaques */}
        <div className="animate-curtain space-y-5 lg:col-span-7" style={{ animationDelay: "60ms" }}>
          {/* Why The Clerk Pulled This Tape (Cream Index Card) */}
          <div className="paper-card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2 border-b-2 border-[#09173D]/20 pb-2.5">
              <p className="store-sign-text text-xl text-[#0E2E85]">
                Why The Clerk Pulled This Tape
              </p>
              <span className="rounded-[3px] border border-[#09173D] bg-[#FFD000] px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#09173D]">
                {movie.language}
              </span>
            </div>
            <p className="mt-3 text-[15px] font-medium leading-relaxed text-[#0A1E52] sm:text-base">
              {matchBreakdown.whyThisMovie}
            </p>

            {matchBreakdown.swapAdjustmentNote && (
              <div className="mt-3.5 rounded-[4px] border-2 border-[#09173D] bg-[#FFD000]/45 px-3.5 py-2.5 text-xs font-medium leading-relaxed text-[#09173D]">
                <strong className="font-mono uppercase tracking-wider">Tape exchange: </strong>
                {matchBreakdown.swapAdjustmentNote}
              </div>
            )}

            <p className="mt-3.5 text-sm leading-relaxed text-[#2D3B61]">{movie.synopsis}</p>

            <div className="mt-4 flex flex-wrap gap-1.5">
              {movie.feelings.map((f) => (
                <span
                  key={f}
                  className="rounded-[3px] border border-[#09173D] bg-[#E8E2CE] px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#0E2E85]"
                >
                  {f.replaceAll("-", " ")}
                </span>
              ))}
            </div>
          </div>

          {/* Seed Movie Side-by-Side Comparison */}
          {matchBreakdown.seedComparison && (
            <div className="shelf-rack overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-[#09173D] bg-[#FFD000] px-5 py-2.5">
                <p className="store-sign-text text-lg text-[#0E2E85]">
                  Compared to {matchBreakdown.seedComparison.seedTitle} (
                  {matchBreakdown.seedComparison.seedYear})
                </p>
                <span className="rounded-[3px] border border-[#09173D] bg-[#F5F0E1] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#0E2E85]">
                  {matchBreakdown.seedComparison.colorPaletteSimilarityPct}% PALETTE MATCH
                </span>
              </div>
              <div className="p-5">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="mb-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#F5F0E1]">
                      {matchBreakdown.seedComparison.seedTitle}
                    </p>
                    <div className="flex h-4 overflow-hidden rounded-[2px] border-2 border-[#09173D]">
                      {matchBreakdown.seedComparison.seedPalette.map((hex, i) => (
                        <span key={i} className="flex-1" style={{ backgroundColor: hex }} />
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="mb-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#FFD000]">
                      {movie.title}
                    </p>
                    <div className="flex h-4 overflow-hidden rounded-[2px] border-2 border-[#FFD000]">
                      {movie.colorPalette.map((hex, i) => (
                        <span key={i} className="flex-1" style={{ backgroundColor: hex }} />
                      ))}
                    </div>
                  </div>
                </div>
                <div className="mt-3.5 flex flex-wrap gap-1.5">
                  {matchBreakdown.seedComparison.sharedTraits.map((trait) => (
                    <span
                      key={trait}
                      className="rounded-[3px] border border-[#09173D] bg-[#F5F0E1] px-2 py-0.5 font-mono text-[10px] font-bold text-[#0E2E85]"
                    >
                      {trait}
                    </span>
                  ))}
                </div>
                {matchBreakdown.seedComparison.redditComparisonNote && (
                  <div className="mt-3.5 flex items-start gap-2 rounded-[4px] border-2 border-[#09173D] bg-[#F7F2E4] px-3.5 py-2.5 text-xs font-medium leading-relaxed text-[#0A1E52]">
                    <GitCompareArrows className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E84227]" />
                    <span>{matchBreakdown.seedComparison.redditComparisonNote}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 7-Dimension Match Meter (Blue Shelf Plaque) */}
          <div className="shelf-rack overflow-hidden">
            <div className="border-b-[3px] border-[#09173D] bg-[#F5F0E1] px-5 py-2">
              <p className="store-sign-text text-lg text-[#0E2E85]">
                Match Meter • 6 Signal Check
              </p>
            </div>
            <div className="grid grid-cols-1 gap-3.5 p-5 sm:grid-cols-2">
              {meters.map(({ label, value }) => (
                <div key={label}>
                  <div className="mb-1 flex items-center justify-between text-xs font-bold">
                    <span className="text-[#F5F0E1]">{label}</span>
                    <span className="font-mono text-[#FFD000]">{value}%</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-[2px] border border-[#09173D] bg-[#071333]">
                    <div
                      className="h-full bg-[#FFD000] transition-all duration-700"
                      style={{ width: `${value}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Craft Dossier Grid (3 Paper Index Cards) */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="paper-card p-4">
              <div className="flex items-center gap-1.5 border-b border-[#09173D]/20 pb-1.5 text-[#0E2E85]">
                <Disc3 className="h-4 w-4 text-[#E84227]" />
                <h3 className="store-sign-text text-base">Score</h3>
              </div>
              <p className="mt-2 text-xs font-bold text-[#0A1E52]">{movie.composer}</p>
              <p className="mt-1 text-xs leading-relaxed text-[#2D3B61]">{movie.soundtrackNotes}</p>
            </div>

            <div className="paper-card p-4">
              <div className="flex items-center gap-1.5 border-b border-[#09173D]/20 pb-1.5 text-[#0E2E85]">
                <Palette className="h-4 w-4 text-[#E84227]" />
                <h3 className="store-sign-text text-base">Color Grade</h3>
              </div>
              <p className="mt-2 text-xs font-bold text-[#0A1E52]">{movie.cinematographer}</p>
              <p className="mt-1 text-xs leading-relaxed text-[#2D3B61]">{movie.visualNotes}</p>
            </div>

            <div className="paper-card p-4">
              <div className="flex items-center gap-1.5 border-b border-[#09173D]/20 pb-1.5 text-[#0E2E85]">
                <Clapperboard className="h-4 w-4 text-[#E84227]" />
                <h3 className="store-sign-text text-base">Style &amp; Pace</h3>
              </div>
              <p className="mt-2 text-xs font-bold capitalize text-[#0A1E52]">
                {movie.pacing} · {movie.styleTags.map(formatLabel).join(", ")}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#2D3B61]">{movie.styleNotes}</p>
            </div>
          </div>

          {/* Letterboxd Crowd Reviews (Cream Index Card) */}
          <div className="paper-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#09173D]/20 pb-2.5">
              <div className="flex items-center gap-2 text-[#0E2E85]">
                <MessageSquareQuote className="h-4 w-4 text-[#E84227]" />
                <h3 className="store-sign-text text-xl">Letterboxd Crowd Reviews</h3>
              </div>
              <span className="rounded-[3px] border border-[#09173D] bg-[#FFD000] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#09173D]">
                ★ {movie.crowdRating.toFixed(1)} · {formatLabel(movie.ratingTier)}
              </span>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-[#2D3B61]">{movie.reviewConsensus}</p>

            <div className="mt-4 space-y-2.5">
              {movie.reviewSnippets.map((snip, idx) => (
                <div
                  key={idx}
                  className="rounded-[4px] border-2 border-[#09173D] bg-[#FFFDF5] p-3.5"
                >
                  <p className="text-sm font-medium italic leading-snug text-[#0A1E52]">
                    “{snip.quote}”
                  </p>
                  <div className="mt-2 flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-wider text-[#3B4C7A]">
                    <span>{snip.reviewerVibe}</span>
                    <span className="text-[#E84227]">★ {snip.rating.toFixed(1)} / 5.0</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap gap-1.5">
              {movie.reviewKeywords.map((kw) => (
                <span
                  key={kw}
                  className="rounded-[2px] border border-[#09173D]/30 bg-[#E8E2CE] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#0E2E85]"
                >
                  #{kw}
                </span>
              ))}
            </div>
          </div>

          {/* Reddit Discussions & Comparisons (Dark Shelf Plaque) */}
          {movie.reddit && (
            <div className="shelf-rack overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-[#09173D] bg-[#F5F0E1] px-5 py-2.5">
                <div className="flex items-center gap-2 text-[#0E2E85]">
                  <MessagesSquare className="h-4 w-4 text-[#E84227]" />
                  <h3 className="store-sign-text text-xl">Reddit Sentiment &amp; Comps</h3>
                </div>
                <div className="flex flex-wrap gap-1">
                  {movie.reddit.subreddits.map((sub) => (
                    <span
                      key={sub}
                      className="rounded-[3px] border border-[#09173D] bg-[#0E2E85] px-2 py-0.5 font-mono text-[10px] font-bold text-[#FFD000]"
                    >
                      {sub}
                    </span>
                  ))}
                </div>
              </div>

              <div className="p-5">
                <p className="text-sm leading-relaxed text-[#F5F0E1]">
                  {movie.reddit.threadConsensus}
                </p>

                <div className="mt-4 space-y-2.5">
                  {movie.reddit.discussions.map((d, idx) => (
                    <div
                      key={idx}
                      className="rounded-[4px] border-2 border-[#09173D] bg-[#F7F2E4] p-3.5 text-[#0A1E52]"
                    >
                      <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-wider">
                        <span className="text-[#0E2E85]">{d.subreddit}</span>
                        <span className="rounded-[2px] border border-[#09173D] bg-[#FFD000] px-1.5 py-0.5 text-[#09173D]">
                          {d.sentiment}
                        </span>
                      </div>
                      <p className="text-xs font-medium leading-relaxed">“{d.comment}”</p>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {movie.reddit.feelingWords.map((fw) => (
                    <span
                      key={fw}
                      className="rounded-[2px] border border-[#FFD000]/40 bg-[#09173D] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#FFD000]"
                    >
                      #{fw}
                    </span>
                  ))}
                </div>

                {movie.reddit.comparedTo.length > 0 && (
                  <div className="mt-5 border-t border-white/20 pt-4">
                    <p className="mb-2.5 flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#FFE899]">
                      <GitCompareArrows className="h-3.5 w-3.5" />
                      Frequently compared on Reddit to (context only — still one pick!)
                    </p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {movie.reddit.comparedTo.slice(0, 4).map((comp) => (
                        <div
                          key={comp.movieId}
                          className="rounded-[4px] border border-white/20 bg-[#09173D]/70 p-3"
                        >
                          <p className="text-xs font-bold text-[#FFD000]">{comp.title}</p>
                          <p className="mt-0.5 text-[11px] leading-relaxed text-[#DCE7FF]">
                            {comp.reason}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Checkout Receipt Paper (Locked In) with Where to Watch / Rent / Buy */}
          {lockedIn ? (
            <div className="receipt-paper relative p-6 text-center">
              <div className="mx-auto mb-2.5 flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#09173D] bg-[#FFD000] text-[#09173D]">
                <Ticket className="h-6 w-6" />
              </div>
              <div className="inline-block -rotate-3 rounded-[4px] border-[3px] border-[#E84227] px-3 py-0.5 font-mono text-xs font-extrabold uppercase tracking-[0.22em] text-[#E84227]">
                CHECKED OUT
              </div>
              <h3 className="store-sign-text mt-2 text-3xl text-[#0E2E85] sm:text-4xl">
                {movie.title}
              </h3>
              <div className="mx-auto mt-3 max-w-sm border-y-2 border-dashed border-[#09173D]/50 py-2 font-mono text-[11px] font-bold text-[#161412]">
                <div className="flex justify-between">
                  <span>1× VHS RENTAL</span>
                  <span>$0.00</span>
                </div>
                <div className="flex justify-between">
                  <span>RECEIPT</span>
                  <span>#MDV-{skuDigits}</span>
                </div>
                <div className="flex justify-between">
                  <span>DUE BACK</span>
                  <span>NEVER</span>
                </div>
              </div>

              {/* Where to Watch, Rent, or Buy Box */}
              {watchInfo && (
                <div className="mx-auto mt-5 max-w-lg rounded-[5px] border-2 border-[#09173D] bg-[#FFFDF5] p-4 text-left shadow-[3px_3px_0_#071333]">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#09173D]/15 pb-2">
                    <span className="store-sign-text inline-flex items-center gap-1.5 text-lg text-[#0E2E85]">
                      <Tv className="h-4 w-4 text-[#E84227]" />
                      Where To Play Tonight ({watchInfo.region})
                    </span>
                    <span className="rounded-[2px] border border-[#09173D] bg-[#FFD000] px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-[#09173D]">
                      {watchInfo.source === "live-tmdb" ? "LIVE • TMDB" : "CURATED US"}
                    </span>
                  </div>

                  {watchInfo.stream.length > 0 && (
                    <div className="mb-3.5">
                      <p className="mb-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#0E2E85]">
                        Stream (Subscription / Free Library)
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {watchInfo.stream.map((p) => (
                          <a
                            key={`stream-${p.name}`}
                            href={p.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-[3px] border-2 border-[#09173D] px-2.5 py-1 text-xs font-bold text-[#FFFDF5] shadow-[2px_2px_0_#09173D] transition hover:-translate-y-0.5"
                            style={{ backgroundColor: p.badgeColor }}
                          >
                            <span>{p.name}</span>
                            {p.note && (
                              <span className="rounded bg-white/20 px-1 font-mono text-[8px] uppercase">
                                Library
                              </span>
                            )}
                            <ExternalLink className="h-3 w-3 opacity-85" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {watchInfo.rent.length > 0 && (
                    <div className="mb-3.5">
                      <p className="mb-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#0E2E85]">
                        Rent Digitally
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {watchInfo.rent.map((p) => (
                          <a
                            key={`rent-${p.name}`}
                            href={p.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-[3px] border-2 border-[#09173D] bg-[#F5F0E1] px-2.5 py-1 text-xs font-bold text-[#0E2E85] shadow-[2px_2px_0_#09173D] transition hover:bg-[#FFD000]"
                          >
                            <span>{p.name}</span>
                            <ExternalLink className="h-3 w-3 text-[#E84227]" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {watchInfo.buy.length > 0 && (
                    <div className="mb-3.5">
                      <p className="mb-1.5 inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#0E2E85]">
                        <ShoppingBag className="h-3 w-3 text-[#E84227]" />
                        Buy Digitally
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {watchInfo.buy.map((p) => (
                          <a
                            key={`buy-${p.name}`}
                            href={p.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-[3px] border-2 border-[#09173D] bg-[#E8E2CE] px-2.5 py-1 text-xs font-bold text-[#09173D] shadow-[2px_2px_0_#09173D] transition hover:bg-[#FFD000]"
                          >
                            <span>{p.name}</span>
                            <ExternalLink className="h-3 w-3 text-[#0E2E85]" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-[#09173D]/35 pt-2.5 font-mono text-[10px]">
                    <span className="text-[#3B4C7A]">
                      {watchInfo.source === "live-tmdb"
                        ? "Live US availability via TMDB / JustWatch."
                        : "Typical US homes — set TMDB_API_KEY for live updates."}
                    </span>
                    <a
                      href={watchInfo.justWatchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-bold uppercase tracking-wider text-[#0E2E85] underline underline-offset-2 hover:text-[#E84227]"
                    >
                      Verify on JustWatch
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              )}

              <p className="mx-auto mt-4 max-w-md text-xs font-medium text-[#2D3B61]">
                Grab the popcorn, dim the lights, and put the phones away — no more browsing the
                aisles tonight.
              </p>
              <button
                type="button"
                onClick={onResetNight}
                className="mt-4 font-mono text-[11px] font-bold uppercase tracking-wider text-[#0E2E85] underline underline-offset-4 hover:text-[#E84227]"
              >
                Return tape &amp; start a new rental
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {watchInfo && (
                <div className="paper-card flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs">
                  <span className="font-medium text-[#0A1E52]">
                    <strong className="font-mono uppercase text-[#0E2E85]">Stream: </strong>
                    {watchInfo.stream.map((p) => p.name).join(", ")}
                    <span className="mx-2 text-[#09173D]/35">|</span>
                    <strong className="font-mono uppercase text-[#0E2E85]">Rent/Buy: </strong>
                    {watchInfo.rent.slice(0, 3).map((p) => p.name).join(", ")}
                  </span>
                  <span className="font-mono text-[10px] font-bold uppercase text-[#E84227]">
                    Check out for links ↓
                  </span>
                </div>
              )}

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={onLockIn}
                  className="kiosk-btn-yellow inline-flex flex-1 items-center justify-center gap-2 px-6 py-4 text-sm font-extrabold uppercase tracking-wide"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Check It Out — We&apos;re Watching This
                </button>

                {!swapUsed ? (
                  <button
                    type="button"
                    onClick={onOpenSwapModal}
                    className="kiosk-btn-blue inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-bold"
                  >
                    <RefreshCcw className="h-4 w-4 text-[#FFD000]" />
                    Seen this tape?
                    <span className="rounded-[3px] bg-[#E84227] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#FFFDF5]">
                      1 FREE
                    </span>
                  </button>
                ) : (
                  <div className="aisle-plaque px-4 py-3 text-center font-mono text-[11px] font-bold uppercase tracking-wider">
                    Final tape · trust the clerk
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
