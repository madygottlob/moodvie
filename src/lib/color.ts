import type { ColorGradingTag, LabColor } from "@/types/movie";

/**
 * Convert #RRGGBB hex string into perceptual CIELAB [L, a, b] (D65 illuminant).
 */
export function hexToLab(hex: string): LabColor {
  const h = hex.replace("#", "");
  const r = parseInt(h.slice(0, 2), 16) / 255;
  const g = parseInt(h.slice(2, 4), 16) / 255;
  const b = parseInt(h.slice(4, 6), 16) / 255;

  const invGamma = (c: number) =>
    c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);

  const rl = invGamma(r);
  const gl = invGamma(g);
  const bl = invGamma(b);

  const x = (rl * 0.4124564 + gl * 0.3575761 + bl * 0.1804375) / 0.95047;
  const y = (rl * 0.2126729 + gl * 0.7151522 + bl * 0.072175) / 1.0;
  const z = (rl * 0.0193339 + gl * 0.119192 + bl * 0.9503041) / 1.08883;

  const delta = 6 / 29;
  const f = (t: number) =>
    t > delta ** 3 ? Math.cbrt(t) : t / (3 * delta ** 2) + 4 / 29;

  const fx = f(x);
  const fy = f(y);
  const fz = f(z);

  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

function deltaE(a: LabColor, b: LabColor): number {
  const dL = a[0] - b[0];
  const da = a[1] - b[1];
  const db = a[2] - b[2];
  return Math.sqrt(dL * dL + da * da + db * db);
}

/**
 * Symmetric Chamfer similarity between two 5-color CIELAB palettes in [0, 1].
 * Captures perceptual similarity between two films' actual color grades.
 */
export function computePaletteSimilarity(
  paletteA: LabColor[],
  paletteB: LabColor[]
): number {
  if (!paletteA.length || !paletteB.length) return 0;

  const avgMinDist = (src: LabColor[], dst: LabColor[]) => {
    let sum = 0;
    for (const c of src) {
      let min = Infinity;
      for (const d of dst) {
        const dist = deltaE(c, d);
        if (dist < min) min = dist;
      }
      sum += min;
    }
    return sum / src.length;
  };

  const symmetricDist =
    0.5 * (avgMinDist(paletteA, paletteB) + avgMinDist(paletteB, paletteA));

  // Typical identical-grade distance is 5-18; wildly different palettes exceed 60.
  const sim = Math.exp(-symmetricDist / 38);
  return Math.max(0, Math.min(1, sim));
}

export const COLOR_GRADING_META: Record<
  ColorGradingTag,
  { label: string; description: string; swatch: [string, string, string, string, string] }
> = {
  "neon-nocturne": {
    label: "Neon Nocturne",
    description: "Glowing magenta, cyan & wet midnight asphalt",
    swatch: ["#0B0D18", "#1E3A5C", "#E04A7A", "#3BB8D9", "#F5D042"],
  },
  "golden-warmth": {
    label: "Golden Warmth",
    description: "Candlelit amber, honey dusk & autumn nostalgia",
    swatch: ["#241812", "#6E351C", "#B86E2E", "#E3A84F", "#F5E9D3"],
  },
  "pastel-symmetry": {
    label: "Pastel Symmetry",
    description: "Candy pinks, soft sky blues & storybook balance",
    swatch: ["#2A1D38", "#8B69B8", "#E68AA8", "#9ED4E0", "#F7E5C8"],
  },
  "bleak-desaturated": {
    label: "Bleak Desaturated",
    description: "Overcast slate, misty rain & wintry restraint",
    swatch: ["#0E1419", "#344654", "#6B7C88", "#9EA7AD", "#E0E4E6"],
  },
  "lush-emerald-crimson": {
    label: "Emerald & Crimson",
    description: "Deep jewel greens, velvet reds & opulent shadow",
    swatch: ["#0D1812", "#1F5E4D", "#8F1D21", "#D9A43B", "#ECE3D0"],
  },
  "high-contrast-noir": {
    label: "High-Contrast Noir",
    description: "Silver monochrome, razor shadows & crisp whites",
    swatch: ["#08080A", "#262629", "#59595E", "#A6A6AB", "#F2F2F5"],
  },
  "sun-bleached": {
    label: "Sun-Bleached",
    description: "Faded 35mm summer daylight, dust & linen warmth",
    swatch: ["#1C241E", "#4F6B42", "#9E9B6E", "#D9B06C", "#F4EFE4"],
  },
  "teal-amber": {
    label: "Teal & Amber",
    description: "Deep oceanic blues contrasting warm skin & lamps",
    swatch: ["#0C171E", "#1B4A59", "#3B9EA8", "#D96B27", "#F2A65A"],
  },
};
