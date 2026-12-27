import { NextResponse } from "next/server";
import { getCatalogStats } from "@/lib/matcher";

export async function GET() {
  return NextResponse.json(getCatalogStats(), { status: 200 });
}
