import { NextResponse } from "next/server";
import { z } from "zod";
import { inngest } from "@/inngest/client";
import { meetingUploadedEvent } from "@/inngest/events";
import { isAuthenticated } from "@/lib/auth-server";

const dispatchSchema = z.object({
  meetingId: z.string().min(1),
  organizationId: z.string().min(1),
  reason: z.enum(["upload", "live_recording", "requeue"]).default("upload"),
});

export async function POST(request: Request) {
  const authed = await isAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = dispatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid dispatch payload", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  try {
    await inngest.send(meetingUploadedEvent.create(parsed.data));
    return NextResponse.json({ ok: true, dispatched: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to dispatch pipeline";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
