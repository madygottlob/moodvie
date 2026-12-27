import type { WatchAvailability, WatchPlatform } from "@/types/movie";

const enc = encodeURIComponent;

type PlatformKey =
  | "max"
  | "criterion"
  | "kanopy"
  | "disney"
  | "hulu"
  | "peacock"
  | "paramount"
  | "netflix"
  | "appletvplus"
  | "mubi"
  | "shudder"
  | "prime"
  | "appletv"
  | "youtube"
  | "fandango";

const PLATFORM_META: Record<
  PlatformKey,
  { name: string; color: string; url: (title: string) => string; note?: string }
> = {
  max: {
    name: "Max",
    color: "#002BE7",
    url: (t) => `https://play.max.com/search?q=${enc(t)}`,
  },
  criterion: {
    name: "The Criterion Channel",
    color: "#1B1B1B",
    url: (t) => `https://www.criterionchannel.com/search?q=${enc(t)}`,
  },
  kanopy: {
    name: "Kanopy",
    color: "#00807A",
    url: (t) => `https://www.kanopy.com/en/search?query=${enc(t)}`,
    note: "Free w/ library card",
  },
  disney: {
    name: "Disney+",
    color: "#0E46A3",
    url: (t) => `https://www.disneyplus.com/search?q=${enc(t)}`,
  },
  hulu: {
    name: "Hulu",
    color: "#15803D",
    url: (t) => `https://www.hulu.com/search?q=${enc(t)}`,
  },
  peacock: {
    name: "Peacock",
    color: "#1E1B4B",
    url: (t) => `https://www.peacocktv.com/search?q=${enc(t)}`,
  },
  paramount: {
    name: "Paramount+",
    color: "#0064FF",
    url: (t) => `https://www.paramountplus.com/search/?q=${enc(t)}`,
  },
  netflix: {
    name: "Netflix",
    color: "#B91C1C",
    url: (t) => `https://www.netflix.com/search?q=${enc(t)}`,
  },
  appletvplus: {
    name: "Apple TV+",
    color: "#111827",
    url: (t) => `https://tv.apple.com/us/search?term=${enc(t)}`,
  },
  mubi: {
    name: "MUBI",
    color: "#2E1065",
    url: (t) => `https://mubi.com/en/search?query=${enc(t)}`,
  },
  shudder: {
    name: "Shudder",
    color: "#7F1D1D",
    url: (t) => `https://www.shudder.com/search?q=${enc(t)}`,
  },
  prime: {
    name: "Prime Video",
    color: "#0073B1",
    url: (t) => `https://www.amazon.com/s?k=${enc(t)}&i=instant-video`,
  },
  appletv: {
    name: "Apple TV",
    color: "#111827",
    url: (t) => `https://tv.apple.com/us/search?term=${enc(t)}`,
  },
  youtube: {
    name: "YouTube Movies",
    color: "#C81E1E",
    url: (t) => `https://www.youtube.com/results?search_query=${enc(t + " full movie")}`,
  },
  fandango: {
    name: "Fandango at Home",
    color: "#E85D04",
    url: (t) => `https://www.vudu.com/content/movies/search?searchString=${enc(t)}`,
  },
};

// Curated US subscription streaming homes by movie ID
const CURATED_STREAM_MAP: Record<string, PlatformKey[]> = {
  // Studio Ghibli → Max
  "spirited-away-2001": ["max"],
  "kikis-delivery-service-1989": ["max"],
  "my-neighbor-totoro-1988": ["max"],
  "howls-moving-castle-2004": ["max"],
  "princess-mononoke-1997": ["max"],

  // Pixar → Disney+
  "ratatouille-2007": ["disney"],
  "wall-e-2008": ["disney"],
  "soul-2020": ["disney"],

  // Apple TV+ Original
  "wolfwalkers-2020": ["appletvplus"],

  // Criterion / Wong Kar-wai / Classic World Cinema
  "in-the-mood-for-love-2000": ["criterion", "kanopy", "max"],
  "chungking-express-1994": ["criterion", "kanopy", "max"],
  "fallen-angels-1995": ["criterion", "kanopy"],
  "paris-texas-1984": ["criterion", "kanopy"],
  "perfect-days-2023": ["hulu", "criterion"],
  "portrait-of-a-lady-on-fire-2019": ["criterion", "hulu", "kanopy"],
  "memories-of-murder-2003": ["criterion", "kanopy"],
  "high-and-low-1963": ["criterion", "kanopy", "max"],
  "yi-yi-2000": ["criterion", "kanopy"],
  "stalker-1979": ["criterion", "kanopy", "max"],
  "la-haine-1995": ["criterion", "kanopy"],
  "tampopo-1985": ["criterion", "kanopy", "max"],
  "playtime-1967": ["criterion", "kanopy"],
  "drive-my-car-2021": ["max", "criterion"],
  "the-worst-person-in-the-world-2021": ["hulu", "mubi", "kanopy"],
  "la-chimera-2023": ["hulu", "mubi"],
  "close-2022": ["mubi", "kanopy"],
  "decision-to-leave-2022": ["mubi", "kanopy"],
  "anatomy-of-a-fall-2023": ["hulu", "kanopy"],
  "aftersun-2022": ["mubi", "kanopy", "max"],
  "mulholland-drive-2001": ["criterion", "kanopy"],
  "twin-peaks-fire-walk-with-me-1992": ["criterion", "max"],
  "night-of-the-hunter-1955": ["criterion", "kanopy"],
  "sunset-boulevard-1950": ["paramount", "kanopy"],
  "the-apartment-1960": ["kanopy", "prime"],
  "12-angry-men-1957": ["kanopy", "prime"],
  "rear-window-1954": ["peacock", "prime"],
  "cinema-paradiso-1988": ["kanopy", "mubi"],
  "city-of-god-2002": ["paramount", "kanopy"],
  "amelie-2001": ["prime", "kanopy"],
  "perfect-blue-1997": ["shudder", "kanopy"],
  "oldboy-2003": ["netflix", "kanopy"],
  "the-handmaiden-2016": ["prime"],
  "akira-1988": ["hulu", "crunchyroll" as PlatformKey].filter((k) => k in PLATFORM_META) as PlatformKey[],
  "the-fall-2006": ["mubi", "kanopy"],

  // A24 → Max / Kanopy / Paramount+
  "past-lives-2023": ["paramount", "kanopy"],
  "moonlight-2016": ["max", "kanopy"],
  "the-florida-project-2017": ["max", "kanopy"],
  "the-lighthouse-2019": ["max", "kanopy"],
  "midsommar-2019": ["max", "kanopy"],
  "hereditary-2018": ["max", "kanopy"],
  "uncut-gems-2019": ["max", "kanopy"],
  "good-time-2017": ["max", "kanopy"],
  "ex-machina-2014": ["max", "kanopy"],
  "under-the-skin-2013": ["max", "kanopy"],
  "everything-everywhere-all-at-once-2022": ["max", "kanopy"],
  "minari-2020": ["max", "kanopy"],
  "marcel-the-shell-with-shoes-on-2021": ["max", "kanopy"],
  "lady-bird-2017": ["max", "kanopy"],

  // Major Studio Hits & Classics
  "parasite-2019": ["hulu", "max", "kanopy"],
  "palm-springs-2020": ["hulu"],
  "the-grand-budapest-hotel-2014": ["hulu"],
  "fantastic-mr-fox-2009": ["hulu", "disney"],
  "little-miss-sunshine-2006": ["hulu"],
  "moonrise-kingdom-2012": ["peacock", "kanopy"],
  "the-royal-tenenbaums-2001": ["hulu"],
  "the-holdovers-2023": ["peacock", "prime"],
  "tar-2022": ["peacock", "prime"],
  "get-out-2017": ["peacock"],
  "nope-2022": ["peacock"],
  "the-thing-1982": ["peacock", "shudder"],
  "the-big-lebowski-1998": ["peacock"],
  "hot-fuzz-2007": ["peacock"],
  "scott-pilgrim-vs-the-world-2010": ["peacock", "netflix"],
  "dune-part-two-2024": ["max"],
  "interstellar-2014": ["paramount", "prime"],
  "blade-runner-2049-2017": ["max", "prime"],
  "blade-runner-1982": ["max"],
  "the-matrix-1999": ["max"],
  "mad-max-fury-road-2015": ["max"],
  "inception-2010": ["max", "prime"],
  "the-prestige-2006": ["hulu", "max"],
  "prisoners-2013": ["max", "hulu"],
  "zodiac-2007": ["paramount", "prime"],
  "se7en-1995": ["max", "hulu"],
  "goodfellas-1990": ["max"],
  "the-godfather-1972": ["paramount"],
  "no-country-for-old-men-2007": ["paramount", "prime"],
  "there-will-be-blood-2007": ["paramount", "kanopy"],
  "shutter-island-2010": ["paramount", "prime"],
  "the-truman-show-1998": ["paramount", "prime"],
  "almost-famous-2000": ["paramount", "prime"],
  "arrival-2016": ["paramount", "prime"],
  "annihilation-2018": ["paramount", "prime"],
  "the-shawshank-redemption-1994": ["max", "prime"],
  "her-2013": ["max", "kanopy"],
  "before-sunrise-1995": ["criterion", "max"],
  "eternal-sunshine-2004": ["peacock", "prime"],
  "lost-in-translation-2003": ["prime", "peacock"],
  "call-me-by-your-name-2017": ["netflix", "hulu"],
  "la-la-land-2016": ["netflix", "prime"],
  "whiplash-2014": ["netflix", "hulu"],
  "knives-out-2019": ["prime"],
  "game-night-2018": ["max", "hulu"],
  "superbad-2007": ["netflix", "hulu"],
  "dazed-and-confused-1993": ["peacock", "criterion"],
  "sing-street-2016": ["prime", "kanopy"],
  "chef-2014": ["hulu", "prime"],
  "little-women-2019": ["hulu", "prime"],
  "the-secret-life-of-walter-mitty-2013": ["hulu", "disney"],
  "drive-2011": ["prime", "hulu"],
  "sicario-2015": ["prime", "hulu"],
  "it-follows-2014": ["netflix", "shudder"],
  "gone-girl-2014": ["hulu", "max"],
  "nightcrawler-2014": ["prime", "kanopy"],
  "the-social-network-2010": ["netflix", "hulu"],
  "heat-1995": ["hulu", "prime"],
  "collateral-2004": ["paramount", "prime"],
  "pulp-fiction-1994": ["paramount", "max"],
  "children-of-men-2006": ["peacock", "prime"],
  "good-will-hunting-1997": ["max", "hulu"],
  "dead-poets-society-1989": ["hulu", "disney"],
  "manchester-by-the-sea-2016": ["prime", "kanopy"],
  "the-tree-of-life-2011": ["hulu", "disney"],
  "nomadland-2020": ["hulu"],
  "frances-ha-2012": ["criterion", "kanopy"],
  "synecdoche-new-york-2008": ["kanopy", "prime"],
  "inside-llewyn-davis-2013": ["paramount", "kanopy"],
  "sound-of-metal-2019": ["prime"],
  "columbus-2017": ["kanopy", "prime"],
  "baby-driver-2017": ["netflix", "hulu"],
  "the-nice-guys-2016": ["hulu", "max"],
  "oceans-eleven-2001": ["max", "prime"],
  "catch-me-if-you-can-2002": ["paramount", "prime"],
  "magnolia-1999": ["max", "prime"],
  "phantom-thread-2017": ["peacock", "prime"],
  "in-bruges-2008": ["peacock", "prime"],
  "the-banshees-of-inisherin-2022": ["hulu", "max"],
  "the-silence-of-the-lambs-1991": ["prime", "max"],
  "coherence-2013": ["prime", "hulu"],
  "primer-2004": ["prime", "kanopy"],
  "amadeus-1984": ["max", "prime"],
  "spider-verse-2018": ["netflix", "hulu"],
  "your-name-2016": ["hulu", "prime"],
};

function makePlatform(key: PlatformKey, type: "stream" | "rent" | "buy", title: string): WatchPlatform {
  const meta = PLATFORM_META[key];
  return {
    name: meta.name,
    type,
    url: meta.url(title),
    badgeColor: meta.color,
    note: meta.note,
  };
}

function getCuratedAvailability(movieId: string, title: string): WatchAvailability {
  const streamKeys = CURATED_STREAM_MAP[movieId] ?? ["kanopy", "prime"];
  return {
    source: "curated",
    region: "US",
    stream: streamKeys.map((k) => makePlatform(k, "stream", title)),
    rent: [
      makePlatform("appletv", "rent", title),
      makePlatform("prime", "rent", title),
      makePlatform("youtube", "rent", title),
      makePlatform("fandango", "rent", title),
    ],
    buy: [
      makePlatform("appletv", "buy", title),
      makePlatform("prime", "buy", title),
      makePlatform("fandango", "buy", title),
    ],
    justWatchUrl: `https://www.justwatch.com/us/search?q=${enc(title)}`,
  };
}

const tmdbCache = new Map<string, WatchAvailability>();

function colorForProviderName(name: string): string {
  const low = name.toLowerCase();
  if (low.includes("max")) return "#002BE7";
  if (low.includes("netflix")) return "#B91C1C";
  if (low.includes("hulu")) return "#15803D";
  if (low.includes("disney")) return "#0E46A3";
  if (low.includes("criterion")) return "#1B1B1B";
  if (low.includes("kanopy")) return "#00807A";
  if (low.includes("peacock")) return "#1E1B4B";
  if (low.includes("paramount")) return "#0064FF";
  if (low.includes("amazon") || low.includes("prime")) return "#0073B1";
  if (low.includes("apple")) return "#111827";
  if (low.includes("youtube")) return "#C81E1E";
  if (low.includes("vudu") || low.includes("fandango")) return "#E85D04";
  if (low.includes("mubi")) return "#2E1065";
  if (low.includes("shudder")) return "#7F1D1D";
  return "#0E2E85";
}

function searchUrlForProvider(name: string, title: string): string {
  const low = name.toLowerCase();
  if (low.includes("max")) return PLATFORM_META.max.url(title);
  if (low.includes("netflix")) return PLATFORM_META.netflix.url(title);
  if (low.includes("hulu")) return PLATFORM_META.hulu.url(title);
  if (low.includes("disney")) return PLATFORM_META.disney.url(title);
  if (low.includes("criterion")) return PLATFORM_META.criterion.url(title);
  if (low.includes("kanopy")) return PLATFORM_META.kanopy.url(title);
  if (low.includes("peacock")) return PLATFORM_META.peacock.url(title);
  if (low.includes("paramount")) return PLATFORM_META.paramount.url(title);
  if (low.includes("amazon") || low.includes("prime")) return PLATFORM_META.prime.url(title);
  if (low.includes("apple")) return PLATFORM_META.appletv.url(title);
  if (low.includes("youtube")) return PLATFORM_META.youtube.url(title);
  if (low.includes("vudu") || low.includes("fandango")) return PLATFORM_META.fandango.url(title);
  if (low.includes("mubi")) return PLATFORM_META.mubi.url(title);
  if (low.includes("shudder")) return PLATFORM_META.shudder.url(title);
  return `https://www.justwatch.com/us/search?q=${enc(title)}`;
}

export async function getWatchAvailability(
  movieId: string,
  title: string,
  year: number
): Promise<WatchAvailability> {
  const apiKey = process.env.TMDB_API_KEY;
  if (!apiKey) {
    return getCuratedAvailability(movieId, title);
  }

  const cached = tmdbCache.get(movieId);
  if (cached) return cached;

  try {
    const searchRes = await fetch(
      `https://api.themoviedb.org/3/search/movie?api_key=${enc(apiKey)}&query=${enc(title)}&year=${year}`,
      { next: { revalidate: 86400 } }
    );
    if (!searchRes.ok) return getCuratedAvailability(movieId, title);
    const searchData = (await searchRes.json()) as {
      results?: Array<{ id: number }>;
    };
    const tmdbId = searchData.results?.[0]?.id;
    if (!tmdbId) return getCuratedAvailability(movieId, title);

    const provRes = await fetch(
      `https://api.themoviedb.org/3/movie/${tmdbId}/watch/providers?api_key=${enc(apiKey)}`,
      { next: { revalidate: 86400 } }
    );
    if (!provRes.ok) return getCuratedAvailability(movieId, title);
    const provData = (await provRes.json()) as {
      results?: {
        US?: {
          link?: string;
          flatrate?: Array<{ provider_name: string }>;
          rent?: Array<{ provider_name: string }>;
          buy?: Array<{ provider_name: string }>;
        };
      };
    };
    const us = provData.results?.US;
    if (!us) return getCuratedAvailability(movieId, title);

    const mapList = (
      items: Array<{ provider_name: string }> | undefined,
      type: "stream" | "rent" | "buy"
    ): WatchPlatform[] =>
      (items ?? []).slice(0, 5).map((p) => ({
        name: p.provider_name,
        type,
        url: searchUrlForProvider(p.provider_name, title),
        badgeColor: colorForProviderName(p.provider_name),
      }));

    const result: WatchAvailability = {
      source: "live-tmdb",
      region: "US",
      stream: mapList(us.flatrate, "stream"),
      rent: mapList(us.rent, "rent"),
      buy: mapList(us.buy, "buy"),
      justWatchUrl:
        us.link ?? `https://www.justwatch.com/us/search?q=${enc(title)}`,
    };
    tmdbCache.set(movieId, result);
    return result;
  } catch {
    return getCuratedAvailability(movieId, title);
  }
}
