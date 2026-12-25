import { describe, expect, it } from "vitest";
import {
  ActionItemSchema,
  CreateMeetingFormSchema,
  groundMeetingAnalysis,
  AssemblyAIWebhookSchema,
} from "@/lib/contracts/meeting";

describe("groundMeetingAnalysis", () => {
  it("keeps verified utterance IDs and removes hallucinated ones", () => {
    const valid = new Set(["utt_001", "utt_002"]);
    const result = groundMeetingAnalysis(
      {
        summary: "Aligned on launch scope.",
        decisions: [
          {
            title: "Ship v1 this week",
            description: "Keep scope focused on upload to approval.",
            evidenceUtteranceIds: ["utt_001", "utt_999"],
          },
          {
            title: "Unbacked decision",
            description: "Should be dropped.",
            evidenceUtteranceIds: ["utt_888"],
          },
        ],
        actionItems: [
          {
            title: "Verify webhook secret",
            description: "Check HMAC/header verification.",
            assigneeName: null,
            dueDate: null,
            originalDeadlineText: null,
            priority: "high",
            evidenceUtteranceIds: ["utt_002", "utt_002", "utt_777"],
          },
        ],
      },
      valid,
    );

    expect(result.decisions).toHaveLength(1);
    expect(result.decisions[0]?.evidenceUtteranceIds).toEqual(["utt_001"]);
    expect(result.actionItems).toHaveLength(1);
    expect(result.actionItems[0]?.evidenceUtteranceIds).toEqual(["utt_002"]);
    expect(result.actionItems[0]?.assigneeName).toBeNull();
    expect(result.actionItems[0]?.dueDate).toBeNull();
    expect(result.ungroundedWarnings).toHaveLength(3);
  });

  it("drops action items with zero valid evidence", () => {
    const result = groundMeetingAnalysis(
      {
        summary: "Brief check-in.",
        decisions: [],
        actionItems: [
          {
            title: "Hallucinated task",
            description: "Never mentioned.",
            assigneeName: "Ghost",
            dueDate: "2026-12-30",
            originalDeadlineText: "Friday",
            priority: "low",
            evidenceUtteranceIds: ["utt_404"],
          },
        ],
      },
      new Set(["utt_001"]),
    );

    expect(result.actionItems).toHaveLength(0);
    expect(result.ungroundedWarnings[0]).toContain("Hallucinated task");
  });
});

describe("Zod contracts", () => {
  it("validates ISO dueDate and nullable owner on ActionItemSchema", () => {
    const parsed = ActionItemSchema.safeParse({
      title: "Confirm venue",
      description: "Follow up with facilities.",
      assigneeName: null,
      dueDate: "2026-12-30",
      originalDeadlineText: "by Dec 30",
      priority: "high",
      evidenceUtteranceIds: ["utt_006"],
    });
    expect(parsed.success).toBe(true);

    const invalidDate = ActionItemSchema.safeParse({
      title: "Confirm venue",
      description: "Follow up with facilities.",
      assigneeName: null,
      dueDate: "next Tuesday",
      originalDeadlineText: "next Tuesday",
      priority: "high",
      evidenceUtteranceIds: ["utt_006"],
    });
    expect(invalidDate.success).toBe(false);
  });

  it("validates CreateMeetingFormSchema title bounds", () => {
    expect(CreateMeetingFormSchema.safeParse({ title: "A" }).success).toBe(false);
    expect(
      CreateMeetingFormSchema.safeParse({
        title: "Q1 Planning",
        meetingDate: "2026-12-25",
      }).success,
    ).toBe(true);
  });

  it("validates AssemblyAIWebhookSchema payload", () => {
    expect(
      AssemblyAIWebhookSchema.safeParse({
        transcript_id: "tr_123",
        status: "completed",
      }).success,
    ).toBe(true);
    expect(
      AssemblyAIWebhookSchema.safeParse({
        transcript_id: "",
        status: "unknown",
      }).success,
    ).toBe(false);
  });
});
