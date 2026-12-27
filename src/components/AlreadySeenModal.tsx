"use client";

import { useState } from "react";
import { X, Sparkles, SlidersHorizontal, ArrowLeftRight } from "lucide-react";
import type { MovieRecord, SwapFeedback } from "@/types/movie";

interface AlreadySeenModalProps {
  open: boolean;
  movie: MovieRecord;
  onClose: () => void;
  onSubmitSwap: (feedback: SwapFeedback) => void;
  submitting: boolean;
}

const REACTIONS: Array<{
  id: SwapFeedback["reaction"];
  title: string;
  subtitle: string;
  icon: typeof Sparkles;
}> = [
  {
    id: "loved",
    title: "Loved it — give me that same magic",
    subtitle: "Keep its emotional resonance, score feel, visual palette & style.",
    icon: Sparkles,
  },
  {
    id: "liked-craft-different-mood",
    title: "Loved the look & score, want a different mood",
    subtitle: "Preserve its cinematography, soundtrack & craft, pivot the feeling.",
    icon: SlidersHorizontal,
  },
  {
    id: "not-the-vibe",
    title: "Not the vibe I want tonight",
    subtitle: "Steer sharply away from its tone and review energy.",
    icon: ArrowLeftRight,
  },
];

export default function AlreadySeenModal({
  open,
  movie,
  onClose,
  onSubmitSwap,
  submitting,
}: AlreadySeenModalProps) {
  const [reaction, setReaction] = useState<SwapFeedback["reaction"]>("loved");
  const [note, setNote] = useState("");

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#071333]/85 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Exchange your tape"
      onClick={onClose}
    >
      <div
        className="shelf-rack animate-curtain relative w-full max-w-lg overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cream plastic header plaque */}
        <div className="flex items-center justify-between border-b-[3px] border-[#09173D] bg-[#F5F0E1] px-5 py-3">
          <div className="flex items-center gap-2">
            <span className="price-sticker -rotate-3 rounded-full px-2 py-0.5 font-mono text-[9px] font-bold uppercase">
              1 FREE
            </span>
            <span className="store-sign-text text-xl text-[#0E2E85]">
              Return Counter • Tape Exchange
            </span>
          </div>
          <button
            onClick={onClose}
            className="rounded-[4px] border-2 border-[#09173D] bg-[#FFFDF5] p-1.5 text-[#09173D] hover:bg-[#FFD000]"
            aria-label="Close swap dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6">
          <h3 className="store-sign-text text-3xl text-[#FFFDF5]">
            How did <span className="text-[#FFD000]">{movie.title}</span> land?
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-[#DCE7FF]">
            One free exchange per night. Tell the clerk how it hit so we pull the exact right
            final tape off the shelf.
          </p>

          <div className="mt-5 space-y-2.5">
            {REACTIONS.map(({ id, title, subtitle, icon: Icon }) => {
              const active = reaction === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setReaction(id)}
                  className={`flex w-full items-start gap-3 rounded-[5px] border-2 p-3.5 text-left transition ${
                    active
                      ? "border-[#09173D] bg-[#FFD000] text-[#09173D] shadow-[3px_3px_0_#071333]"
                      : "border-[#09173D] bg-[#F7F2E4] text-[#0A1E52] shadow-[3px_3px_0_#071333] hover:bg-[#FFFDF5]"
                  }`}
                >
                  <div
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border-2 border-[#09173D] ${
                      active ? "bg-[#0E2E85] text-[#FFD000]" : "bg-[#E8E2CE] text-[#0E2E85]"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-bold">{title}</p>
                    <p className="mt-0.5 text-xs opacity-85">{subtitle}</p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-5">
            <label
              htmlFor="swap-note"
              className="block font-mono text-[10px] font-bold uppercase tracking-wider text-[#FFD000]"
            >
              Optional note for the clerk
            </label>
            <input
              id="swap-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                reaction === "loved"
                  ? "e.g., even dreamier, slightly funnier..."
                  : reaction === "liked-craft-different-mood"
                    ? "e.g., warmer and cozier instead of bleak..."
                    : "e.g., faster paced, cozy comedy, sunny..."
              }
              className="mt-2 w-full rounded-[4px] border-2 border-[#09173D] bg-[#FFFDF5] px-4 py-2.5 text-sm text-[#09173D] placeholder:text-[#66779E] focus:border-[#FFD000] focus:outline-none"
            />
          </div>

          <div className="mt-6 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-2 text-xs font-bold uppercase tracking-wider text-[#F5F0E1] underline-offset-4 hover:underline"
            >
              Keep Tape
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() =>
                onSubmitSwap({
                  seenMovieId: movie.id,
                  reaction,
                  note: note.trim() || undefined,
                })
              }
              className="kiosk-btn-yellow inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold uppercase tracking-wide disabled:opacity-60"
            >
              {submitting ? "Checking Shelf..." : "Pull Final Tape"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
