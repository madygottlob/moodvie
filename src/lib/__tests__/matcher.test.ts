import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { recommendSingleMovie, searchMovies } from "../matcher";
import { getWatchAvailability } from "../watchProviders";

describe("Moodvie single-pick matching engine", () => {
  it("returns strictly one movie (no runner-ups array)", () => {
    const res = recommendSingleMovie({
      feelingsText: "cozy rainy evening longing",
      feelingTags: ["cozy"],
      groupSize: 1,
      groupPreferences: {},
      craftPreferences: {},
    });
    assert.ok(res.movie && typeof res.movie.id === "string");
    assert.equal("alternatives" in res, false);
    assert.equal("results" in res, false);
    assert.ok(res.matchBreakdown.overallMatchPct >= 70);
    assert.ok(res.movie.colorPalette.length === 5);
  });

  it("matches cozy whimsical solo vibe accurately", () => {
    const res = recommendSingleMovie({
      feelingsText: "warm cozy whimsical comforting bakery tea",
      feelingTags: ["cozy", "whimsical"],
      groupSize: 1,
      groupPreferences: { comfortingEnding: true, noHeavyHorror: true },
      craftPreferences: { soundtrack: ["playful-whimsical"] },
    });
    assert.ok(res.movie.comfortScore >= 0.85, `Expected cozy film, got ${res.movie.title}`);
    assert.ok(!res.movie.contentWarnings.includes("intense-horror"));
  });

  it("matches intense neon nocturnal thriller vibe", () => {
    const res = recommendSingleMovie({
      feelingsText: "neon midnight intense synth pulsing rain thriller",
      feelingTags: ["neon", "intense"],
      groupSize: 2,
      groupPreferences: {},
      craftPreferences: {
        colorGrading: ["neon-nocturne"],
        soundtrack: ["synth-ambient", "electronic-pulse"],
      },
    });
    assert.ok(
      res.movie.colorGradingStyles.includes("neon-nocturne"),
      `Expected neon-nocturne movie, got ${res.movie.title}`
    );
  });

  it("handles seed movie mode and excludes the seed itself with palette similarity", () => {
    const res = recommendSingleMovie({
      feelingsText: "",
      feelingTags: [],
      groupSize: 2,
      groupPreferences: {},
      craftPreferences: {},
      seedMovieId: "in-the-mood-for-love-2000",
      seedAspects: ["vibe", "colorGrading", "soundtrack", "style", "crowdReviews"],
    });
    assert.notEqual(res.movie.id, "in-the-mood-for-love-2000");
    assert.ok(res.matchBreakdown.seedComparison);
    assert.equal(res.matchBreakdown.seedComparison.seedTitle, "In the Mood for Love");
    assert.ok(res.matchBreakdown.seedComparison.colorPaletteSimilarityPct > 0);
  });

  it("enforces group preferences (party, crowd-pleaser, no horror, under 2h)", () => {
    const res = recommendSingleMovie({
      feelingsText: "fun electric night with friends",
      feelingTags: ["fun", "electric"],
      groupSize: 6,
      groupPreferences: {
        crowdPleaser: true,
        noHeavyHorror: true,
        underTwoHours: true,
        subtitlesOk: false,
      },
      craftPreferences: {},
    });
    assert.ok(!res.movie.contentWarnings.includes("intense-horror"));
    assert.ok(!res.movie.contentWarnings.includes("gore"));
    assert.ok(res.movie.runtimeMinutes <= 125, `Got runtime ${res.movie.runtimeMinutes}`);
    assert.equal(res.movie.isForeignLanguage, false);
    assert.ok(res.movie.crowdPleaserScore >= 0.8);
  });

  it("supports Rocchio swap feedback and excludes the already-seen pick", () => {
    const baseReq = {
      feelingsText: "aching nostalgic midnight romance",
      feelingTags: ["nostalgic", "romantic"],
      groupSize: 2,
      groupPreferences: {},
      craftPreferences: {},
    };
    const first = recommendSingleMovie(baseReq);

    const swappedLoved = recommendSingleMovie({
      ...baseReq,
      excludedIds: [first.movie.id],
      swapFeedback: {
        seenMovieId: first.movie.id,
        reaction: "loved",
      },
    });
    assert.notEqual(swappedLoved.movie.id, first.movie.id);
    assert.ok(swappedLoved.matchBreakdown.swapAdjustmentNote?.includes(first.movie.title));

    const swappedDifferent = recommendSingleMovie({
      ...baseReq,
      excludedIds: [first.movie.id],
      swapFeedback: {
        seenMovieId: first.movie.id,
        reaction: "not-the-vibe",
        note: "hilarious chaotic comedy party",
      },
    });
    assert.notEqual(swappedDifferent.movie.id, first.movie.id);
    assert.notEqual(swappedDifferent.movie.id, swappedLoved.movie.id);
  });

  it("keeps aching longing + In the Mood for Love seed in the right emotional register", () => {
    const res = recommendSingleMovie({
      feelingsText: "achingly nostalgic rainy 2am longing",
      feelingTags: ["nostalgic", "rainy-night"],
      groupSize: 2,
      groupPreferences: { subtitlesOk: true, noHeavyHorror: true },
      craftPreferences: { colorGrading: ["lush-emerald-crimson"] },
      seedMovieId: "in-the-mood-for-love-2000",
      seedAspects: ["vibe", "soundtrack", "colorGrading", "style", "crowdReviews"],
    });
    assert.notEqual(res.movie.id, "in-the-mood-for-love-2000");
    assert.ok(!res.movie.genres.includes("Family"), `Unexpected Family film: ${res.movie.title}`);
    assert.ok(res.movie.comfortScore < 0.85, `Expected melancholic/romantic register, got ${res.movie.title} (${res.movie.comfortScore})`);
    assert.ok(
      res.movie.genres.includes("Drama") || res.movie.genres.includes("Romance"),
      `Expected Drama/Romance peer, got ${res.movie.title} (${res.movie.genres.join(", ")})`
    );
  });

  it("handles guided prompt: laugh a little + cozy & whimsical", () => {
    const res = recommendSingleMovie({
      feelingsText: "",
      feelingTags: ["hilarious", "witty", "playful", "fun", "cozy", "whimsical", "charming", "warm"],
      groupSize: 2,
      groupPreferences: { noHeavyHorror: true },
      craftPreferences: { soundtrack: ["playful-whimsical"] },
    });
    assert.ok(res.movie.comfortScore >= 0.75, `Expected comforting whimsical comedy, got ${res.movie.title}`);
    assert.notEqual(res.movie.endingTone, "devastating");
    assert.ok(!res.movie.contentWarnings.includes("intense-horror"));
  });

  it("handles guided prompt: have a good cry + quietly devastating", () => {
    const res = recommendSingleMovie({
      feelingsText: "",
      feelingTags: ["cathartic", "tender", "bittersweet", "emotional", "aching", "devastating", "raw", "melancholic", "quiet", "haunting"],
      groupSize: 1,
      groupPreferences: {},
      craftPreferences: {},
    });
    assert.ok(
      res.movie.genres.includes("Drama") || res.movie.genres.includes("Romance"),
      `Expected emotional Drama/Romance, got ${res.movie.title} (${res.movie.genres.join(", ")})`
    );
    assert.ok(
      res.movie.endingTone === "devastating" ||
        res.movie.endingTone === "cathartic" ||
        res.movie.endingTone === "bittersweet",
      `Expected devastating/cathartic/bittersweet ending, got ${res.movie.title} (${res.movie.endingTone})`
    );
  });

  it("handles guided prompt: be scared + full-on nightmare horror", () => {
    const res = recommendSingleMovie({
      feelingsText: "",
      feelingTags: ["unsettling", "eerie", "tense", "chilling", "dread", "terrifying", "nightmarish"],
      groupSize: 2,
      groupPreferences: { noHeavyHorror: false },
      craftPreferences: { soundtrack: ["minimalist-tension"] },
    });
    assert.ok(
      res.movie.genres.includes("Horror") || res.movie.contentWarnings.includes("intense-horror"),
      `Expected Horror film, got ${res.movie.title} (${res.movie.genres.join(", ")})`
    );
  });

  it("matches Reddit-native feeling language (anxiety attack chaotic panic)", () => {
    const res = recommendSingleMovie({
      feelingsText: "anxiety attack nonstop chaotic panic",
      feelingTags: ["anxious", "chaotic"],
      groupSize: 1,
      groupPreferences: {},
      craftPreferences: {},
    });
    assert.ok(res.movie.reddit && res.movie.reddit.discussions.length >= 2);
    assert.ok(res.matchBreakdown.dimensions.redditConsensus >= 60);
    assert.ok(
      res.movie.reddit.feelingWords.some((w) =>
        ["anxiety-attack", "panic-attack", "nonstop-tension", "chaotic-energy", "adrenaline-rush"].includes(w)
      ),
      `Expected anxious/chaotic Reddit feeling tags, got ${res.movie.title}: ${res.movie.reddit.feelingWords.join(", ")}`
    );
  });

  it("leverages Reddit comparison graph edges in seed movie mode", () => {
    const res = recommendSingleMovie({
      feelingsText: "",
      feelingTags: [],
      groupSize: 1,
      groupPreferences: {},
      craftPreferences: {},
      seedMovieId: "uncut-gems-2019",
      seedAspects: ["redditComps", "vibe", "soundtrack", "colorGrading", "style", "crowdReviews"],
    });
    assert.equal(res.movie.id, "good-time-2017", `Expected Good Time from Reddit graph for Uncut Gems, got ${res.movie.title}`);
    assert.ok(
      res.matchBreakdown.seedComparison?.redditComparisonNote,
      "Expected redditComparisonNote to be populated on seedComparison"
    );
  });

  it("returns 24 Letterboxd top-rated instant picks and genre aisles on empty search", () => {
    const top = searchMovies("", 24, "top-rated");
    assert.equal(top.length, 24);
    assert.ok(top[0].crowdRating >= top[top.length - 1].crowdRating);
    assert.ok(top.some((m) => m.title === "Parasite"));
    assert.ok(top.some((m) => m.title === "12 Angry Men"));
    assert.ok(top.some((m) => m.title === "Spirited Away"));

    const horror = searchMovies("", 20, "horror");
    assert.ok(horror.length >= 6);
    assert.ok(horror.some((m) => m.title === "Hereditary"));
    assert.ok(horror.some((m) => m.title === "The Thing"));
    assert.ok(horror.some((m) => m.title === "Get Out"));

    const comedy = searchMovies("", 24, "comedy");
    assert.ok(!comedy.some((m) => m.title === "The Shawshank Redemption"));
    assert.ok(!comedy.some((m) => m.title === "Parasite"));
    assert.ok(!comedy.some((m) => m.title === "Pulp Fiction"));
    assert.ok(comedy.some((m) => m.title === "Paddington 2"));
    assert.ok(comedy.some((m) => m.title === "Fantastic Mr. Fox"));
    assert.ok(comedy.some((m) => m.title === "The Grand Budapest Hotel"));
  });

  it("returns curated US stream, rent, and buy watch platforms", async () => {
    const ghibli = await getWatchAvailability("spirited-away-2001", "Spirited Away", 2001);
    assert.ok(ghibli.stream.some((p) => p.name === "Max"));
    assert.ok(ghibli.rent.length >= 3);
    assert.ok(ghibli.buy.length >= 2);
    assert.ok(ghibli.justWatchUrl.includes("justwatch.com"));

    const wkw = await getWatchAvailability(
      "in-the-mood-for-love-2000",
      "In the Mood for Love",
      2000
    );
    assert.ok(wkw.stream.some((p) => p.name === "The Criterion Channel"));
    assert.ok(wkw.stream.some((p) => p.name === "Kanopy"));
    assert.ok(wkw.rent.every((p) => p.url.startsWith("https://")));
    assert.ok(wkw.buy.every((p) => p.url.startsWith("https://")));
  });

  it("finds movies accurately via autocomplete search", () => {
    const hits = searchMovies("mood");
    assert.ok(hits.some((h) => h.id === "in-the-mood-for-love-2000"));
  });
});
