"use client";

import type { ReactNode } from "react";

interface BlockbusterGondolaProps {
  aisleTitle: string;
  secondarySign?: string;
  stickerText?: string;
  progressStep?: number;
  children: ReactNode;
  className?: string;
}

export function BlockbusterGondola({
  aisleTitle,
  secondarySign,
  stickerText,
  progressStep,
  children,
  className = "",
}: BlockbusterGondolaProps) {
  return (
    <div className={`relative ${className}`}>
      {/* Rigid cream/white plastic topper signs perched ABOVE the black gondola (like the store photo!) */}
      <div className="relative z-10 flex flex-wrap items-end justify-between gap-2 px-2 sm:px-3">
        <div className="flex flex-wrap items-end gap-2">
          <div className="rounded-t-[4px] border-[2.5px] border-b-0 border-[#09173D] bg-[#F7F3E6] px-4 py-1.5 shadow-[3px_-1px_0_rgba(7,19,51,0.45)] sm:px-5">
            <span className="store-sign-text block text-lg leading-none text-[#0E2E85] sm:text-2xl">
              {aisleTitle}
            </span>
          </div>
          {secondarySign && (
            <div className="hidden rounded-t-[4px] border-[2px] border-b-0 border-[#09173D] bg-[#EFE9D8] px-3 py-1 opacity-95 shadow-[2px_-1px_0_rgba(7,19,51,0.35)] sm:block">
              <span className="store-sign-text block text-sm leading-none text-[#1D3E99]">
                {secondarySign}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2.5 pb-1.5">
          {typeof progressStep === "number" && (
            <div
              className="flex items-center gap-1 rounded-[3px] border-2 border-[#09173D] bg-[#F7F3E6] px-2 py-1 shadow-[2px_2px_0_rgba(7,19,51,0.45)]"
              aria-label={`Aisle ${progressStep} of 5`}
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <span
                  key={n}
                  className={`h-2.5 w-4 rounded-[2px] border border-[#09173D] ${
                    n <= progressStep ? "bg-[#FFD000]" : "bg-[#E2DAC4]"
                  }`}
                />
              ))}
            </div>
          )}
          {stickerText && (
            <span className="price-sticker -rotate-6 rounded-full px-3 py-1 font-mono text-[9px] font-extrabold uppercase tracking-wider sm:text-[10px]">
              {stickerText}
            </span>
          )}
        </div>
      </div>

      {/* Main matte-black wooden Blockbuster shelving gondola */}
      <div className="blockbuster-gondola flex overflow-hidden">
        <div className="min-w-0 flex-1">{children}</div>

        {/* Chunky cream horizontal-slatted end-cap panel (direct match to reference photo!) */}
        <div
          className="slatwall-trim hidden w-9 shrink-0 border-l-[3px] border-[#090807] sm:block md:w-11"
          aria-hidden="true"
        />
      </div>

      {/* Grounded matte-black gondola kickplate base */}
      <div className="mx-1 h-2.5 rounded-b-[2px] bg-[#090807] shadow-[0_8px_16px_rgba(4,10,24,0.65)]" aria-hidden="true" />
    </div>
  );
}

export interface HoverTapeReadout {
  title: string;
  subtitle?: string;
}

interface VhsShelfRowProps {
  label?: string;
  rightLabel?: string;
  hoverReadout?: HoverTapeReadout | null;
  children: ReactNode;
  fillerCount?: number;
  shelfSize?: "tall" | "compact";
  className?: string;
}

interface FillerSpec {
  bg: string;
  stripe: string;
  stripe2: string;
  tallH: number;
  compactH: number;
  width: string;
  tilt: string;
}

const LEFT_FILLERS: FillerSpec[] = [
  { bg: "#2B4635", stripe: "#C8A14B", stripe2: "#16261C", tallH: 226, compactH: 192, width: "w-[30px]", tilt: "-rotate-[0.6deg]" },
  { bg: "#5B1F24", stripe: "#E2C391", stripe2: "#381014", tallH: 242, compactH: 204, width: "w-[34px]", tilt: "rotate-[0deg]" },
  { bg: "#1B314C", stripe: "#D96B27", stripe2: "#101E30", tallH: 218, compactH: 186, width: "w-[28px]", tilt: "rotate-[0.7deg]" },
  { bg: "#6B4E22", stripe: "#F0DFB6", stripe2: "#422F12", tallH: 234, compactH: 198, width: "w-[32px]", tilt: "-rotate-[0.4deg]" },
];

const RIGHT_FILLERS: FillerSpec[] = [
  { bg: "#3E2747", stripe: "#D99AA5", stripe2: "#24162A", tallH: 230, compactH: 194, width: "w-[32px]", tilt: "rotate-[0.6deg]" },
  { bg: "#1E424A", stripe: "#C8D5B9", stripe2: "#10272C", tallH: 240, compactH: 202, width: "w-[34px]", tilt: "-rotate-[0.5deg]" },
  { bg: "#2A2623", stripe: "#C44536", stripe2: "#171412", tallH: 220, compactH: 188, width: "w-[30px]", tilt: "rotate-[0deg]" },
  { bg: "#6E321D", stripe: "#F2C14E", stripe2: "#451D10", tallH: 236, compactH: 200, width: "w-[32px]", tilt: "rotate-[0.7deg]" },
];

function FillerTape({ spec, shelfSize }: { spec: FillerSpec; shelfSize: "tall" | "compact" }) {
  const heightPx = shelfSize === "tall" ? spec.tallH : spec.compactH;
  return (
    <div
      className={`vhs-filler-tape relative flex shrink-0 flex-col justify-between overflow-hidden rounded-t-[2px] opacity-75 brightness-[0.72] ${spec.width} ${spec.tilt}`}
      style={{ height: `${heightPx}px`, backgroundColor: spec.bg }}
      aria-hidden="true"
    >
      {/* Molded black plastic cassette top lip */}
      <div className="vhs-top-lip w-full shrink-0" />
      {/* Retro VHS top stripes */}
      <div className="w-full shrink-0 px-1 pt-1.5">
        <div className="h-[5px] w-full" style={{ backgroundColor: spec.stripe }} />
        <div className="mt-[2px] h-[2px] w-full" style={{ backgroundColor: spec.stripe2 }} />
      </div>
      {/* Placeholder vertical spine title bars */}
      <div className="flex flex-1 flex-col items-center justify-center gap-1.5 py-2 opacity-30">
        <span className="h-14 w-[4px] rounded-[1px] bg-[#F5F0E1]" />
        <span className="h-6 w-[2px] rounded-[1px] bg-[#F5F0E1]" />
      </div>
      {/* Tiny weathered off-white rental sticker + bottom plastic lip */}
      <div className="mt-auto">
        <div className="mx-[3px] mb-1.5 flex h-6 flex-col items-center justify-center gap-[2px] rounded-[1px] bg-[#E8E2CE]/80">
          <span className="h-[2px] w-4 bg-[#09173D]/60" />
          <span className="h-[3px] w-3.5 bg-[#09173D]/45" />
        </div>
        <div className="h-[4px] w-full bg-[#090807]" />
      </div>
    </div>
  );
}

export function VhsShelfRow({
  label,
  rightLabel,
  hoverReadout,
  children,
  fillerCount = 3,
  shelfSize = "compact",
  className = "",
}: VhsShelfRowProps) {
  const leftFillers = LEFT_FILLERS.slice(Math.max(0, LEFT_FILLERS.length - fillerCount));
  const rightFillers = RIGHT_FILLERS.slice(0, fillerCount);

  return (
    <div className={`overflow-hidden border-x-[2px] border-t-[2px] border-[#090807] ${className}`}>
      {/* Deep dark recessed retail shelf bay */}
      <div className="shelf-interior flex items-end justify-center overflow-x-auto px-2 pb-0 pt-8 sm:px-3 sm:pt-9">
        {/* Realistic dark overhang shadow cast from the shelf above */}
        <div
          className="vhs-shelf-shadow-mask pointer-events-none absolute inset-x-0 top-0 z-10 h-12"
          aria-hidden="true"
        />

        <div className="relative z-10 flex items-end justify-center gap-[4px]">
          {fillerCount > 0 && (
            <div className="hidden shrink-0 items-end gap-[3px] pr-[2px] md:flex" aria-hidden="true">
              {leftFillers.map((spec, idx) => (
                <FillerTape key={`l-${idx}`} spec={spec} shelfSize={shelfSize} />
              ))}
            </div>
          )}

          {/* Center selectable VHS tapes packed upright side-by-side */}
          <div className="flex shrink-0 items-end gap-[4px] sm:gap-[5px]">{children}</div>

          {fillerCount > 0 && (
            <div className="hidden shrink-0 items-end gap-[3px] pl-[2px] md:flex" aria-hidden="true">
              {rightFillers.map((spec, idx) => (
                <FillerTape key={`r-${idx}`} spec={spec} shelfSize={shelfSize} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Thick matte-black physical shelf plank with embedded Blockbuster price-channel rail */}
      <div className="shelf-ledge flex min-h-[28px] items-center justify-between gap-2 px-3 py-1.5">
        {hoverReadout ? (
          <p className="truncate font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#FFD000]">
            <span>{hoverReadout.title}</span>
            {hoverReadout.subtitle && (
              <span className="font-medium normal-case tracking-normal text-[#F5F0E1]">
                {" "}
                — {hoverReadout.subtitle}
              </span>
            )}
          </p>
        ) : (
          <span className="truncate font-mono text-[9.5px] font-bold uppercase tracking-[0.16em] text-[#FFD000]">
            {label ?? "SHELF • CLICK A TAPE TO PULL"}
          </span>
        )}
        {rightLabel && !hoverReadout && (
          <span className="shrink-0 font-mono text-[9.5px] font-bold uppercase tracking-[0.14em] text-[#F5F0E1]/80">
            {rightLabel}
          </span>
        )}
      </div>
    </div>
  );
}

interface VhsSpineProps {
  title: string;
  subtitle?: string;
  topLabel?: string;
  bottomLabel?: string;
  bandClassName?: string;
  paletteSwatches?: string[];
  icon?: ReactNode;
  active: boolean;
  onClick: () => void;
  onHoverChange?: (hovered: boolean) => void;
  size?: "tall" | "compact";
  className?: string;
}

export function VhsSpine({
  title,
  subtitle,
  topLabel = "VHS",
  bottomLabel = "HI-FI",
  bandClassName = "bg-[#0E2E85] text-[#FFD000]",
  paletteSwatches,
  icon,
  active,
  onClick,
  onHoverChange,
  size = "compact",
  className = "",
}: VhsSpineProps) {
  const isTall = size === "tall";
  const sleeveColorClass =
    paletteSwatches && paletteSwatches.length > 0
      ? "bg-[#1B1F2A] text-[#FFFDF5]"
      : bandClassName;

  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={() => onHoverChange?.(true)}
      onMouseLeave={() => onHoverChange?.(false)}
      onFocus={() => onHoverChange?.(true)}
      onBlur={() => onHoverChange?.(false)}
      aria-pressed={active}
      title={subtitle ? `${title} — ${subtitle}` : title}
      className={`vhs-tape-spine relative flex shrink-0 flex-col justify-between overflow-hidden rounded-t-[2px] text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD000] ${sleeveColorClass} ${
        active ? "vhs-tape-pulled" : ""
      } ${
        isTall
          ? "h-[236px] w-[72px] sm:h-[254px] sm:w-[80px] md:w-[86px]"
          : "h-[200px] w-[54px] sm:h-[214px] sm:w-[62px] md:w-[68px]"
      } ${className}`}
    >
      {/* Subtle glossy diagonal plastic slipcase sheen */}
      <div className="vhs-sheen pointer-events-none absolute inset-0 z-10" aria-hidden="true" />

      {/* Molded black plastic cassette top lip */}
      <div className="vhs-top-lip relative z-20 w-full shrink-0" aria-hidden="true" />

      {/* Upper Spine Cap (5-color palette swatch strip OR retro VHS header band) */}
      {paletteSwatches && paletteSwatches.length > 0 ? (
        <div className="relative z-20 w-full shrink-0 border-b-2 border-black/70">
          <div className="flex h-6 w-full">
            {paletteSwatches.map((hex, idx) => (
              <span key={idx} className="flex-1" style={{ backgroundColor: hex }} />
            ))}
          </div>
          {active && (
            <span className="absolute inset-x-0.5 top-0.5 rounded-[2px] border border-[#09173D] bg-[#E84227] px-1 py-[1px] text-center font-mono text-[8px] font-extrabold uppercase leading-none text-[#FFFDF5]">
              ✓ PULLED
            </span>
          )}
        </div>
      ) : (
        <div className="relative z-20 w-full shrink-0 px-1 pt-1.5">
          {active ? (
            <div className="rounded-[2px] border border-[#09173D] bg-[#E84227] px-1 py-1 text-center font-mono text-[8px] font-extrabold uppercase leading-none tracking-[0.06em] text-[#FFFDF5] shadow-[0_1px_0_rgba(0,0,0,0.5)]">
              ✓ PULLED
            </div>
          ) : (
            <div className="border-y border-current/40 bg-black/20 px-0.5 py-[2px] text-center font-mono text-[7.5px] font-extrabold uppercase leading-none tracking-[0.08em]">
              <span className="block truncate">{topLabel}</span>
            </div>
          )}
          {/* Twin 1990s retro cardboard spine stripes */}
          <div className="mt-1 h-[2px] w-full bg-current/35" aria-hidden="true" />
          <div className="mt-[2px] h-[1px] w-full bg-current/20" aria-hidden="true" />
        </div>
      )}

      {/* Center Vertical VHS Spine Face */}
      <div className="relative z-20 flex min-h-0 flex-1 flex-col items-center justify-center gap-1 overflow-hidden px-1 py-2">
        {icon && isTall && (
          <div
            className={`mb-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-[2px] border border-current/45 ${
              active ? "bg-[#09173D] text-[#FFD000]" : "bg-black/20 text-current"
            }`}
          >
            {icon}
          </div>
        )}
        <div className="flex min-h-0 flex-1 items-center justify-center gap-[3px] overflow-hidden">
          <span
            className={`store-sign-text vhs-spine-title block overflow-hidden text-center leading-[0.98] drop-shadow-[0_1px_1px_rgba(0,0,0,0.4)] ${
              isTall
                ? "max-h-[144px] text-[18px] sm:text-[20px]"
                : "max-h-[132px] text-[12.5px] sm:text-[13.5px]"
            }`}
          >
            {title}
          </span>
          {isTall && subtitle && (
            <span className="vhs-spine-title hidden max-h-[132px] truncate text-[9px] font-medium opacity-80 sm:block">
              {subtitle}
            </span>
          )}
        </div>
      </div>

      {/* Bottom Rental Barcode Sticker + Black Plastic Bottom Clamshell Lip */}
      <div className="relative z-20 mt-auto shrink-0">
        <div
          className={`mx-[3px] mb-1.5 flex flex-col items-center justify-center gap-[2px] rounded-[1px] border border-[#09173D]/70 px-1 py-1 text-[#09173D] shadow-[0_1px_0_rgba(0,0,0,0.35)] ${
            active ? "bg-[#FFD000]" : "bg-[#F6F1DF]"
          }`}
        >
          <span className="flex h-2 items-stretch gap-[1px]" aria-hidden="true">
            {[2, 1, 1, 2, 1, 2, 1, 1].map((w, i) => (
              <span key={i} className="bg-[#09173D]" style={{ width: `${w}px` }} />
            ))}
          </span>
          <span className="max-w-full truncate font-mono text-[7px] font-extrabold uppercase leading-none tracking-[0.06em]">
            {bottomLabel}
          </span>
        </div>
        <div className="h-[4px] w-full bg-[#090807]" aria-hidden="true" />
      </div>
    </button>
  );
}
