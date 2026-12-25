"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { inngest } from "@/inngest/client";
import { meetingProcessingRequested } from "@/inngest/events";
import { QueueMeetingProcessingInputSchema } from "@/lib/contracts/meeting";
import { fetchAuthQuery, isAuthenticated } from "@/lib/auth-server";
import { api } from "@convex/_generated/api";
import { captureError } from "@/lib/sentry";

const ActionResultSchema = z.discriminatedUnion("ok", [
  z.object({ ok: z.literal(true), eventId: z.string() }),
  z.object({ ok: z.literal(false), error: z.string() }),
]);

export type QueueActionResult = z.infer<typeof ActionResultSchema>;

export async function queueMeetingProcessingAction(input: {
  meetingId: string;
  processingVersion: number;
}): Promise<QueueActionResult> {
  try {
    const parsed = QueueMeetingProcessingInputSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: "Invalid meeting processing payload." };
    }

    const authed = await isAuthenticated();
    if (!authed) {
      return { ok: false, error: "Please sign in to queue processing." };
    }

    const user = await fetchAuthQuery(api.auth.getCurrentUser, {});
    if (!user?._id) {
      return { ok: false, error: "Unable to resolve authenticated account." };
    }

    const { ids } = await inngest.send({
      name: meetingProcessingRequested.name,
      data: {
        meetingId: parsed.data.meetingId,
        userId: String(user._id),
        processingVersion: parsed.data.processingVersion,
      },
    });

    revalidatePath("/dashboard");
    revalidatePath(`/meetings/${parsed.data.meetingId}`);

    return { ok: true, eventId: ids[0] ?? "queued" };
  } catch (error) {
    captureError(error, { action: "queueMeetingProcessingAction" });
    return {
      ok: false,
      error: "Failed to enqueue background processing. Please try again.",
    };
  }
}
