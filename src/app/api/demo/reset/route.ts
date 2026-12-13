import { NextResponse } from "next/server";
import { resetDemo } from "@/lib/pledges";

/** POST /api/demo/reset — re-locks the filter and restores seed numbers for endless rehearsals. */
export async function POST() {
  try {
    await resetDemo();
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
