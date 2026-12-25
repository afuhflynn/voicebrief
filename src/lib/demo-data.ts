import type {
  ActionItemPriority,
  ActionItemStatus,
  DecisionStatus,
  MeetingStatus,
  ProcessingStage,
} from "@/lib/contracts/meeting";

export interface DemoUtterance {
  externalId: string;
  speakerId: string;
  speakerName: string;
  text: string;
  startMs: number;
  endMs: number;
  confidence: number;
}

export interface DemoDecision {
  id: string;
  title: string;
  description: string;
  evidenceUtteranceIds: string[];
  status: DecisionStatus;
}

export interface DemoActionItem {
  id: string;
  meetingId: string;
  meetingTitle: string;
  title: string;
  description: string;
  assigneeName: string | null;
  dueDate: string | null;
  originalDeadlineText: string | null;
  priority: ActionItemPriority;
  status: ActionItemStatus;
  evidenceUtteranceIds: string[];
}

export interface DemoProcessingStep {
  id: string;
  stage: ProcessingStage;
  label: string;
  detail: string;
  durationMs: number;
  status: "completed" | "running" | "pending";
}

export interface DemoMeeting {
  id: string;
  title: string;
  meetingDate: string;
  audioFilename: string;
  durationMs: number;
  status: MeetingStatus;
  speakerCount: number;
  summary: string;
  utterances: DemoUtterance[];
  decisions: DemoDecision[];
  actionItems: DemoActionItem[];
  processingSteps: DemoProcessingStep[];
}

export const DEMO_MEETINGS: DemoMeeting[] = [
  {
    id: "mtg_workshop_q1",
    title: "Q1 Developer Workshop Planning",
    meetingDate: "2026-12-23",
    audioFilename: "q1-workshop-planning.m4a",
    durationMs: 284000,
    status: "ready",
    speakerCount: 3,
    summary:
      "The organising team aligned on the January developer workshop format, registration workflow, invited speaker outreach, and rehearsal schedule. Rehearsal is locked for January 12 while the final physical venue remains unconfirmed pending campus capacity approval. No owner was confirmed for venue sign-off yet.",
    utterances: [
      {
        externalId: "utt_001",
        speakerId: "A",
        speakerName: "Sarah Chen",
        text: "Let's keep this tight. We need three things settled for the January workshop: registration, the keynote speaker confirmation, and a firm rehearsal date.",
        startMs: 4200,
        endMs: 14800,
        confidence: 0.98,
      },
      {
        externalId: "utt_002",
        speakerId: "B",
        speakerName: "David Okafor",
        text: "I can email Maya today to confirm her keynote slot and ask for her slide deck outline by the first week of January.",
        startMs: 15900,
        endMs: 25300,
        confidence: 0.97,
      },
      {
        externalId: "utt_003",
        speakerId: "A",
        speakerName: "Sarah Chen",
        text: "Great, thanks David. I'll build the registration form and include dietary preferences plus experience level so we can group breakout tables properly.",
        startMs: 26800,
        endMs: 38400,
        confidence: 0.99,
      },
      {
        externalId: "utt_004",
        speakerId: "C",
        speakerName: "Nadia Benali",
        text: "Wait—when are we doing the dry run? If we wait until the week of the event we won't have time to fix the live Convex demo script.",
        startMs: 41200,
        endMs: 51600,
        confidence: 0.96,
      },
      {
        externalId: "utt_005",
        speakerId: "A",
        speakerName: "Sarah Chen",
        text: "Agreed. Let's lock the full technical rehearsal for January 12 at 2 PM so everyone has a full buffer before attendees arrive.",
        startMs: 52900,
        endMs: 63400,
        confidence: 0.98,
      },
      {
        externalId: "utt_006",
        speakerId: "B",
        speakerName: "David Okafor",
        text: "January 12 works for me. What about the auditorium? Facilities still hasn't replied on whether we get Room 204 or the atrium.",
        startMs: 65100,
        endMs: 74900,
        confidence: 0.95,
      },
      {
        externalId: "utt_007",
        speakerId: "C",
        speakerName: "Nadia Benali",
        text: "Let's continue preparations as planned while the venue remains unconfirmed, and we'll hold off printing physical signage until facilities signs off.",
        startMs: 76300,
        endMs: 88100,
        confidence: 0.97,
      },
      {
        externalId: "utt_008",
        speakerId: "A",
        speakerName: "Sarah Chen",
        text: "Smart. Someone should chase facilities to confirm the venue before publishing the calendar invite, though let's decide who owns that after this call.",
        startMs: 89600,
        endMs: 101200,
        confidence: 0.98,
      },
      {
        externalId: "utt_009",
        speakerId: "C",
        speakerName: "Nadia Benali",
        text: "I'll also draft the attendee prep checklist with the Node and pnpm prerequisites so people don't spend the first twenty minutes installing packages.",
        startMs: 104400,
        endMs: 116800,
        confidence: 0.99,
      },
      {
        externalId: "utt_010",
        speakerId: "B",
        speakerName: "David Okafor",
        text: "Once registration goes live, we should cap seats at 60 so mentors can actually help everyone debug during the hands-on block.",
        startMs: 119200,
        endMs: 129500,
        confidence: 0.97,
      },
      {
        externalId: "utt_011",
        speakerId: "A",
        speakerName: "Sarah Chen",
        text: "Locked—60 seats max with an automatic waitlist. I'll aim to share the registration draft by December 30.",
        startMs: 131000,
        endMs: 141300,
        confidence: 0.98,
      },
    ],
    decisions: [
      {
        id: "dec_001",
        title: "Lock technical rehearsal for January 12",
        description:
          "The team agreed to run a full dry run on January 12 at 2 PM to give enough buffer to verify the live demo script.",
        evidenceUtteranceIds: ["utt_004", "utt_005", "utt_006"],
        status: "accepted",
      },
      {
        id: "dec_002",
        title: "Proceed with prep while venue stays unconfirmed",
        description:
          "Continue workshop planning now, but hold physical signage printing until facilities approves Room 204 or the atrium.",
        evidenceUtteranceIds: ["utt_006", "utt_007"],
        status: "accepted",
      },
      {
        id: "dec_003",
        title: "Cap workshop attendance at 60 seats with waitlist",
        description:
          "Keep the hands-on session capped at 60 attendees so mentors can support debugging without bottlenecks.",
        evidenceUtteranceIds: ["utt_010", "utt_011"],
        status: "accepted",
      },
    ],
    actionItems: [
      {
        id: "act_001",
        meetingId: "mtg_workshop_q1",
        meetingTitle: "Q1 Developer Workshop Planning",
        title: "Prepare workshop registration form",
        description:
          "Include dietary preferences, experience level for breakout grouping, and a 60-seat cap with automatic waitlist.",
        assigneeName: "Sarah Chen",
        dueDate: "2026-12-30",
        originalDeadlineText: "by December 30",
        priority: "high",
        status: "approved",
        evidenceUtteranceIds: ["utt_003", "utt_011"],
      },
      {
        id: "act_002",
        meetingId: "mtg_workshop_q1",
        meetingTitle: "Q1 Developer Workshop Planning",
        title: "Contact invited keynote speaker",
        description:
          "Email Maya to confirm her keynote slot and request her slide deck outline for the first week of January.",
        assigneeName: "David Okafor",
        dueDate: "2026-12-23",
        originalDeadlineText: "today",
        priority: "high",
        status: "in_progress",
        evidenceUtteranceIds: ["utt_002"],
      },
      {
        id: "act_003",
        meetingId: "mtg_workshop_q1",
        meetingTitle: "Q1 Developer Workshop Planning",
        title: "Confirm auditorium venue with facilities",
        description:
          "Follow up on Room 204 vs. atrium availability before sending the calendar invite. Owner deliberately left unassigned in transcript.",
        assigneeName: null,
        dueDate: null,
        originalDeadlineText: null,
        priority: "high",
        status: "suggested",
        evidenceUtteranceIds: ["utt_006", "utt_008"],
      },
      {
        id: "act_004",
        meetingId: "mtg_workshop_q1",
        meetingTitle: "Q1 Developer Workshop Planning",
        title: "Draft attendee environment prep checklist",
        description:
          "Document required Node and pnpm prerequisites so attendees arrive ready for the hands-on build session.",
        assigneeName: "Nadia Benali",
        dueDate: null,
        originalDeadlineText: null,
        priority: "medium",
        status: "suggested",
        evidenceUtteranceIds: ["utt_009"],
      },
    ],
    processingSteps: [
      {
        id: "step_1",
        stage: "fetching_audio",
        label: "Fetch protected audio metadata",
        detail: "Retrieved short-lived Convex storage URL inside internal worker",
        durationMs: 180,
        status: "completed",
      },
      {
        id: "step_2",
        stage: "transcribing",
        label: "AssemblyAI diarized transcription",
        detail: "3 speakers detected · 11 utterances · 97.4% mean confidence",
        durationMs: 18420,
        status: "completed",
      },
      {
        id: "step_3",
        stage: "analyzing",
        label: "Mastra structured intelligence workflow",
        detail: "4-step extraction · Zod validation · 100% utterance grounding",
        durationMs: 4120,
        status: "completed",
      },
      {
        id: "step_4",
        stage: "finalizing",
        label: "Persist to Convex & publish reactive update",
        detail: "Saved 3 decisions, 4 suggested tasks (idempotent version 1)",
        durationMs: 240,
        status: "completed",
      },
    ],
  },
  {
    id: "mtg_launch_readiness",
    title: "VoiceBrief v2 Architecture Review",
    meetingDate: "2026-12-24",
    audioFilename: "voicebrief-arch-review.wav",
    durationMs: 196000,
    status: "ready",
    speakerCount: 2,
    summary:
      "Confirmed clear separation of responsibilities between Convex (application state), Inngest (durable job orchestration), Better Auth (identity), AssemblyAI (transcription), and Mastra (structured extraction). Deferred full Playwright E2E suite until after the core upload-to-approval pipeline is live.",
    utterances: [
      {
        externalId: "utt_101",
        speakerId: "A",
        speakerName: "Flynn",
        text: "Let's make sure we don't accidentally create two competing background queues. Inngest owns the job lifecycle and retries; Mastra owns extraction.",
        startMs: 3100,
        endMs: 13400,
        confidence: 0.99,
      },
      {
        externalId: "utt_102",
        speakerId: "B",
        speakerName: "Alex",
        text: "Agreed. And Convex storage URLs stay strictly server-side behind our internal secret check so private recordings never leak to client queries.",
        startMs: 14800,
        endMs: 25200,
        confidence: 0.98,
      },
    ],
    decisions: [
      {
        id: "dec_101",
        title: "Keep orchestration explicit in Inngest",
        description:
          "Use Inngest for durable step retries and idempotency while invoking Mastra strictly for structured AI extraction stages.",
        evidenceUtteranceIds: ["utt_101"],
        status: "accepted",
      },
      {
        id: "dec_102",
        title: "Never expose raw Convex storage URLs to browser",
        description:
          "Generate storage URLs only inside protected internal Convex worker routes verified by VOICEBRIEF_INTERNAL_SECRET.",
        evidenceUtteranceIds: ["utt_102"],
        status: "accepted",
      },
    ],
    actionItems: [
      {
        id: "act_101",
        meetingId: "mtg_launch_readiness",
        meetingTitle: "VoiceBrief v2 Architecture Review",
        title: "Wire Sentry error capture across worker routes",
        description:
          "Capture failed transcription and Mastra validation exceptions with meetingId context (never audio URLs).",
        assigneeName: "Flynn",
        dueDate: "2026-12-26",
        originalDeadlineText: "by Saturday",
        priority: "medium",
        status: "completed",
        evidenceUtteranceIds: ["utt_101", "utt_102"],
      },
    ],
    processingSteps: [
      {
        id: "step_101",
        stage: "fetching_audio",
        label: "Fetch protected audio metadata",
        detail: "Retrieved short-lived Convex storage URL inside internal worker",
        durationMs: 145,
        status: "completed",
      },
      {
        id: "step_102",
        stage: "transcribing",
        label: "AssemblyAI diarized transcription",
        detail: "2 speakers detected · 2 utterances · 98.5% mean confidence",
        durationMs: 11200,
        status: "completed",
      },
      {
        id: "step_103",
        stage: "analyzing",
        label: "Mastra structured intelligence workflow",
        detail: "Zod validation passed · 0 ungrounded warnings",
        durationMs: 2890,
        status: "completed",
      },
      {
        id: "step_104",
        stage: "finalizing",
        label: "Persist to Convex & publish reactive update",
        detail: "Saved 2 decisions, 1 action item (idempotent version 1)",
        durationMs: 190,
        status: "completed",
      },
    ],
  },
];

export const ALL_DEMO_ACTION_ITEMS: DemoActionItem[] = DEMO_MEETINGS.flatMap(
  (m) => m.actionItems,
);
