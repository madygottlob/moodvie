import { NextResponse } from "next/server";
import { searchMovies, type SearchAisle } from "@/lib/matcher";

const VALID_AISLES = new Set<SearchAisle>([
  "top-rated",
  "romance",
  "thrillers",
  "comedy",
  "scifi",
  "horror",
]);

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q") ?? "";
  const rawAisle = (searchParams.get("aisle") ?? "top-rated") as SearchAisle;
  const aisle: SearchAisle = VALID_AISLES.has(rawAisle) ? rawAisle : "top-rated";

  const defaultLimit = query.trim() ? 16 : 24;
  const parsedLimit = Number(searchParams.get("limit"));
  const limit = Number.isFinite(parsedLimit)
    ? Math.max(1, Math.min(40, Math.round(parsedLimit)))
    : defaultLimit;

  const results = searchMovies(query, limit, aisle);
  return NextResponse.json({ results, aisle }, { status: 200 });
}
