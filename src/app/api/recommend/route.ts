import { NextResponse } from "next/server";
import { recommendSingleMovie } from "@/lib/matcher";
import type { RecommendationRequest } from "@/types/movie";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<RecommendationRequest>;

    const req: RecommendationRequest = {
      feelingsText: typeof body.feelingsText === "string" ? body.feelingsText.slice(0, 600) : "",
      feelingTags: Array.isArray(body.feelingTags)
        ? body.feelingTags.filter((t): t is string => typeof t === "string").slice(0, 20)
        : [],
      groupSize:
        typeof body.groupSize === "number" && Number.isFinite(body.groupSize)
          ? Math.max(1, Math.min(20, Math.round(body.groupSize)))
          : 1,
      groupPreferences: body.groupPreferences ?? {},
      craftPreferences: body.craftPreferences ?? {},
      seedMovieId: typeof body.seedMovieId === "string" ? body.seedMovieId : undefined,
      seedMovieTitle:
        typeof body.seedMovieTitle === "string" ? body.seedMovieTitle.slice(0, 120) : undefined,
      seedAspects: Array.isArray(body.seedAspects) ? body.seedAspects : undefined,
      excludedIds: Array.isArray(body.excludedIds)
        ? body.excludedIds.filter((id): id is string => typeof id === "string")
        : [],
      swapFeedback: body.swapFeedback,
    };

    const result = recommendSingleMovie(req);
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    console.error("POST /api/recommend error:", err);
    return NextResponse.json(
      { error: "Unable to compute your recommendation. Please check your request." },
      { status: 400 }
    );
  }
}
