"use client";

import { useEffect, useState } from "react";
import { Film, Info, RotateCcw } from "lucide-react";
import type {
  RecommendationRequest,
  RecommendationResponse,
  SwapFeedback,
} from "@/types/movie";
import IntakeForm from "./IntakeForm";
import GuidedPromptFlow from "./GuidedPromptFlow";
import SinglePickReveal from "./SinglePickReveal";
import AlreadySeenModal from "./AlreadySeenModal";
import EngineInfoModal from "./EngineInfoModal";

const STORAGE_KEY = "moodvie_tonight_pick_v1";

interface PersistedSession {
  result: RecommendationResponse;
  request: RecommendationRequest;
  swapUsed: boolean;
  lockedIn: boolean;
  savedAt: string;
}

type Phase = "intake" | "tuning" | "reveal";

const TUNING_MESSAGES = [
  "WALKING AISLE 3 — ROMANCE & NOSTALGIA…",
  "CHECKING STAFF-PICK SCORE & SOUNDTRACKS…",
  "SCANNING 5-COLOR PALETTE STRIPS…",
  "READING REDDIT & LETTERBOXD NOTES…",
  "PULLING ONE TAPE OFF THE SHELF…",
];

export default function MoodvieApp() {
  const [phase, setPhase] = useState<Phase>("intake");
  const [intakeMode, setIntakeMode] = useState<"guided" | "full">("guided");
  const [result, setResult] = useState<RecommendationResponse | null>(null);
  const [lastRequest, setLastRequest] = useState<RecommendationRequest | null>(null);
  const [swapUsed, setSwapUsed] = useState(false);
  const [lockedIn, setLockedIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [infoOpen, setInfoOpen] = useState(false);
  const [swapModalOpen, setSwapModalOpen] = useState(false);
  const [swapping, setSwapping] = useState(false);
  const [tuningIdx, setTuningIdx] = useState(0);

  // Restore tonight's locked single pick on reload (reinforces anti-scrolling commitment)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as PersistedSession;
      if (parsed?.result?.movie?.id && parsed?.request) {
        setResult(parsed.result);
        setLastRequest(parsed.request);
        setSwapUsed(Boolean(parsed.swapUsed));
        setLockedIn(Boolean(parsed.lockedIn));
        setPhase("reveal");
      }
    } catch {
      // Ignore corrupt storage
    }
  }, []);

  // Persist active reveal state
  useEffect(() => {
    if (!result || !lastRequest) return;
    try {
      const payload: PersistedSession = {
        result,
        request: lastRequest,
        swapUsed,
        lockedIn,
        savedAt: new Date().toISOString(),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [result, lastRequest, swapUsed, lockedIn]);

  // Cycle theatrical status line during tuning animation
  useEffect(() => {
    if (phase !== "tuning") return;
    setTuningIdx(0);
    const id = setInterval(() => {
      setTuningIdx((i) => Math.min(TUNING_MESSAGES.length - 1, i + 1));
    }, 210);
    return () => clearInterval(id);
  }, [phase]);

  async function requestRecommendation(req: RecommendationRequest): Promise<RecommendationResponse> {
    const res = await fetch("/api/recommend", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req),
    });
    if (!res.ok) {
      throw new Error("Could not compute recommendation.");
    }
    return (await res.json()) as RecommendationResponse;
  }

  async function handleIntakeSubmit(req: RecommendationRequest) {
    setErrorMsg(null);
    setLastRequest(req);
    setPhase("tuning");

    const minDelay = new Promise((r) => setTimeout(r, 950));
    try {
      const [data] = await Promise.all([requestRecommendation(req), minDelay]);
      setResult(data);
      setSwapUsed(false);
      setLockedIn(false);
      setPhase("reveal");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setErrorMsg("Something went wrong matching your vibe. Please try again.");
      setPhase("intake");
    }
  }

  async function handleSwapSubmit(feedback: SwapFeedback) {
    if (!lastRequest || !result || swapUsed) return;
    setSwapping(true);
    setSwapModalOpen(false);
    setPhase("tuning");

    const swapReq: RecommendationRequest = {
      ...lastRequest,
      excludedIds: [...(lastRequest.excludedIds ?? []), result.movie.id],
      swapFeedback: feedback,
    };

    const minDelay = new Promise((r) => setTimeout(r, 850));
    try {
      const [data] = await Promise.all([requestRecommendation(swapReq), minDelay]);
      setLastRequest(swapReq);
      setResult(data);
      setSwapUsed(true);
      setLockedIn(false);
      setPhase("reveal");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setErrorMsg("Could not fetch your replacement pick.");
      setPhase("reveal");
    } finally {
      setSwapping(false);
    }
  }

  function handleResetNight() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setResult(null);
    setLastRequest(null);
    setSwapUsed(false);
    setLockedIn(false);
    setErrorMsg(null);
    setPhase("intake");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="relative min-h-screen">
      {/* Full-width Canary Yellow 1999 Blockbuster Store Fascia Wall */}
      <header className="w-full border-b-4 border-[#09173D] bg-[#FFD000] shadow-[0_6px_0_rgba(9,23,61,0.45)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 sm:gap-5">
            <button
              type="button"
              onClick={() => {
                if (phase === "intake") window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="group flex items-center gap-2.5 text-left"
            >
              {/* Classic blue-and-yellow Blockbuster rental ticket badge */}
              <span className="flex h-11 -rotate-2 items-center rounded-[4px] border-[3px] border-[#09173D] bg-[#0E2E85] px-3 shadow-[3px_3px_0_#09173D] transition-transform group-hover:rotate-0">
                <Film className="mr-1.5 h-4 w-4 text-[#FFD000]" />
                <span className="store-sign-text text-2xl leading-none text-[#FFD000]">
                  MOODVIE
                </span>
              </span>
            </button>

            {/* Red-orange 99¢-style hanging oval price tag */}
            <div className="price-sticker hidden -rotate-6 rounded-full px-3 py-1 text-center font-mono text-[10px] font-bold uppercase leading-tight sm:block">
              <div>1 TAPE</div>
              <div className="text-[9px] text-[#FFE899]">ONLY</div>
            </div>

            {/* Subtle overhead 3-screen CRT monitor box (nod to the photo!) */}
            <div
              className="crt-monitor-box hidden items-center gap-1 rounded-[4px] px-2 py-1.5 lg:flex"
              aria-hidden="true"
            >
              <span className="crt-mini-screen h-5 w-7 rounded-[3px]" />
              <span className="crt-mini-screen h-5 w-7 rounded-[3px]" />
              <span className="crt-mini-screen h-5 w-7 rounded-[3px]" />
              <span className="ml-1 h-1.5 w-1.5 rounded-full bg-[#4ADE80]" />
            </div>
          </div>

          <div className="flex items-center gap-2">
            {phase === "reveal" && (
              <button
                type="button"
                onClick={handleResetNight}
                className="kiosk-btn-blue inline-flex items-center gap-1.5 px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider"
              >
                <RotateCcw className="h-3.5 w-3.5 text-[#FFD000]" />
                <span className="hidden sm:inline">New Rental</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setInfoOpen(true)}
              className="kiosk-btn-blue inline-flex items-center gap-1.5 px-3.5 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider"
            >
              <Info className="h-3.5 w-3.5 text-[#FFD000]" />
              <span>Store Info</span>
            </button>
          </div>
        </div>

      </header>

      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {errorMsg && (
          <div className="mx-auto mt-5 max-w-2xl rounded-[4px] border-2 border-[#09173D] bg-[#E84227] px-4 py-3 text-center text-sm font-semibold text-[#FFFDF5] shadow-[4px_4px_0_#071333]">
            {errorMsg}
          </div>
        )}

        <main>
          {phase === "intake" &&
            (intakeMode === "guided" ? (
              <GuidedPromptFlow
                onSubmit={handleIntakeSubmit}
                onSwitchToFull={() => {
                  setIntakeMode("full");
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              />
            ) : (
              <div>
                <div className="mx-auto flex max-w-3xl justify-end pt-5">
                  <button
                    type="button"
                    onClick={() => {
                      setIntakeMode("guided");
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="aisle-plaque px-3.5 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider transition hover:bg-[#FFD000]"
                  >
                    ← Back to Aisle Guide
                  </button>
                </div>
                <IntakeForm onSubmit={handleIntakeSubmit} />
              </div>
            ))}

          {phase === "tuning" && (
            <div className="flex min-h-[64vh] flex-col items-center justify-center py-10 text-center">
              {/* Chunky 1999 CRT Monitor Bezel */}
              <div className="crt-monitor-box w-full max-w-lg rounded-[8px] p-4 shadow-[8px_8px_0_#071333]">
                <div className="rounded-[6px] border-4 border-[#131526] bg-[#0D3399] px-6 py-9 text-left shadow-[inset_0_0_40px_rgba(0,0,0,0.45)]">
                  <div className="mb-6 flex items-center justify-between font-mono text-xs font-bold tracking-[0.2em] text-[#FFFDF5]">
                    <span>▶ PLAY &nbsp; SP</span>
                    <span className="text-[#FFD000]">00:01:42</span>
                  </div>
                  <div className="relative mb-6 h-3 w-full overflow-hidden rounded-[2px] border-2 border-[#09173D] bg-[#071A52]">
                    <div className="animate-scan h-full w-2/3 bg-[#FFD000]" />
                  </div>
                  <p className="store-sign-text text-center text-3xl text-[#FFFDF5] sm:text-4xl">
                    Checking the <span className="text-[#FFD000]">shelves</span>…
                  </p>
                  <p className="mt-3 text-center font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#FFE899]">
                    {TUNING_MESSAGES[tuningIdx]}
                  </p>
                </div>
                <div className="mt-2 flex items-center justify-between px-1 font-mono text-[9px] uppercase tracking-widest text-[#C7CCF5]">
                  <span>TRINITRON • IN-STORE TV</span>
                  <span className="h-2 w-2 rounded-full bg-[#4ADE80]" />
                </div>
              </div>
            </div>
          )}

          {phase === "reveal" && result && (
            <SinglePickReveal
              result={result}
              swapUsed={swapUsed}
              lockedIn={lockedIn}
              onLockIn={() => setLockedIn(true)}
              onOpenSwapModal={() => setSwapModalOpen(true)}
              onResetNight={handleResetNight}
            />
          )}
        </main>
      </div>

      <EngineInfoModal open={infoOpen} onClose={() => setInfoOpen(false)} />

      {result && (
        <AlreadySeenModal
          open={swapModalOpen}
          movie={result.movie}
          onClose={() => setSwapModalOpen(false)}
          onSubmitSwap={handleSwapSubmit}
          submitting={swapping}
        />
      )}
    </div>
  );
}
