import { NextResponse } from "next/server";
import { getWatchAvailability } from "@/lib/watchProviders";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const title = (searchParams.get("title") ?? "").trim();
  const id = (searchParams.get("id") ?? "").trim();
  const year = Number(searchParams.get("year")) || 2000;

  if (!title) {
    return NextResponse.json({ error: "Missing title parameter" }, { status: 400 });
  }

  const availability = await getWatchAvailability(id, title, year);
  return NextResponse.json(availability, { status: 200 });
}
