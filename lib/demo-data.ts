import type {
  ActionItemStatus,
  AudioSource,
  MeetingStatus,
  PriorityLevel,
} from "@/lib/contracts/meeting";

export interface DemoUtterance {
  id: string;
  speaker: string;
  text: string;
  startMs: number;
  endMs: number;
}

export interface DemoDecision {
  id: string;
  summary: string;
  rationale: string;
  speakerLabel: string;
  timestampMs: number;
  sourceQuote: string;
  confidence: number;
}

export interface DemoActionItem {
  id: string;
  meetingId: string;
  meetingTitle: string;
  title: string;
  ownerName: string;
  dueDateLabel: string;
  priority: PriorityLevel;
  status: ActionItemStatus;
  timestampMs: number;
  sourceQuote: string;
}

export interface DemoMeeting {
  id: string;
  title: string;
  description: string;
  source: AudioSource;
  status: MeetingStatus;
  durationSeconds: number;
  createdAt: number;
  speakerCount: number;
  fileName: string;
  executiveSummary: string;
  keyTakeaways: string[];
  openQuestions: string[];
  utterances: DemoUtterance[];
  decisions: DemoDecision[];
  actionItems: DemoActionItem[];
  topics: { title: string; summary: string; startMs: number }[];
}

const now = Date.now();
const hour = 3_600_000;
const day = 86_400_000;

export const DEMO_WORKSPACE = {
  name: "Editorial Studio",
  slug: "editorial-studio",
  members: [
    { id: "m1", name: "Maya Lin", role: "owner", title: "Head of Product" },
    {
      id: "m2",
      name: "Devon Brooks",
      role: "admin",
      title: "Engineering Lead",
    },
    { id: "m3", name: "Sora Tanaka", role: "member", title: "Design Systems" },
    {
      id: "m4",
      name: "Tomas Rivera",
      role: "viewer",
      title: "Research Partner",
    },
  ],
};

export const DEMO_MEETINGS: DemoMeeting[] = [
  {
    id: "demo-q1-onboarding",
    title: "Q1 Activation & Live Recording Launch",
    description:
      "Weekly product sync aligning on browser capture latency, role permissions, and release checklist.",
    source: "live_recording",
    status: "ready",
    durationSeconds: 1124,
    createdAt: now - 2 * hour,
    speakerCount: 3,
    fileName: "q1-activation-sync.webm",
    executiveSummary:
      "The team aligned on shipping live browser recording alongside audio uploads for the Week 2 launch. Shared workspaces will rely on Better Auth organization roles (owner, admin, member, viewer) with invitations enabled. Engineering will keep Inngest as the single durable pipeline connecting AssemblyAI transcription and Mastra structured extraction.",
    keyTakeaways: [
      "Ship both file upload and in-browser MediaRecorder capture into one shared processing workflow.",
      "Restrict invite management and workspace settings to owner and admin roles.",
      "Keep transcript quotes linked to exact utterance timestamps so reviewers can audit AI decisions.",
      "Surface pipeline progress live via Convex reactive queries instead of manual page refreshes.",
    ],
    openQuestions: [
      "Should viewer accounts be allowed to export Markdown briefs, or remain read-only?",
      "What maximum recording duration warning should show in the browser capture bar?",
    ],
    topics: [
      {
        title: "Dual audio capture entry points",
        summary:
          "Confirmed upload and live microphone capture share the same Convex storage handoff.",
        startMs: 12_000,
      },
      {
        title: "Workspace roles and invitations",
        summary:
          "Reviewed Better Auth organization RBAC rules for owner, admin, member, and viewer.",
        startMs: 194_000,
      },
      {
        title: "Durable transcription & extraction",
        summary:
          "Locked Inngest retry steps for AssemblyAI diarization and Mastra Zod-validated output.",
        startMs: 410_000,
      },
    ],
    utterances: [
      {
        id: "u1",
        speaker: "Maya",
        text: "Let's lock the scope for Friday's demo. Users keep asking whether they can record a quick standup right in the tab instead of uploading an MP3 afterward.",
        startMs: 12_000,
        endMs: 28_000,
      },
      {
        id: "u2",
        speaker: "Devon",
        text: "Agreed. We can stream the microphone into a MediaRecorder blob, show a live level meter, and once they hit Stop it uploads to Convex storage and fires the exact same Inngest event as a file upload.",
        startMs: 31_000,
        endMs: 54_000,
      },
      {
        id: "u3",
        speaker: "Sora",
        text: "Visual cue wise, I want the live recording state to feel calm and unmistakable — muted amber for the active pulse, deep teal for ready artifacts, warm paper surfaces everywhere else.",
        startMs: 59_000,
        endMs: 79_000,
      },
      {
        id: "u4",
        speaker: "Maya",
        text: "Love that direction. For shared team workspaces, let's make sure Better Auth's organization plugin handles switching, invitations, and role checks end-to-end.",
        startMs: 194_000,
        endMs: 215_000,
      },
      {
        id: "u5",
        speaker: "Devon",
        text: "Done. Owners and admins can invite teammates, change roles, and revoke active sessions. Members can record, upload, and update action items. Viewers stay read-only.",
        startMs: 218_000,
        endMs: 243_000,
      },
      {
        id: "u6",
        speaker: "Sora",
        text: "And every extracted decision and action item should carry its source quote and timestamp badge so nobody has to guess where Mastra pulled it from.",
        startMs: 410_000,
        endMs: 432_000,
      },
      {
        id: "u7",
        speaker: "Devon",
        text: "I'll add the timestamp jump handler in the transcript viewer and make sure our AssemblyAI polling step handles webhook misses gracefully inside Inngest.",
        startMs: 436_000,
        endMs: 458_000,
      },
    ],
    decisions: [
      {
        id: "d1",
        summary:
          "Feed browser recordings and file uploads into one processing pipeline",
        rationale:
          "Avoids duplicated status handling and keeps transcription + extraction behavior identical across capture modes.",
        speakerLabel: "Devon",
        timestampMs: 31_000,
        sourceQuote:
          "once they hit Stop it uploads to Convex storage and fires the exact same Inngest event as a file upload.",
        confidence: 0.96,
      },
      {
        id: "d2",
        summary:
          "Enforce four-tier workspace RBAC via Better Auth organizations",
        rationale:
          "Separates team administration (owner/admin) from daily review work (member) and read-only stakeholders (viewer).",
        speakerLabel: "Devon",
        timestampMs: 218_000,
        sourceQuote:
          "Owners and admins can invite teammates, change roles, and revoke active sessions. Members can record, upload, and update action items. Viewers stay read-only.",
        confidence: 0.94,
      },
      {
        id: "d3",
        summary: "Anchor every extracted item to a speaker quote and timestamp",
        rationale:
          "Builds trust during review and makes jumping back to audio context instantaneous.",
        speakerLabel: "Sora",
        timestampMs: 410_000,
        sourceQuote:
          "every extracted decision and action item should carry its source quote and timestamp badge",
        confidence: 0.92,
      },
    ],
    actionItems: [
      {
        id: "a1",
        meetingId: "demo-q1-onboarding",
        meetingTitle: "Q1 Activation & Live Recording Launch",
        title:
          "Add live MediaRecorder waveform bar with pause and resume controls",
        ownerName: "Devon Brooks",
        dueDateLabel: "Fri",
        priority: "high",
        status: "done",
        timestampMs: 31_000,
        sourceQuote:
          "stream the microphone into a MediaRecorder blob, show a live level meter",
      },
      {
        id: "a2",
        meetingId: "demo-q1-onboarding",
        meetingTitle: "Q1 Activation & Live Recording Launch",
        title: "Finalize warm paper palette tokens and amber recording badge",
        ownerName: "Sora Tanaka",
        dueDateLabel: "Thu",
        priority: "medium",
        status: "in_progress",
        timestampMs: 59_000,
        sourceQuote:
          "muted amber for the active pulse, deep teal for ready artifacts",
      },
      {
        id: "a3",
        meetingId: "demo-q1-onboarding",
        meetingTitle: "Q1 Activation & Live Recording Launch",
        title:
          "Wire Better Auth session revocation and invitation management tab",
        ownerName: "Devon Brooks",
        dueDateLabel: "Fri",
        priority: "high",
        status: "open",
        timestampMs: 218_000,
        sourceQuote:
          "invite teammates, change roles, and revoke active sessions",
      },
      {
        id: "a4",
        meetingId: "demo-q1-onboarding",
        meetingTitle: "Q1 Activation & Live Recording Launch",
        title: "Connect timestamp badges to auto-scroll transcript utterances",
        ownerName: "Maya Lin",
        dueDateLabel: "Mon",
        priority: "medium",
        status: "open",
        timestampMs: 436_000,
        sourceQuote: "add the timestamp jump handler in the transcript viewer",
      },
    ],
  },
  {
    id: "demo-customer-interview",
    title: "Design Partner Interview — Harbor Legal",
    description:
      "Uploaded call recording covering multi-workspace switching and speaker accuracy.",
    source: "upload",
    status: "ready",
    durationSeconds: 1842,
    createdAt: now - 1 * day,
    speakerCount: 2,
    fileName: "harbor-legal-call-04.m4a",
    executiveSummary:
      "Harbor Legal reviewers spend 35 minutes after every client briefing converting rough notes into assignable follow-ups. Their highest priority is isolating each client matter in its own workspace so transcripts and tasks never bleed across teams.",
    keyTakeaways: [
      "Organization switching must visibly label the active workspace in the header at all times.",
      "Inline editing of extracted action items reduces post-meeting cleanup time sharply.",
    ],
    openQuestions: [
      "Will partners need bulk audio uploads for archived discovery calls?",
    ],
    topics: [
      {
        title: "Client matter isolation",
        summary:
          "Confirmed strict per-organization scoping across meetings and tasks.",
        startMs: 95_000,
      },
    ],
    utterances: [
      {
        id: "cu1",
        speaker: "Tomas",
        text: "Our biggest blocker with existing note-takers is accidentally filing a client decision inside the wrong team space.",
        startMs: 95_000,
        endMs: 112_000,
      },
      {
        id: "cu2",
        speaker: "Maya",
        text: "That's why our workspace switcher sits permanently at the top of the sidebar and every Convex query verifies membership in the active organization.",
        startMs: 116_000,
        endMs: 138_000,
      },
    ],
    decisions: [
      {
        id: "cd1",
        summary:
          "Keep the active workspace indicator pinned across every dashboard route",
        rationale:
          "Prevents cross-team confusion for agencies and legal teams juggling multiple orgs.",
        speakerLabel: "Maya",
        timestampMs: 116_000,
        sourceQuote:
          "our workspace switcher sits permanently at the top of the sidebar",
        confidence: 0.91,
      },
    ],
    actionItems: [
      {
        id: "ca1",
        meetingId: "demo-customer-interview",
        meetingTitle: "Design Partner Interview — Harbor Legal",
        title: "Share follow-up walkthrough link with Harbor Legal ops team",
        ownerName: "Tomas Rivera",
        dueDateLabel: "Next Tue",
        priority: "medium",
        status: "open",
        timestampMs: 116_000,
        sourceQuote:
          "every Convex query verifies membership in the active organization",
      },
    ],
  },
  {
    id: "demo-pipeline-check",
    title: "Architecture Deep Dive — Webhook Reliability",
    description:
      "Processing state sample showing live Inngest orchestration between AssemblyAI and Mastra.",
    source: "upload",
    status: "extracting",
    durationSeconds: 906,
    createdAt: now - 35 * 60_000,
    speakerCount: 2,
    fileName: "webhook-reliability.wav",
    executiveSummary:
      "Transcript complete via AssemblyAI. Mastra extraction agent is currently validating decisions and action items against Zod schemas.",
    keyTakeaways: [],
    openQuestions: [],
    topics: [],
    utterances: [],
    decisions: [],
    actionItems: [],
  },
];
