"use client";

import { useEffect, useState } from "react";
import { X, Disc3, Palette, Sparkles, Clapperboard, MessageSquareQuote, MessagesSquare, Database } from "lucide-react";
import type { CatalogMeta } from "@/types/movie";

interface EngineInfoModalProps {
  open: boolean;
  onClose: () => void;
}

export default function EngineInfoModal({ open, onClose }: EngineInfoModalProps) {
  const [stats, setStats] = useState<CatalogMeta | null>(null);

  useEffect(() => {
    if (!open || stats) return;
    fetch("/api/catalog/stats")
      .then((r) => r.json())
      .then((data: CatalogMeta) => setStats(data))
      .catch(() => {});
  }, [open, stats]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#071333]/85 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Store Info — How Moodvie Matches"
      onClick={onClose}
    >
      <div
        className="shelf-rack animate-curtain relative max-h-[88vh] w-full max-w-2xl overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b-[3px] border-[#09173D] bg-[#FFD000] px-5 py-3">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#09173D]">
              Store Directory • Back Room Engine
            </p>
            <h2 className="store-sign-text text-2xl text-[#0E2E85] sm:text-3xl">
              How the clerk picks one tape
            </h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-[4px] border-2 border-[#09173D] bg-[#F5F0E1] p-1.5 text-[#09173D] hover:bg-[#FFFDF5]"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6">
          <p className="text-sm leading-relaxed text-[#F5F0E1]">
            Instead of flattening movies into generic genre tags, Moodvie indexes six separate
            vector spaces for every tape on the shelf—matching emotional vibe, soundtrack, color
            grade, directing style, crowd reviews, and Reddit feeling threads independently.
          </p>

          {stats && (
            <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {[
                { val: stats.movieCount, label: "Tapes Stocked" },
                { val: stats.redditDiscussionCount, label: "Reddit Threads" },
                { val: stats.redditComparisonCount, label: "Reddit Comps" },
                { val: 6, label: "Match Axes" },
              ].map(({ val, label }) => (
                <div key={label} className="paper-card p-3 text-center">
                  <p className="font-mono text-2xl font-bold text-[#0E2E85]">{val}</p>
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#3B4C7A]">
                    {label}
                  </p>
                </div>
              ))}
            </div>
          )}

          <div className="mt-5 space-y-2.5">
            {[
              {
                icon: Sparkles,
                title: "Emotional Vibe Vectors",
                desc: "Expands everyday feelings (“rainy 2am longing”, “cozy chaos”, “trippy”) across 65+ mood clusters and matches them against curated emotional profiles.",
              },
              {
                icon: Disc3,
                title: "Score & Soundtrack",
                desc: "Matches composer credits, instrumentation, and needle-drop textures—from lush orchestral waltzes and jazz noir to pulsing analog synths.",
              },
              {
                icon: Palette,
                title: "Perceptual Color Grading (CIELAB)",
                desc: "Converts each film’s 5-color grading palette into perceptual CIELAB coordinates and measures symmetric Chamfer distance between palettes.",
              },
              {
                icon: Clapperboard,
                title: "Directorial Style & Pacing",
                desc: "Separates meditative slow-burns from relentless kinetic editing, deadpan satire, lyrical camera movement, and puzzle-box structure.",
              },
              {
                icon: MessageSquareQuote,
                title: "Crowd Reviews & 1-Tape Exchange",
                desc: "Weights Letterboxd-style review consensus and uses Rocchio relevance feedback on your one free tape exchange to sharpen the replacement.",
              },
              {
                icon: MessagesSquare,
                title: "Reddit Threads & Comparison Graph",
                desc: "Indexes recurring feeling language from r/MovieSuggestions, r/TrueFilm, r/A24, r/horror, and r/movies—plus direct movie-to-movie comparison edges.",
              },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="paper-card flex gap-3 p-3.5">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border-2 border-[#09173D] bg-[#FFD000] text-[#09173D]">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#0E2E85]">{title}</h3>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#2A3A63]">{desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="receipt-paper mt-5 p-4">
            <div className="flex items-start gap-3">
              <Database className="mt-0.5 h-4 w-4 shrink-0 text-[#0E2E85]" />
              <div>
                <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[#0E2E85]">
                  Stocking 10,000+ Movies Locally
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#1F2A44]">
                  Run the included Python scripts in{" "}
                  <code className="rounded bg-[#E8E2CE] px-1 py-0.5 font-mono text-[11px]">
                    pipeline/
                  </code>{" "}
                  to merge public Kaggle Letterboxd + TMDB CSVs, mine Reddit threads with{" "}
                  <code className="rounded bg-[#E8E2CE] px-1 py-0.5 font-mono text-[11px]">
                    ingest_reddit.py
                  </code>
                  , and extract real 5-color palettes from stills. See{" "}
                  <code className="rounded bg-[#E8E2CE] px-1 py-0.5 font-mono text-[11px]">
                    docs/DATASET_GUIDE.md
                  </code>
                  .
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
