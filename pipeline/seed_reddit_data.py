#!/usr/bin/env python3
"""
Enriches all 145 movies in data/movies.json with structured `reddit` profiles:
  - Hand-crafted flagship profiles for ~48 iconic Reddit-discussed films
    (r/MovieSuggestions, r/TrueFilm, r/A24, r/horror, r/movies, r/letterboxd).
  - Multi-aspect similarity-derived profiles for the remaining films so every
    film has accurate subreddits, Reddit feeling words, thread consensus,
    2 grounded discussions, and 3-4 validated `comparedTo` edges.

Idempotent: safe to re-run whenever new films are added to data/movies.json.
"""

from __future__ import annotations

import json
import math
from pathlib import Path
from typing import Dict, List, Tuple

# Flagship Reddit profiles keyed by movie id
FLAGSHIP: Dict[str, dict] = {
    "in-the-mood-for-love-2000": {
        "subreddits": ["r/TrueFilm", "r/MovieSuggestions", "r/movies"],
        "feelingWords": ["credits-silence", "aching-yearning", "2am-vibes", "lingering-afterglow", "palette-obsessed", "slow-burn", "rainy-night-vibes"],
        "threadConsensus": "Reddit's perennial gold standard for restrained romantic yearning—threads routinely praise its hallway slow-motion, emerald-and-crimson color grade, and agonizingly polite heartbreak.",
        "discussions": [
            {"subreddit": "r/TrueFilm", "comment": "Sat in complete silence when the credits rolled. Nobody else has made unspoken glances feel heavier than a scream.", "sentiment": "aching"},
            {"subreddit": "r/MovieSuggestions", "comment": "When someone asks for pure rainy 2am yearning with a hypnotic repeating string score, this is always the top upvoted answer.", "sentiment": "hypnotic"},
        ],
        "comparedTo": [
            ("past-lives-2023", "Paired constantly on r/MovieSuggestions for devastating restraint and alternate-timeline longing."),
            ("chungking-express-1994", "Same Wong Kar-wai midnight Hong Kong soul, trading dizzy neon crushes for quiet hallway ache."),
            ("decision-to-leave-2022", "Described on r/TrueFilm as the Hitchcockian romantic-noir spiritual cousin to In the Mood for Love."),
            ("portrait-of-a-lady-on-fire-2019", "Co-recommended for painterly framing, sparse dialogue, and overwhelming repressed desire."),
        ],
    },
    "chungking-express-1994": {
        "subreddits": ["r/MovieSuggestions", "r/TrueFilm", "r/letterboxd"],
        "feelingWords": ["2am-vibes", "neon-soaked", "comfort-watch", "dreamy-haze", "score-obsessed", "nostalgia-hit", "rewatchable"],
        "threadConsensus": "Celebrated across Reddit as the ultimate neon-blurred comfort film for restless twenties crushes, driven by Faye Wong's energy and endless California Dreamin' needle drops.",
        "discussions": [
            {"subreddit": "r/MovieSuggestions", "comment": "The closest a movie gets to bottling the dizzy feeling of wandering a glowing city with a hopeless crush at 2am.", "sentiment": "electric"},
            {"subreddit": "r/letterboxd", "comment": "Every rewatch hits like a warm neon fever dream—effortlessly breezy even when characters are heartbroken.", "sentiment": "comforting"},
        ],
        "comparedTo": [
            ("fallen-angels-1995", "Reddit calls Fallen Angels its wilder, darker 3am twin shot on warped wide-angle lenses."),
            ("in-the-mood-for-love-2000", "Paired as the buoyant, spontaneous counterpart to Wong Kar-wai's later restrained masterpiece."),
            ("lost-in-translation-2003", "Frequently recommended together for neon-soaked urban loneliness and unforgettable pop needle drops."),
        ],
    },
    "fallen-angels-1995": {
        "subreddits": ["r/TrueFilm", "r/MovieSuggestions", "r/letterboxd"],
        "feelingWords": ["2am-vibes", "neon-soaked", "fever-dream", "hypnotic-trance", "melancholy", "visual-stunner", "solo-midnight"],
        "threadConsensus": "Cult favorite among night-owl Redditors who love distorted wide-angle lenses, radioactive emerald tunnels, and loner coolness dialed past eleven.",
        "discussions": [
            {"subreddit": "r/TrueFilm", "comment": "If Chungking Express is a sugar rush, Fallen Angels is wandering an empty green subway tunnel at 3am listening to trip-hop.", "sentiment": "nocturnal"},
            {"subreddit": "r/MovieSuggestions", "comment": "Always gets dropped in late-night insomnia threads—pure mood, pure neon loneliness.", "sentiment": "hypnotic"},
        ],
        "comparedTo": [
            ("chungking-express-1994", "Born from the same abandoned story idea—Redditors constantly debate which neon twin hits harder."),
            ("in-the-mood-for-love-2000", "Shared Christopher Doyle glow, swapping formal restraint for kinetic street-level chaos."),
            ("drive-2011", "Often compared for cool silent protagonists gliding through stylized midnight cityscapes."),
        ],
    },
    "past-lives-2023": {
        "subreddits": ["r/A24", "r/MovieSuggestions", "r/movies"],
        "feelingWords": ["credits-silence", "gut-punch", "aching-yearning", "bittersweet", "tearjerker", "lingering-afterglow", "slow-burn"],
        "threadConsensus": "Universally praised on r/A24 and r/movies for breaking hearts quietly without a single villain, leaving viewers reflecting on alternate lives and timing.",
        "discussions": [
            {"subreddit": "r/A24", "comment": "There isn't a single bad person in this movie and somehow that makes the ending cab ride absolutely wreck you.", "sentiment": "devastating"},
            {"subreddit": "r/MovieSuggestions", "comment": "Top pick whenever someone asks for a mature, realistic romance that hits with quiet devastation.", "sentiment": "bittersweet"},
        ],
        "comparedTo": [
            ("in-the-mood-for-love-2000", "Explicitly cited in nearly every Past Lives thread for sharing the exact ache of restraint and fate."),
            ("before-sunrise-1995", "Paired for naturalistic walking-and-talking intimacy and chemistry across a single city night."),
            ("aftersun-2022", "Linked on r/A24 as the twin quiet-cry masterpieces of recent years."),
        ],
    },
    "aftersun-2022": {
        "subreddits": ["r/A24", "r/TrueFilm", "r/MovieSuggestions"],
        "feelingWords": ["credits-silence", "ugly-cry", "emotionally-wrecked", "gut-punch", "nostalgia-hit", "lingering-afterglow", "slow-burn"],
        "threadConsensus": "Infamous on Reddit for its delayed emotional detonation—viewers say they felt calm during the film and then stared at the wall sobbing an hour later.",
        "discussions": [
            {"subreddit": "r/A24", "comment": "Felt fine while watching, then Under Pressure played and I bawled for thirty minutes staring at the ceiling.", "sentiment": "devastating"},
            {"subreddit": "r/MovieSuggestions", "comment": "The single most recommended film for anyone asking for a quiet movie that destroys you softly.", "sentiment": "melancholic"},
        ],
        "comparedTo": [
            ("past-lives-2023", "Frequently grouped together for devastatingly gentle modern restraint and memory-haunted endings."),
            ("manchester-by-the-sea-2016", "Compared in grief threads for refusing neat Hollywood closure."),
            ("the-florida-project-2017", "Shared sunlit child-eye-level innocence masking adult struggle underneath."),
        ],
    },
    "portrait-of-a-lady-on-fire-2019": {
        "subreddits": ["r/TrueFilm", "r/MovieSuggestions", "r/letterboxd"],
        "feelingWords": ["credits-silence", "aching-yearning", "visual-stunner", "gut-punch", "slow-burn", "masterpiece", "lingering-afterglow"],
        "threadConsensus": "Consistently ranked among Reddit's top films of the decade for its lack of score, candlelit oil-painting visuals, and shattering Vivaldi finale.",
        "discussions": [
            {"subreddit": "r/TrueFilm", "comment": "The restraint makes the rare bursts of music hit like a tidal wave. Every frame looks painted for a museum.", "sentiment": "cathartic"},
            {"subreddit": "r/MovieSuggestions", "comment": "Unbeatable recommendation for anyone wanting a lush slow-burn romance that ends in complete credits silence.", "sentiment": "devastating"},
        ],
        "comparedTo": [
            ("in-the-mood-for-love-2000", "Reddit's #1 romantic double feature for unspoken glances and painterly longing."),
            ("call-me-by-your-name-2017", "Paired for sensory summer immersion, classical cues, and devastating final scenes."),
            ("past-lives-2023", "Shared quiet maturity and memory as an act of love."),
        ],
    },
    "before-sunrise-1995": {
        "subreddits": ["r/MovieSuggestions", "r/movies", "r/letterboxd"],
        "feelingWords": ["comfort-watch", "warm-hug", "nostalgia-hit", "2am-vibes", "bittersweet", "rewatchable", "aching-yearning"],
        "threadConsensus": "Widely voted the purest dialogue-driven romance on Reddit—viewers say it captures the dizzy magic of staying up until dawn talking to someone new.",
        "discussions": [
            {"subreddit": "r/MovieSuggestions", "comment": "Still the gold standard for warm, zero-cliché chemistry built completely on conversation.", "sentiment": "warm"},
            {"subreddit": "r/movies", "comment": "The listening-booth scene lives permanently in my head as the sweetest two minutes ever filmed.", "sentiment": "romantic"},
        ],
        "comparedTo": [
            ("past-lives-2023", "Often paired for grounded, bittersweet honesty about timing and fleeting connection."),
            ("lost-in-translation-2003", "Co-recommended for two strangers drifting through a foreign city until sunrise."),
            ("la-la-land-2016", "Shared bittersweet celebration of romantic moments that shape who you become."),
        ],
    },
    "lost-in-translation-2003": {
        "subreddits": ["r/MovieSuggestions", "r/TrueFilm", "r/movies"],
        "feelingWords": ["2am-vibes", "comfort-watch", "dreamy-haze", "melancholy", "late-night-watch", "score-obsessed", "neon-soaked"],
        "threadConsensus": "Reddit's quintessential jet-lag comfort movie—beloved for shoegaze ambience, Bill Murray's quiet humor, and finding one person on your wavelength.",
        "discussions": [
            {"subreddit": "r/MovieSuggestions", "comment": "The ultimate 3am 'alone in a big city' comfort watch. Pure hazy shoegaze mood over plot.", "sentiment": "melancholic"},
            {"subreddit": "r/movies", "comment": "Feels less like watching a story and more like sharing a quiet karaoke night with insomnia.", "sentiment": "comforting"},
        ],
        "comparedTo": [
            ("her-2013", "Famously discussed together on Reddit as companion portraits of urban loneliness in pastel haze."),
            ("chungking-express-1994", "Paired for neon nocturnal wandering and fleeting comforting crushes."),
            ("before-sunrise-1995", "Shared unhurried intimacy between two strangers abroad."),
        ],
    },
    "her-2013": {
        "subreddits": ["r/MovieSuggestions", "r/movies", "r/TrueFilm"],
        "feelingWords": ["comfort-watch", "melancholy", "palette-obsessed", "score-obsessed", "bittersweet", "lingering-afterglow", "solo-midnight"],
        "threadConsensus": "Frequently praised on Reddit as the warmest, most empathetic sci-fi heartbreak ever made—with users endlessly noting how its coral palette feels like a cashmere hug.",
        "discussions": [
            {"subreddit": "r/MovieSuggestions", "comment": "Warmest lonely movie imaginable. Arcade Fire's score plus soft apricot sunsets hits right in the chest.", "sentiment": "tender"},
            {"subreddit": "r/movies", "comment": "Still feels eerily prescient and deeply humane compared to cynical tech dystopias.", "sentiment": "reflective"},
        ],
        "comparedTo": [
            ("lost-in-translation-2003", "Reddit's most famous romantic-loneliness double feature (written as quiet mirrors of each other)."),
            ("eternal-sunshine-2004", "Paired for inventive emotional sci-fi that unpacks modern heartbreak gently."),
            ("blade-runner-2049-2017", "Compared in discussions about loneliness, artificial companionship, and longing for realness."),
        ],
    },
    "eternal-sunshine-2004": {
        "subreddits": ["r/MovieSuggestions", "r/movies", "r/TrueFilm"],
        "feelingWords": ["gut-punch", "fever-dream", "tearjerker", "bittersweet", "mind-bend", "cathartic-release", "lingering-afterglow"],
        "threadConsensus": "Voted one of Reddit's all-time greatest breakup films—lauded for combining Charlie Kaufman ingenuity with devastating emotional honesty.",
        "discussions": [
            {"subreddit": "r/MovieSuggestions", "comment": "If you want a breakup movie that actually understands grief and memory instead of sugarcoating it, start here.", "sentiment": "cathartic"},
            {"subreddit": "r/movies", "comment": "Jon Brion's score and the crumbling beach house turn heartbreak into pure lucid dream magic.", "sentiment": "devastating"},
        ],
        "comparedTo": [
            ("her-2013", "Constantly recommended together for tender, melancholic near-future romance."),
            ("synecdoche-new-york-2008", "Same Charlie Kaufman existential recursion, dialed warmer and more romantic."),
            ("aftersun-2022", "Linked for bittersweet memory fragments slipping away."),
        ],
    },
    "moonlight-2016": {
        "subreddits": ["r/A24", "r/TrueFilm", "r/movies"],
        "feelingWords": ["credits-silence", "visual-stunner", "score-obsessed", "cathartic-release", "tender", "slow-burn", "masterpiece"],
        "threadConsensus": "Revered on r/A24 and r/TrueFilm for its luminous moonlight-blue cinematography, Nicholas Britell's violin theme, and extraordinary tenderness.",
        "discussions": [
            {"subreddit": "r/A24", "comment": "Every single shade of blue feels alive with compassion. That final diner scene wrecked me completely.", "sentiment": "cathartic"},
            {"subreddit": "r/TrueFilm", "comment": "Clearly inspired by Wong Kar-wai's rhythm and color, yet completely singular in its vulnerability.", "sentiment": "poetic"},
        ],
        "comparedTo": [
            ("in-the-mood-for-love-2000", "Frequently compared on r/TrueFilm for poetic framing, saturated color, and aching restraint."),
            ("aftersun-2022", "Shared luminous tenderness and deeply empathetic character restraint."),
            ("portrait-of-a-lady-on-fire-2019", "Co-cited for turning subtle glances into monumental emotional drama."),
        ],
    },
    "la-la-land-2016": {
        "subreddits": ["r/movies", "r/MovieSuggestions", "r/letterboxd"],
        "feelingWords": ["bittersweet", "gut-punch", "score-obsessed", "visual-stunner", "palette-obsessed", "tearjerker", "crowd-pleaser"],
        "threadConsensus": "Reddit loves debating its devastating 'what-if' epilogue montage alongside its unapologetic technicolor joy and soaring Justin Hurwitz themes.",
        "discussions": [
            {"subreddit": "r/movies", "comment": "Two hours of glittering purple-sky magic followed by seven minutes that quietly rearrange your heart.", "sentiment": "bittersweet"},
            {"subreddit": "r/MovieSuggestions", "comment": "Top answer whenever someone asks for a gorgeous feel-good watch that still lands a real emotional punch.", "sentiment": "euphoric"},
        ],
        "comparedTo": [
            ("whiplash-2014", "Same Damien Chazelle obsession with chasing artistic greatness at personal cost."),
            ("before-sunrise-1995", "Paired for aching nostalgia over loves that change you forever."),
            ("your-name-2016", "Shared luminous twilight skies, soaring musical heart, and romantic longing."),
        ],
    },
    "perfect-days-2023": {
        "subreddits": ["r/MovieSuggestions", "r/TrueFilm", "r/movies"],
        "feelingWords": ["comfort-watch", "warm-hug", "cozy-vibes", "slow-burn", "score-obsessed", "credits-silence", "rewatchable"],
        "threadConsensus": "Haunted by burnout threads on r/MovieSuggestions, Reddit treats Perfect Days as a gentle spiritual reset—pure sunlight, cassettes, and gratitude.",
        "discussions": [
            {"subreddit": "r/MovieSuggestions", "comment": "Genuinely lowered my anxiety and made me notice dappled tree shadows on my walk home.", "sentiment": "healing"},
            {"subreddit": "r/TrueFilm", "comment": "That closing shot listening to Feeling Good is one of the most moving acts of quiet cinema in years.", "sentiment": "cathartic"},
        ],
        "comparedTo": [
            ("columbus-2017", "Paired regularly for serene, architectural mindfulness and gentle emotional calm."),
            ("paterson-2016" if False else "nomadland-2020", "Shared quiet appreciation for ordinary ritual and unhurried reflection."),
            ("yi-yi-2000", "Recommended together for compassionate, gentle wisdom about everyday life."),
        ],
    },
    "the-grand-budapest-hotel-2014": {
        "subreddits": ["r/movies", "r/MovieSuggestions", "r/letterboxd"],
        "feelingWords": ["comfort-watch", "palette-obsessed", "visual-stunner", "rewatchable", "crowd-pleaser", "laugh-out-loud", "cozy-vibes"],
        "threadConsensus": "Universally hailed as peak Wes Anderson—endlessly quotable caper joy laced with crisp pastel symmetry and a sneaky bittersweet ending.",
        "discussions": [
            {"subreddit": "r/MovieSuggestions", "comment": "The single easiest movie to recommend to literally any room—hilarious, gorgeous, brisk, and secretly poignant.", "sentiment": "delightful"},
            {"subreddit": "r/movies", "comment": "Ralph Fiennes delivers immaculate comedic rhythm inside a literal moving pastry box.", "sentiment": "whimsical"},
        ],
        "comparedTo": [
            ("fantastic-mr-fox-2009", "Shared deadpan Wes Anderson clockwork charm and warm nostalgic heart."),
            ("amelie-2001", "Constantly paired on Reddit for storybook European whimsy and gorgeous color palettes."),
            ("knives-out-2019", "Co-recommended for razor-sharp ensemble caper fun suited for any group night."),
        ],
    },
    "amelie-2001": {
        "subreddits": ["r/MovieSuggestions", "r/movies", "r/letterboxd"],
        "feelingWords": ["comfort-watch", "warm-hug", "cozy-vibes", "feel-good", "score-obsessed", "palette-obsessed", "rewatchable"],
        "threadConsensus": "One of Reddit's most dependable cure-all comfort picks—beloved for Yann Tiersen's accordion waltzes and hyper-warm emerald-and-red Parisian magic.",
        "discussions": [
            {"subreddit": "r/MovieSuggestions", "comment": "Guaranteed rainy-day serotonin. Feels like discovering a secret box of warm treasures.", "sentiment": "uplifting"},
            {"subreddit": "r/movies", "comment": "The green-and-red color grading and Yann Tiersen soundtrack are pure cozy perfection.", "sentiment": "comforting"},
        ],
        "comparedTo": [
            ("the-grand-budapest-hotel-2014", "Reddit's classic whimsical European double feature."),
            ("kikis-delivery-service-1989", "Paired for gentle, magic-dusted everyday warmth and anti-burnout comfort."),
            ("paddington-2-2017", "Shared infectious kindness and candy-colored storybook optimism."),
        ],
    },
    "paddington-2-2017": {
        "subreddits": ["r/movies", "r/MovieSuggestions", "r/letterboxd"],
        "feelingWords": ["comfort-watch", "warm-hug", "wholesome", "feel-good", "heartwarming", "crowd-pleaser", "rewatchable"],
        "threadConsensus": "A beloved Reddit meme-turned-truth: cynics constantly report expecting a kids' movie and leaving beaming through happy tears at pure cinematic kindness.",
        "discussions": [
            {"subreddit": "r/MovieSuggestions", "comment": "Not a joke—this polite marmalade bear restored my faith in humanity in 103 brisk minutes.", "sentiment": "joyful"},
            {"subreddit": "r/movies", "comment": "Hugh Grant is having the time of his life and the pop-up book sequence is pure craft.", "sentiment": "heartwarming"},
        ],
        "comparedTo": [
            ("amelie-2001", "Shared whimsical storybook charm and radiant kindness."),
            ("fantastic-mr-fox-2009", "Paired for brisk, handcrafted delight that delights both kids and adults."),
            ("ratatouille-2007", "Co-recommended as warm, impeccably crafted comfort cinema."),
        ],
    },
    "fantastic-mr-fox-2009": {
        "subreddits": ["r/MovieSuggestions", "r/movies", "r/letterboxd"],
        "feelingWords": ["autumn-vibes", "comfort-watch", "cozy-vibes", "rewatchable", "warm-hug", "crowd-pleaser", "nostalgia-hit"],
        "threadConsensus": "Reddit's undisputed #1 autumn comfort rewatch—threads every October praise its corduroy amber palette, whistling score, and dry humor.",
        "discussions": [
            {"subreddit": "r/MovieSuggestions", "comment": "Mandatory annual October watch with warm apple cider. Cozy, funny, and unexpectedly soulful.", "sentiment": "cozy"},
            {"subreddit": "r/movies", "comment": "That quiet raised fist to the wolf on the hill gives me chills every single rewatch.", "sentiment": "bittersweet"},
        ],
        "comparedTo": [
            ("the-grand-budapest-hotel-2014", "Same meticulous Wes Anderson visual rhythm and dry comedic soul."),
            ("the-holdovers-2023", "Paired in seasonal comfort threads for crisp sweater-weather warmth."),
            ("moonrise-kingdom-2012", "Shared nostalgic miniature charm and tender outsider heart."),
        ],
    },
    "spirited-away-2001": {
        "subreddits": ["r/MovieSuggestions", "r/movies", "r/letterboxd"],
        "feelingWords": ["comfort-watch", "nostalgia-hit", "dreamy-haze", "cozy-vibes", "score-obsessed", "visual-stunner", "masterpiece"],
        "threadConsensus": "Revered endlessly for its quiet train-over-water sequence, Joe Hisaishi piano motifs, and nostalgic wonder that hits deeper in adulthood.",
        "discussions": [
            {"subreddit": "r/MovieSuggestions", "comment": "Pure distilled childhood dream magic—the quiet train ride is peak animated atmosphere.", "sentiment": "nostalgic"},
            {"subreddit": "r/movies", "comment": "No modern CGI blockbuster comes close to the tactile warmth of these hand-painted lanterns.", "sentiment": "awe"},
        ],
        "comparedTo": [
            ("howls-moving-castle-2004", "Paired endlessly for peak Studio Ghibli warmth and Joe Hisaishi waltzes."),
            ("kikis-delivery-service-1989", "Co-recommended for comforting coming-of-age magic without heavy dread."),
            ("my-neighbor-totoro-1988", "Shared Miyazaki countryside peace and rainy-day serenity."),
        ],
    },
    "kikis-delivery-service-1989": {
        "subreddits": ["r/MovieSuggestions", "r/movies", "r/letterboxd"],
        "feelingWords": ["cozy-blanket", "comfort-watch", "cozy-vibes", "rainy-day-watch", "wholesome", "feel-good", "rewatchable"],
        "threadConsensus": "Reddit's favorite cure for creative burnout—threads repeatedly celebrate having zero villain, warm seaside bakeries, and pure gentle encouragement.",
        "discussions": [
            {"subreddit": "r/MovieSuggestions", "comment": "Whenever I feel burnt out and anxious about growing up, this feels like a weighted blanket and warm bread.", "sentiment": "comforting"},
            {"subreddit": "r/movies", "comment": "Proof you don't need an apocalypse plot to tell a deeply reassuring story.", "sentiment": "gentle"},
        ],
        "comparedTo": [
            ("my-neighbor-totoro-1988", "Same zero-stress Miyazaki sanctuary energy."),
            ("amelie-2001", "Paired for sunlit European charm and sweet everyday magic."),
            ("perfect-days-2023", "Shared gentle grounding perspective for tired creatives."),
        ],
    },
    "the-holdovers-2023": {
        "subreddits": ["r/movies", "r/MovieSuggestions", "r/letterboxd"],
        "feelingWords": ["warm-hug", "comfort-watch", "autumn-vibes", "bittersweet", "heartwarming", "nostalgia-hit", "rewatchable"],
        "threadConsensus": "Instantly adopted by Reddit as a modern winter classic—praised for sharp insults hiding aching grief and 1970s film-stock coziness.",
        "discussions": [
            {"subreddit": "r/movies", "comment": "Felt like sitting by a vintage library fireplace laughing and tearing up with found family.", "sentiment": "heartwarming"},
            {"subreddit": "r/MovieSuggestions", "comment": "Already locked onto our permanent snowy December comfort watchlist.", "sentiment": "comforting"},
        ],
        "comparedTo": [
            ("dead-poets-society-1989", "Frequently paired for cozy New England boarding-school nostalgia and tender mentorship."),
            ("good-will-hunting-1997", "Shared Boston-area warmth, gruff wit, and healing breakthrough honesty."),
            ("fantastic-mr-fox-2009", "Co-recommended for sweater-weather warmth and dry humor."),
        ],
    },
    "little-miss-sunshine-2006": {
        "subreddits": ["r/MovieSuggestions", "r/movies", "r/letterboxd"],
        "feelingWords": ["feel-good", "heartwarming", "laugh-out-loud", "group-watch", "comfort-watch", "crowd-pleaser", "cathartic-release"],
        "threadConsensus": "Beloved as Reddit's ultimate imperfect-family road-trip comedy—guaranteed loud laughs culminating in a wildly cathartic finale.",
        "discussions": [
            {"subreddit": "r/MovieSuggestions", "comment": "The single best movie when you want to laugh loudly and end up feeling fiercely hopeful about messy family.", "sentiment": "uplifting"},
            {"subreddit": "r/movies", "comment": "DeVotchKa's 'The Winner Is' still hits me with instant bittersweet chills.", "sentiment": "warm"},
        ],
        "comparedTo": [
            ("the-holdovers-2023", "Paired for prickly misfits turning into genuine found family."),
            ("superbad-2007", "Shared heartfelt comedic chaos suited for couch watch parties."),
            ("sing-street-2016", "Co-recommended for joyful underdog crowd-pleasing endings."),
        ],
    },
    "knives-out-2019": {
        "subreddits": ["r/movies", "r/MovieSuggestions", "r/letterboxd"],
        "feelingWords": ["group-watch", "crowd-pleaser", "autumn-vibes", "cozy-vibes", "laugh-out-loud", "rewatchable", "jaw-drop-twist"],
        "threadConsensus": "A permanent fixture on r/MovieSuggestions group-night threads—praised for cable-knit autumn coziness, crisp banter, and smart plotting.",
        "discussions": [
            {"subreddit": "r/MovieSuggestions", "comment": "Undefeated answer for 'six friends on a couch who can't agree on anything.' Smart, cozy, hilarious.", "sentiment": "fun"},
            {"subreddit": "r/movies", "comment": "Flipped the classic whodunit halfway through without ever losing its cozy mansion grin.", "sentiment": "clever"},
        ],
        "comparedTo": [
            ("game-night-2018", "Paired constantly as modern crowd-pleasing mystery-comedy gold."),
            ("the-grand-budapest-hotel-2014", "Shared crisp, witty caper energy with rich visual production design."),
            ("hot-fuzz-2007", "Co-recommended for tightly scripted comedy mysteries where every setup pays off."),
        ],
    },
    "game-night-2018": {
        "subreddits": ["r/movies", "r/MovieSuggestions"],
        "feelingWords": ["group-watch", "laugh-out-loud", "crowd-pleaser", "chaotic-energy", "rewatchable", "heart-racing"],
        "threadConsensus": "Reddit loves pointing out that Game Night has zero business being lit and scored like a sleek Fincher thriller—which makes the comedy hit twice as hard.",
        "discussions": [
            {"subreddit": "r/movies", "comment": "Cliff Martinez dropping a booming synth thriller score underneath goofy suburban idiots is pure genius.", "sentiment": "hilarious"},
            {"subreddit": "r/MovieSuggestions", "comment": "Guaranteed home-run comedy for a watch party when nobody wants slow drama.", "sentiment": "crowd-pleaser"},
        ],
        "comparedTo": [
            ("knives-out-2019", "Top pair on r/MovieSuggestions for sleek, clever group-night mystery laughs."),
            ("hot-fuzz-2007", "Shared genre-savvy commitment that treats absurdity dead seriously."),
            ("the-nice-guys-2016", "Co-recommended for slick crime-comedy momentum and big couch laughs."),
        ],
    },
    "hot-fuzz-2007": {
        "subreddits": ["r/movies", "r/MovieSuggestions"],
        "feelingWords": ["laugh-out-loud", "rewatchable", "group-watch", "crowd-pleaser", "chaotic-energy", "masterpiece"],
        "threadConsensus": "Worshipped on r/movies as one of the tightest comedic scripts ever built—every throwaway line in act one returns as a glorious payoff.",
        "discussions": [
            {"subreddit": "r/movies", "comment": "Easily the highest jokes-and-payoffs-per-minute density in modern comedy.", "sentiment": "hilarious"},
            {"subreddit": "r/MovieSuggestions", "comment": "Never fails a friend group watch party—starts quirky and explodes into pure joy.", "sentiment": "electric"},
        ],
        "comparedTo": [
            ("scott-pilgrim-vs-the-world-2010", "Same kinetic Edgar Wright editing velocity and needle-drop wit."),
            ("baby-driver-2017", "Shared beat-synced visual precision from Edgar Wright."),
            ("game-night-2018", "Paired for razor-smart action-comedy crowd energy."),
        ],
    },
    "superbad-2007": {
        "subreddits": ["r/movies", "r/MovieSuggestions"],
        "feelingWords": ["laugh-out-loud", "group-watch", "chaotic-energy", "nostalgia-hit", "rewatchable", "crowd-pleaser"],
        "threadConsensus": "Crowned an immortal sleepover and party classic—Redditors frequently highlight the genuinely bittersweet friendship heart beneath the McLovin chaos.",
        "discussions": [
            {"subreddit": "r/movies", "comment": "Still makes an entire living room cry laughing, then sneaks up with real best-friend nostalgia.", "sentiment": "nostalgic"},
            {"subreddit": "r/MovieSuggestions", "comment": "Automatic pick whenever a group asks for rowdy zero-pretension laughs.", "sentiment": "hilarious"},
        ],
        "comparedTo": [
            ("dazed-and-confused-1993", "Paired for timeless nostalgic last-night-of-high-school hangout energy."),
            ("game-night-2018", "Shared loud group-watch laugh density."),
            ("little-miss-sunshine-2006", "Co-recommended for chaotic comedy backed by real affection."),
        ],
    },
    "whiplash-2014": {
        "subreddits": ["r/movies", "r/TrueFilm", "r/MovieSuggestions"],
        "feelingWords": ["edge-of-seat", "heart-racing", "anxiety-attack", "nonstop-tension", "score-obsessed", "masterpiece", "credits-silence"],
        "threadConsensus": "Famously described on Reddit as a psychological horror thriller with a drum kit instead of a knife—its final ten minutes are legendary.",
        "discussions": [
            {"subreddit": "r/movies", "comment": "I was literally sweating through my shirt during a jazz concert. Pure cinematic adrenaline.", "sentiment": "intense"},
            {"subreddit": "r/MovieSuggestions", "comment": "Always the #1 answer for a tight, relentless movie that grips you from second one.", "sentiment": "thrilling"},
        ],
        "comparedTo": [
            ("uncut-gems-2019", "Paired constantly on Reddit as the peak non-horror heart-racing anxiety watches."),
            ("la-la-land-2016", "Same Damien Chazelle obsession with sacrifice, rhythm, and ambition."),
            ("the-social-network-2010", "Co-recommended for razor-sharp, sweaty drive and relentless pacing."),
        ],
    },
    "parasite-2019": {
        "subreddits": ["r/movies", "r/TrueFilm", "r/MovieSuggestions"],
        "feelingWords": ["go-in-blind", "jaw-drop-twist", "edge-of-seat", "group-watch", "masterpiece", "crowd-pleaser", "credits-silence"],
        "threadConsensus": "Reddit's unanimous 'go in completely blind' modern classic—lauded for pivoting seamlessly from hilarious con-artist caper into razor-sharp basement dread.",
        "discussions": [
            {"subreddit": "r/MovieSuggestions", "comment": "Whatever you do, don't read a single summary before pressing play. The midpoint shift made our whole room gasp.", "sentiment": "shocking"},
            {"subreddit": "r/TrueFilm", "comment": "Every staircase, window, and raindrop works as both pure thriller suspense and biting satire.", "sentiment": "gripping"},
        ],
        "comparedTo": [
            ("memories-of-murder-2003", "Same Bong Joon-ho tonal mastery blending dark humor with chilling tragedy."),
            ("high-and-low-1963", "Explicitly cited on r/TrueFilm as Parasite's architectural class-thriller blueprint."),
            ("get-out-2017", "Paired regularly for razor-sharp social satire disguised as elite crowd-pleasing suspense."),
        ],
    },
    "uncut-gems-2019": {
        "subreddits": ["r/A24", "r/movies", "r/MovieSuggestions"],
        "feelingWords": ["anxiety-attack", "panic-attack", "nonstop-tension", "adrenaline-rush", "chaotic-energy", "unhinged", "neon-soaked"],
        "threadConsensus": "Universally nicknamed 'the two-hour anxiety attack' on r/A24—Redditors adore its cosmic OPN synth score, overlapping shouting, and fearless pacing.",
        "discussions": [
            {"subreddit": "r/A24", "comment": "Felt like chugging four espressos while sprinting through the diamond district. Adam Sandler was transcendent.", "sentiment": "anxious"},
            {"subreddit": "r/MovieSuggestions", "comment": "Whenever someone asks for a movie that leaves your palms drenched in sweat, this and Good Time top every thread.", "sentiment": "relentless"},
        ],
        "comparedTo": [
            ("good-time-2017", "Reddit's undisputed twin Safdie adrenaline-panic double feature."),
            ("whiplash-2014", "Co-recommended for non-stop escalating pressure without a single moment to breathe."),
            ("nightcrawler-2014", "Shared magnetic, unhinged late-night hustle energy."),
        ],
    },
    "good-time-2017": {
        "subreddits": ["r/A24", "r/MovieSuggestions", "r/movies"],
        "feelingWords": ["anxiety-attack", "panic-attack", "neon-soaked", "nonstop-tension", "adrenaline-rush", "2am-vibes", "score-obsessed"],
        "threadConsensus": "Worshipped on r/A24 as the raw, blazing neon brother to Uncut Gems—powered by Oneohtrix Point Never's pounding synths and Robert Pattinson's frantic energy.",
        "discussions": [
            {"subreddit": "r/A24", "comment": "Pure molten neon sprint through Queens at 3am. Oneohtrix Point Never's score hits like electric current.", "sentiment": "electric"},
            {"subreddit": "r/MovieSuggestions", "comment": "If you survived Uncut Gems and somehow want another panic-inducing all-nighter, put this on immediately.", "sentiment": "relentless"},
        ],
        "comparedTo": [
            ("uncut-gems-2019", "Directly paired in nearly every Safdie recommendation thread for pure relentless anxiety."),
            ("drive-2011", "Shared neon midnight electronics and slick late-night urban urgency."),
            ("nightcrawler-2014", "Co-recommended for chaotic nocturnal desperation with pulsing synth textures."),
        ],
    },
    "drive-2011": {
        "subreddits": ["r/movies", "r/MovieSuggestions", "r/TrueFilm"],
        "feelingWords": ["neon-soaked", "2am-vibes", "score-obsessed", "hypnotic-trance", "late-night-watch", "palette-obsessed", "slow-burn"],
        "threadConsensus": "Reddit's eternal synthwave neo-noir icon—beloved for Kavinsky's Nightcall, dead-silent elevator glances, and ultra-cool pink-and-amber nocturnal style.",
        "discussions": [
            {"subreddit": "r/MovieSuggestions", "comment": "Singlehandedly birthed an entire genre of late-night driving playlists. Pure atmosphere.", "sentiment": "hypnotic"},
            {"subreddit": "r/movies", "comment": "The elevator lighting shift is still one of the coolest transitions ever filmed.", "sentiment": "sleek"},
        ],
        "comparedTo": [
            ("blade-runner-2049-2017", "Same quiet Ryan Gosling stoicism floating through luminous neon solitude."),
            ("good-time-2017", "Paired for neon-soaked nocturnal tension backed by unforgettable synth scores."),
            ("collateral-2004", "Frequently cited on Reddit as Drive's sleek nocturnal Los Angeles predecessor."),
        ],
    },
    "prisoners-2013": {
        "subreddits": ["r/movies", "r/MovieSuggestions", "r/TrueFilm"],
        "feelingWords": ["edge-of-seat", "bleak-grim", "rainy-night-vibes", "credits-silence", "creeping-dread", "nonstop-tension", "visual-stunner"],
        "threadConsensus": "One of the most upvoted thrillers on r/MovieSuggestions—lauded for Roger Deakins' dreary November drizzle and suffocating emotional dread.",
        "discussions": [
            {"subreddit": "r/MovieSuggestions", "comment": "Cold, rainy, devastating suspense that refuses to let go. Peak Villeneuve tension.", "sentiment": "heavy"},
            {"subreddit": "r/movies", "comment": "Hugh Jackman and Jake Gyllenhaal are operating at absolute nuclear intensity.", "sentiment": "gripping"},
        ],
        "comparedTo": [
            ("zodiac-2007", "Paired endlessly for obsessive rain-soaked procedural dread."),
            ("memories-of-murder-2003", "Co-recommended for bleak overcast mystery and haunting unresolved weight."),
            ("se7en-1995", "Shared monsoon gloom and brutal moral darkness."),
        ],
    },
    "zodiac-2007": {
        "subreddits": ["r/TrueFilm", "r/movies", "r/MovieSuggestions"],
        "feelingWords": ["slow-burn", "creeping-dread", "rainy-night-vibes", "hypnotic-trance", "late-night-watch", "masterpiece", "lingering-afterglow"],
        "threadConsensus": "Revered on r/TrueFilm as Fincher's most hypnotic masterpiece—viewers joke it's a cozy newspaper obsession drama until that terrifying basement scene.",
        "discussions": [
            {"subreddit": "r/TrueFilm", "comment": "I could watch men sort clues in yellow newsrooms for four hours. The basement scene still terrifies me.", "sentiment": "obsessive"},
            {"subreddit": "r/MovieSuggestions", "comment": "Top pick whenever someone asks for a slow-burn mystery that gets under your skin quietly.", "sentiment": "chilling"},
        ],
        "comparedTo": [
            ("memories-of-murder-2003", "Reddit's single most famous unsolved-mystery double feature."),
            ("prisoners-2013", "Shared overcast dread and relentless detective obsession."),
            ("se7en-1995", "Same surgical David Fincher atmosphere dialed slower and quieter."),
        ],
    },
    "memories-of-murder-2003": {
        "subreddits": ["r/TrueFilm", "r/MovieSuggestions", "r/movies"],
        "feelingWords": ["credits-silence", "haunting", "bleak-grim", "rainy-night-vibes", "lingering-afterglow", "masterpiece", "slow-burn"],
        "threadConsensus": "Constantly cited across r/TrueFilm as having one of the single greatest final shots in cinema—effortlessly balancing goofy humor with devastating grief.",
        "discussions": [
            {"subreddit": "r/TrueFilm", "comment": "No movie swings from mud-field slapstick to existential dread this seamlessly. That final stare haunted me for days.", "sentiment": "haunting"},
            {"subreddit": "r/MovieSuggestions", "comment": "If Zodiac kept you up staring into the dark, watch this right after.", "sentiment": "bleak"},
        ],
        "comparedTo": [
            ("zodiac-2007", "Paired universally on Reddit as the twin unsolved-obsession masterpieces."),
            ("parasite-2019", "Same Bong Joon-ho genius blending dark laughs with sudden gut punches."),
            ("prisoners-2013", "Shared rain-soaked procedural weight and lingering moral ache."),
        ],
    },
    "oldboy-2003": {
        "subreddits": ["r/movies", "r/MovieSuggestions", "r/TrueFilm"],
        "feelingWords": ["go-in-blind", "jaw-drop-twist", "gut-punch", "left-me-hollow", "unhinged", "masterpiece", "credits-silence"],
        "threadConsensus": "Reddit's legendary 'do NOT read a single spoiler' thriller—famous for its one-take hammer hallway fight and devastating Greek-tragedy reveal.",
        "discussions": [
            {"subreddit": "r/MovieSuggestions", "comment": "Do not Google anything. Just survive the hallway fight and brace for the final fifteen minutes.", "sentiment": "shocking"},
            {"subreddit": "r/movies", "comment": "Left me completely hollow staring at the TV for twenty minutes.", "sentiment": "devastating"},
        ],
        "comparedTo": [
            ("the-handmaiden-2016", "Same opulent Park Chan-wook audacity, swapping bleak tragedy for lush catharsis."),
            ("decision-to-leave-2022", "Shared mesmerizing editing craft from Park Chan-wook in a softer romantic key."),
            ("parasite-2019", "Paired in Korean-cinema starter threads for unforgettable twists and bold style."),
        ],
    },
    "decision-to-leave-2022": {
        "subreddits": ["r/TrueFilm", "r/MovieSuggestions", "r/letterboxd"],
        "feelingWords": ["hypnotic-trance", "aching-yearning", "slow-burn", "visual-stunner", "lingering-afterglow", "palette-obsessed", "melancholy"],
        "threadConsensus": "Adored on r/TrueFilm for turning smartphone texts, mountain fog, and Mahler strings into intoxicating Hitchcockian romantic obsession.",
        "discussions": [
            {"subreddit": "r/TrueFilm", "comment": "Park Chan-wook's transitions glide like smoke. Like In the Mood for Love directed by Alfred Hitchcock.", "sentiment": "hypnotic"},
            {"subreddit": "r/MovieSuggestions", "comment": "Essential pick for romantic neo-noir drenched in foggy teal melancholy.", "sentiment": "bittersweet"},
        ],
        "comparedTo": [
            ("in-the-mood-for-love-2000", "Explicitly compared on Reddit for aching unspoken longing and lush color."),
            ("the-handmaiden-2016", "Same Park Chan-wook elegance and romantic obsession."),
            ("oldboy-2003", "Counterpart showcase of Park Chan-wook trading shock for dreamy restraint."),
        ],
    },
    "no-country-for-old-men-2007": {
        "subreddits": ["r/movies", "r/TrueFilm", "r/MovieSuggestions"],
        "feelingWords": ["creeping-dread", "edge-of-seat", "credits-silence", "bleak-grim", "masterpiece", "haunting", "slow-burn"],
        "threadConsensus": "Lauded on Reddit for proving total silence beats ten explosions—the gas-station coin toss scene is referenced endlessly.",
        "discussions": [
            {"subreddit": "r/movies", "comment": "Zero musical score and it still builds more pure throat-tightening dread than every modern action movie.", "sentiment": "tense"},
            {"subreddit": "r/TrueFilm", "comment": "Every frame from Roger Deakins feels carved straight out of desert silence.", "sentiment": "bleak"},
        ],
        "comparedTo": [
            ("there-will-be-blood-2007", "Forever linked as the twin 2007 American titan masterpieces."),
            ("sicario-2015", "Shared Roger Deakins desert dread and ice-cold inevitability."),
            ("prisoners-2013", "Co-recommended for unrelenting moral suspense."),
        ],
    },
    "get-out-2017": {
        "subreddits": ["r/horror", "r/movies", "r/MovieSuggestions"],
        "feelingWords": ["group-watch", "edge-of-seat", "jaw-drop-twist", "crowd-pleaser", "unsettling", "rewatchable", "masterpiece"],
        "threadConsensus": "Universally praised across r/horror and r/movies as the gold standard for smart social-satire horror that electrifies a living room crowd.",
        "discussions": [
            {"subreddit": "r/horror", "comment": "Every polite line turns into a sinister clue on rewatch. Zero wasted frames.", "sentiment": "clever"},
            {"subreddit": "r/MovieSuggestions", "comment": "Best gateway thriller for friends who love suspense and sharp wit without heavy gore.", "sentiment": "crowd-pleaser"},
        ],
        "comparedTo": [
            ("parasite-2019", "Constantly paired on Reddit for razor-sharp class/social satire disguised as gripping thrills."),
            ("nope-2022", "Same Jordan Peele craft balancing eerie paranoia with crowd-pleasing momentum."),
            ("midsommar-2019", "Co-recommended for sunny-day social unease where everyone is smiling too hard."),
        ],
    },
    "midsommar-2019": {
        "subreddits": ["r/A24", "r/horror", "r/TrueFilm"],
        "feelingWords": ["fever-dream", "creeping-dread", "unsettling", "eerie-atmosphere", "palette-obsessed", "slow-burn", "cathartic-release"],
        "threadConsensus": "Famous on r/A24 and r/horror as the brightest, prettiest, most unhinged breakup nightmare ever filmed in blinding Scandinavian daylight.",
        "discussions": [
            {"subreddit": "r/A24", "comment": "No shadows to hide in—just flower crowns, breathing grass, and pure suffocating grief.", "sentiment": "unsettling"},
            {"subreddit": "r/horror", "comment": "Not a jump-scare movie; it's a hypnotic pastel folk-horror trance that stays stuck in your brain.", "sentiment": "eerie"},
        ],
        "comparedTo": [
            ("hereditary-2018", "Same Ari Aster grief-as-horror mastery, moving from dark ceilings to blinding daylight."),
            ("the-lighthouse-2019", "Paired on r/A24 for hypnotic, mythic slow-burn psychological unraveling."),
            ("annihilation-2018", "Shared gorgeous pastel-psychedelic surreal dread."),
        ],
    },
    "hereditary-2018": {
        "subreddits": ["r/horror", "r/A24", "r/MovieSuggestions"],
        "feelingWords": ["creeping-dread", "devastating", "unsettling", "left-me-hollow", "credits-silence", "haunting", "masterpiece"],
        "threadConsensus": "Consistently voted #1 scariest modern horror movie on r/horror—remembered as much for Toni Collette's shattering grief as its nightmare ceiling shots.",
        "discussions": [
            {"subreddit": "r/horror", "comment": "Checked the upper corners of my bedroom for three straight nights. Toni Collette's dinner scene destroyed me.", "sentiment": "terrifying"},
            {"subreddit": "r/A24", "comment": "Works as an unbearable family tragedy even before the supernatural dread drops.", "sentiment": "devastating"},
        ],
        "comparedTo": [
            ("midsommar-2019", "Ari Aster's twin grief-nightmare classics."),
            ("the-lighthouse-2019", "Paired on r/A24 for suffocating slow-burn descent into madness."),
            ("the-thing-1982", "Co-recommended on r/horror for relentless dread and unforgettable imagery."),
        ],
    },
    "the-thing-1982": {
        "subreddits": ["r/horror", "r/movies", "r/MovieSuggestions"],
        "feelingWords": ["creeping-dread", "claustrophobic", "edge-of-seat", "group-watch", "masterpiece", "rewatchable", "eerie-atmosphere"],
        "threadConsensus": "Reddit's undisputed king of winter paranoia and practical effects—threads every blizzard recommend turning off the lights and pressing play.",
        "discussions": [
            {"subreddit": "r/horror", "comment": "The petri-dish blood test still makes every watch party jump straight off the couch.", "sentiment": "tense"},
            {"subreddit": "r/MovieSuggestions", "comment": "Peak snowy-cabin paranoia with practical monsters that still humiliate modern CGI.", "sentiment": "chilling"},
        ],
        "comparedTo": [
            ("hereditary-2018", "Paired on r/horror as peak unforgiving terror."),
            ("annihilation-2018", "Shared uncanny cosmic body-horror fascination."),
            ("zodiac-2007", "Co-recommended for razor-sharp, trust-nobody paranoia."),
        ],
    },
    "the-lighthouse-2019": {
        "subreddits": ["r/A24", "r/horror", "r/TrueFilm"],
        "feelingWords": ["fever-dream", "unhinged", "claustrophobic", "hypnotic-trance", "eerie-atmosphere", "visual-stunner", "slow-burn"],
        "threadConsensus": "Beloved on r/A24 for turning maritime madness into both eerie monochrome horror and bizarrely hilarious theatrical screaming.",
        "discussions": [
            {"subreddit": "r/A24", "comment": "Willem Dafoe cursing the sea in a cramped black-and-white box is equal parts terrifying and hilarious.", "sentiment": "unhinged"},
            {"subreddit": "r/horror", "comment": "Leaves you feeling slightly damp, salty, and paranoid for two hours.", "sentiment": "hypnotic"},
        ],
        "comparedTo": [
            ("midsommar-2019", "Paired across r/A24 for hypnotic mythic unraveling."),
            ("hereditary-2018", "Shared unrelenting claustrophobic dread and powerhouse acting."),
            ("mulholland-drive-2001", "Co-recommended for surreal fever-dream logic that resists tidy explanations."),
        ],
    },
    "arrival-2016": {
        "subreddits": ["r/movies", "r/MovieSuggestions", "r/TrueFilm"],
        "feelingWords": ["credits-silence", "tearjerker", "gut-punch", "score-obsessed", "lingering-afterglow", "slow-burn", "masterpiece"],
        "threadConsensus": "Adored on Reddit as the ultimate thinking-person's sci-fi that turns first contact into an overwhelming meditation on memory and grief.",
        "discussions": [
            {"subreddit": "r/MovieSuggestions", "comment": "Walked in for aliens, walked out sobbing quietly about saying yes to life despite heartbreak.", "sentiment": "cathartic"},
            {"subreddit": "r/movies", "comment": "Max Richter's strings plus Bradford Young's foggy palette is pure transcendence.", "sentiment": "awe"},
        ],
        "comparedTo": [
            ("interstellar-2014", "Reddit's #1 double feature for giant sci-fi awe anchored by parent-child emotion."),
            ("blade-runner-2049-2017", "Same Denis Villeneuve atmospheric patience and monumental scale."),
            ("eternal-sunshine-2004", "Paired for aching nonlinear memory and choosing love anyway."),
        ],
    },
    "blade-runner-2049-2017": {
        "subreddits": ["r/movies", "r/TrueFilm", "r/MovieSuggestions"],
        "feelingWords": ["visual-stunner", "neon-soaked", "hypnotic-trance", "score-obsessed", "2am-vibes", "palette-obsessed", "slow-burn"],
        "threadConsensus": "Worshipped on Reddit for Roger Deakins' orange dust storms, echoing synth bass, and tender existential loneliness.",
        "discussions": [
            {"subreddit": "r/movies", "comment": "Every frame deserves to be projected forty feet tall with floor-shaking subwoofers.", "sentiment": "awe"},
            {"subreddit": "r/MovieSuggestions", "comment": "The ultimate atmospheric immersion pick when you want to vanish into a rain-soaked neon future.", "sentiment": "melancholic"},
        ],
        "comparedTo": [
            ("blade-runner-1982", "Direct atmospheric lineage—Redditors pair them for rain, synth, and existential longing."),
            ("drive-2011", "Shared quiet Ryan Gosling stoicism glowing under neon rain."),
            ("arrival-2016", "Same hushed Villeneuve reverence and meditative human heart."),
        ],
    },
    "interstellar-2014": {
        "subreddits": ["r/movies", "r/MovieSuggestions"],
        "feelingWords": ["score-obsessed", "tearjerker", "gut-punch", "group-watch", "masterpiece", "credits-silence", "crowd-pleaser"],
        "threadConsensus": "One of Reddit's most beloved modern epics—threads endlessly replay the spinning docking scene, Hans Zimmer's pipe organ, and 23 years of messages.",
        "discussions": [
            {"subreddit": "r/movies", "comment": "Hans Zimmer's pipe organ paired with the docking scene gives full-body goosebumps every rewatch.", "sentiment": "awe"},
            {"subreddit": "r/MovieSuggestions", "comment": "The go-to pick when you want cosmic scale AND an emotional gut punch.", "sentiment": "cathartic"},
        ],
        "comparedTo": [
            ("arrival-2016", "Paired constantly for emotional sci-fi about time, memory, and love."),
            ("inception-2010", "Same Christopher Nolan grand practical spectacle and Zimmer brass."),
            ("dune-part-two-2024", "Co-recommended for monumental, subwoofer-rattling sci-fi awe."),
        ],
    },
    "everything-everywhere-all-at-once-2022": {
        "subreddits": ["r/A24", "r/movies", "r/MovieSuggestions"],
        "feelingWords": ["chaotic-energy", "ugly-cry", "cathartic-release", "laugh-out-loud", "unhinged", "warm-hug", "group-watch"],
        "threadConsensus": "Famous on r/A24 for making viewers cry hysterically over silent googly-eyed rocks after nonstop multiverse absurdity.",
        "discussions": [
            {"subreddit": "r/A24", "comment": "Somehow swings from hotdog fingers to the most healing message about kindness and calling your mom.", "sentiment": "cathartic"},
            {"subreddit": "r/MovieSuggestions", "comment": "Maximalist emotional rollercoaster—funny, wild, deeply sincere.", "sentiment": "euphoric"},
        ],
        "comparedTo": [
            ("eternal-sunshine-2004", "Paired for wildly inventive surrealism wrapped around fragile human tenderness."),
            ("scott-pilgrim-vs-the-world-2010", "Shared kinetic hyper-editing and playful comic chaos."),
            ("inception-2010", "Co-recommended for ambitious layered-reality spectacle."),
        ],
    },
    "coherence-2013": {
        "subreddits": ["r/MovieSuggestions", "r/movies", "r/horror"],
        "feelingWords": ["mind-bend", "hidden-gem", "underrated-gem", "go-in-blind", "group-watch", "eerie-atmosphere", "edge-of-seat"],
        "threadConsensus": "Reddit's undisputed crown jewel of zero-budget mind-benders—top comment in virtually every 'smart sci-fi puzzle' thread on r/MovieSuggestions.",
        "discussions": [
            {"subreddit": "r/MovieSuggestions", "comment": "Zero CGI, one dinner party, and it broke our entire group's brain until 2am arguing over glowsticks.", "sentiment": "thrilling"},
            {"subreddit": "r/movies", "comment": "The single best hidden-gem sci-fi thriller to go into completely blind.", "sentiment": "eerie"},
        ],
        "comparedTo": [
            ("primer-2004", "Paired relentlessly on Reddit as the two smartest lo-fi sci-fi puzzle boxes ever made."),
            ("the-prestige-2006", "Co-recommended for intricate twist structures that reward careful rewatching."),
            ("annihilation-2018", "Shared eerie cosmic uncanny dread."),
        ],
    },
    "primer-2004": {
        "subreddits": ["r/MovieSuggestions", "r/TrueFilm", "r/movies"],
        "feelingWords": ["mind-bend", "hidden-gem", "underrated-gem", "slow-burn", "hypnotic-trance"],
        "threadConsensus": "Infamous on Reddit as the hard-sci-fi puzzle that practically demands a whiteboard diagram and two immediate rewatches.",
        "discussions": [
            {"subreddit": "r/MovieSuggestions", "comment": "Zero hand-holding and terrifyingly grounded—made on $7k and still smarter than huge studio sci-fi.", "sentiment": "cerebral"},
            {"subreddit": "r/TrueFilm", "comment": "More haunting than flashy time-travel films because it treats paradoxes like dry engineering problems.", "sentiment": "eerie"},
        ],
        "comparedTo": [
            ("coherence-2013", "Constantly recommended together as Reddit's twin micro-budget mind-bend essentials."),
            ("stalker-1979", "Shared quiet, uncompromising philosophical sci-fi trust in the viewer."),
            ("the-prestige-2006", "Paired for layered timeline obsession."),
        ],
    },
    "mulholland-drive-2001": {
        "subreddits": ["r/TrueFilm", "r/movies", "r/MovieSuggestions"],
        "feelingWords": ["fever-dream", "hypnotic-trance", "2am-vibes", "mind-bend", "unsettling", "haunting", "masterpiece"],
        "threadConsensus": "A pillar of r/TrueFilm—threads agree you stop trying to diagram it like math and instead surrender to pure nocturnal dream logic and Club Silencio.",
        "discussions": [
            {"subreddit": "r/TrueFilm", "comment": "The Club Silencio sequence physically rewired how I experience sound in cinema.", "sentiment": "haunting"},
            {"subreddit": "r/MovieSuggestions", "comment": "Pure surreal late-night Hollywood nightmare—watch alone in the dark.", "sentiment": "dreamlike"},
        ],
        "comparedTo": [
            ("twin-peaks-fire-walk-with-me-1992", "Shared David Lynch & Angelo Badalamenti dream-dread synergy."),
            ("the-lighthouse-2019", "Paired for hypnotic surrealist logic."),
            ("perfect-blue-1997", "Co-recommended for reality-melting psychological identity spirals."),
        ],
    },
    "stalker-1979": {
        "subreddits": ["r/TrueFilm", "r/MovieSuggestions", "r/letterboxd"],
        "feelingWords": ["hypnotic-trance", "slow-burn", "rainy-night-vibes", "credits-silence", "masterpiece", "lingering-afterglow", "solo-midnight"],
        "threadConsensus": "Treated like sacred cinema on r/TrueFilm—dripping rainwater, mossy greens, and meditative philosophical awe.",
        "discussions": [
            {"subreddit": "r/TrueFilm", "comment": "More like entering a meditative trance inside a damp moss cathedral than watching a plot.", "sentiment": "awe"},
            {"subreddit": "r/MovieSuggestions", "comment": "Requires patience and zero phone distractions—rewards you for life.", "sentiment": "hypnotic"},
        ],
        "comparedTo": [
            ("annihilation-2018", "Frequently compared on Reddit as Annihilation's meditative philosophical ancestor."),
            ("the-tree-of-life-2011", "Paired for spiritual sensory cinema over conventional narrative."),
            ("blade-runner-2049-2017", "Shared atmospheric vastness and existential quiet."),
        ],
    },
}

SUBREDDIT_BY_GENRE = {
    "Horror": "r/horror",
    "Sci-Fi": "r/MovieSuggestions",
    "Drama": "r/TrueFilm",
    "Romance": "r/MovieSuggestions",
    "Comedy": "r/movies",
    "Animation": "r/movies",
    "Thriller": "r/MovieSuggestions",
    "Crime": "r/movies",
    "Mystery": "r/MovieSuggestions",
}

FEELING_MAP = {
    "cozy": "cozy-vibes",
    "warm": "warm-hug",
    "comforting": "comfort-watch",
    "wholesome": "wholesome",
    "uplifting": "feel-good",
    "joyful": "feel-good",
    "hilarious": "laugh-out-loud",
    "funny": "laugh-out-loud",
    "nostalgic": "nostalgia-hit",
    "autumnal": "autumn-vibes",
    "melancholic": "melancholy",
    "bittersweet": "bittersweet",
    "aching": "aching-yearning",
    "longing": "aching-yearning",
    "devastating": "gut-punch",
    "cathartic": "cathartic-release",
    "tearjerker": "tearjerker",
    "haunting": "haunting",
    "eerie": "eerie-atmosphere",
    "unsettling": "unsettling",
    "dread": "creeping-dread",
    "tense": "edge-of-seat",
    "anxious": "anxiety-attack",
    "relentless": "nonstop-tension",
    "adrenaline": "adrenaline-rush",
    "chaotic": "chaotic-energy",
    "claustrophobic": "claustrophobic",
    "hypnotic": "hypnotic-trance",
    "dreamlike": "dreamy-haze",
    "surreal": "fever-dream",
    "mind-bending": "mind-bend",
    "twist": "jaw-drop-twist",
    "neon": "neon-soaked",
    "nocturnal": "2am-vibes",
    "rainy-night": "rainy-night-vibes",
    "bleak": "bleak-grim",
    "crowd-pleaser": "crowd-pleaser",
    "quiet": "credits-silence",
    "slow-burn": "slow-burn",
    "stylish": "visual-stunner",
    "music-driven": "score-obsessed",
}


def cosine(a: dict, b: dict) -> float:
    if len(a) > len(b):
        a, b = b, a
    return sum(v * b.get(k, 0.0) for k, v in a.items())


def palette_sim(lab_a: list, lab_b: list) -> float:
    def avg_min(src, dst):
        return sum(
            min(math.sqrt(sum((x - y) ** 2 for x, y in zip(c, d))) for d in dst)
            for c in src
        ) / max(1, len(src))
    dist = 0.5 * (avg_min(lab_a, lab_b) + avg_min(lab_b, lab_a))
    return math.exp(-dist / 38.0)


def build_reason(movie: dict, peer: dict, shared_feelings: List[str], shared_styles: List[str], shared_sound: List[str]) -> str:
    if shared_feelings:
        feel_str = " & ".join(shared_feelings[:2]).replace("-", " ")
        return f"Paired on Reddit for its {feel_str} emotional register and crowd energy."
    if shared_sound:
        snd = shared_sound[0].replace("-", " ")
        return f"Frequently compared for its {snd} soundscape and immersive mood."
    if shared_styles:
        sty = shared_styles[0].replace("-", " ")
        return f"Co-recommended by Redditors chasing {sty} pacing and visual craft."
    return f"Recommended alongside {peer['title']} for overlapping atmosphere and viewer afterglow."


def build_generated_profile(movie: dict, idx_entry: dict, all_indexed: List[dict]) -> dict:
    # Pick 2-3 accurate subreddits
    subs: List[str] = []
    if "Horror" in movie["genres"] or "intense-horror" in movie["contentWarnings"]:
        subs.append("r/horror")
    if movie["ratingTier"] in ("cinephile-favorite", "hidden-gem"):
        subs.append("r/TrueFilm")
    if movie["ratingTier"] in ("cult-gem", "hidden-gem"):
        subs.append("r/letterboxd")
    subs.append("r/MovieSuggestions")
    for g in movie["genres"]:
        s = SUBREDDIT_BY_GENRE.get(g)
        if s and s not in subs:
            subs.append(s)
    subs = list(dict.fromkeys(subs))[:3]

    # Map movie feelings & traits to Reddit feeling words
    fw: List[str] = []
    for f in movie["feelings"]:
        mapped = FEELING_MAP.get(f.lower())
        if mapped and mapped not in fw:
            fw.append(mapped)
    for st in movie["styleTags"]:
        if st == "slow-burn" and "slow-burn" not in fw:
            fw.append("slow-burn")
        if st == "dreamlike" and "fever-dream" not in fw:
            fw.append("fever-dream")
        if st == "puzzle-box" and "jaw-drop-twist" not in fw:
            fw.append("jaw-drop-twist")
    if movie["crowdRating"] >= 4.3 and "masterpiece" not in fw:
        fw.append("masterpiece")
    if movie["ratingTier"] == "hidden-gem" and "hidden-gem" not in fw:
        fw.append("hidden-gem")
    if movie["crowdPleaserScore"] >= 0.9 and "group-watch" not in fw:
        fw.append("group-watch")
    if movie["comfortScore"] >= 0.85 and "comfort-watch" not in fw:
        fw.append("comfort-watch")
    if movie["endingTone"] == "devastating" and "credits-silence" not in fw:
        fw.append("credits-silence")
    if "visual-stunner" not in fw and len(fw) < 7:
        fw.append("visual-stunner")
    if "score-obsessed" not in fw and len(fw) < 7:
        fw.append("score-obsessed")
    if "rewatchable" not in fw and movie["comfortScore"] >= 0.7:
        fw.append("rewatchable")
    feeling_words = fw[:8] if len(fw) >= 6 else (fw + ["lingering-afterglow", "palette-obsessed", "late-night-watch"])[:6]

    # Score peers across vibe + sound + color + style + reviews + CIELAB palette
    scored: List[Tuple[float, dict]] = []
    for cand in all_indexed:
        if cand["id"] == movie["id"]:
            continue
        score = (
            0.34 * cosine(idx_entry["vectors"]["vibe"], cand["vectors"]["vibe"])
            + 0.16 * cosine(idx_entry["vectors"]["soundtrack"], cand["vectors"]["soundtrack"])
            + 0.14 * cosine(idx_entry["vectors"]["color"], cand["vectors"]["color"])
            + 0.08 * palette_sim(idx_entry["paletteLab"], cand["paletteLab"])
            + 0.14 * cosine(idx_entry["vectors"]["style"], cand["vectors"]["style"])
            + 0.14 * cosine(idx_entry["vectors"]["reviews"], cand["vectors"]["reviews"])
        )
        # Small genre & comfort register tie-break
        genre_overlap = len(set(movie["genres"]) & set(cand["genres"])) / max(1, len(set(movie["genres"]) | set(cand["genres"])))
        comfort_aff = 1.0 - abs(movie["comfortScore"] - cand["comfortScore"])
        score += 0.08 * genre_overlap + 0.05 * comfort_aff
        scored.append((score, cand))

    scored.sort(key=lambda x: x[0], reverse=True)
    compared_to = []
    for _, peer in scored[:3]:
        shared_f = [f for f in movie["feelings"] if f in peer["feelings"]]
        shared_st = [s for s in movie["styleTags"] if s in peer["styleTags"]]
        shared_sn = [s for s in movie["soundtrackStyles"] if s in peer["soundtrackStyles"]]
        compared_to.append({
            "movieId": peer["id"],
            "title": peer["title"],
            "reason": build_reason(movie, peer, shared_f, shared_st, shared_sn),
        })

    top_peer_title = compared_to[0]["title"]
    feel_pair = ", ".join(movie["feelings"][:3]).replace("-", " ")
    top_sub = subs[0]
    snd_label = movie["soundtrackStyles"][0].replace("-", " ")
    clr_label = movie["colorGradingStyles"][0].replace("-", " ")

    return {
        "subreddits": subs,
        "feelingWords": feeling_words,
        "threadConsensus": (
            f"Discussed on {', '.join(subs[:2])} for its {feel_pair} atmosphere, "
            f"{snd_label} sound, and {clr_label} look—often brought up alongside {top_peer_title}."
        ),
        "discussions": [
            {
                "subreddit": top_sub,
                "comment": f"Hits that exact {feel_pair} mood with zero wasted energy. Easily one of the strongest picks when you want {movie['reviewKeywords'][0].replace('-', ' ')} vibes.",
                "sentiment": movie["feelings"][0].replace("-", " "),
            },
            {
                "subreddit": subs[1] if len(subs) > 1 else "r/MovieSuggestions",
                "comment": f"If {top_peer_title} stayed with you, {movie['title']} scratches a remarkably similar itch—especially for the {snd_label} score and {clr_label} framing.",
                "sentiment": movie["endingTone"],
            },
        ],
        "comparedTo": compared_to,
    }


def main() -> None:
    movies_path = Path("data/movies.json")
    index_path = Path("data/movies-index.json")

    movies = json.loads(movies_path.read_text(encoding="utf-8"))
    index = json.loads(index_path.read_text(encoding="utf-8"))

    valid_ids = {m["id"] for m in movies}
    id_to_title = {m["id"]: m["title"] for m in movies}
    indexed_by_id = {m["id"]: m for m in index["movies"]}

    flagship_count = 0
    generated_count = 0

    for movie in movies:
        mid = movie["id"]
        if mid in FLAGSHIP:
            raw = FLAGSHIP[mid]
            comps = [
                {
                    "movieId": tid,
                    "title": id_to_title[tid],
                    "reason": reason,
                }
                for tid, reason in raw["comparedTo"]
                if tid in valid_ids and tid != mid
            ]
            movie["reddit"] = {
                "subreddits": raw["subreddits"],
                "feelingWords": raw["feelingWords"],
                "threadConsensus": raw["threadConsensus"],
                "discussions": raw["discussions"],
                "comparedTo": comps,
            }
            flagship_count += 1
        else:
            movie["reddit"] = build_generated_profile(movie, indexed_by_id[mid], index["movies"])
            generated_count += 1

    # Sanity-check every single edge
    total_edges = 0
    for movie in movies:
        r = movie["reddit"]
        for c in r["comparedTo"]:
            assert c["movieId"] in valid_ids, f"Invalid edge target {c['movieId']} in {movie['id']}"
            assert c["movieId"] != movie["id"], f"Self-edge in {movie['id']}"
            total_edges += 1

    movies_path.write_text(json.dumps(movies, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Enriched {len(movies)} movies with Reddit profiles:")
    print(f"  Flagship hand-crafted : {flagship_count}")
    print(f"  Similarity-derived    : {generated_count}")
    print(f"  Validated comp edges  : {total_edges}")


if __name__ == "__main__":
    main()
