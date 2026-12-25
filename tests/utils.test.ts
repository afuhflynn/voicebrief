import { describe, expect, it } from "vitest";
import {
  formatFileSize,
  formatMs,
  formatSpeakerLabel,
  getInitials,
} from "@/lib/utils";
import { DEMO_MEETINGS } from "@/lib/demo-data";

describe("formatting utilities", () => {
  it("formats millisecond timestamps", () => {
    expect(formatMs(0)).toBe("00:00");
    expect(formatMs(52900)).toBe("00:52");
    expect(formatMs(3661000)).toBe("1:01:01");
  });

  it("formats file sizes", () => {
    expect(formatFileSize(512)).toBe("512 B");
    expect(formatFileSize(2048)).toBe("2.0 KB");
    expect(formatFileSize(5 * 1024 * 1024)).toBe("5.0 MB");
  });

  it("formats speaker labels and initials", () => {
    expect(formatSpeakerLabel("A")).toBe("Speaker A");
    expect(formatSpeakerLabel("Sarah")).toBe("Sarah");
    expect(getInitials("Sarah Chen")).toBe("SC");
  });

  it("ensures every demo decision and action item references real utterances", () => {
    for (const meeting of DEMO_MEETINGS) {
      const validIds = new Set(meeting.utterances.map((u) => u.externalId));
      for (const d of meeting.decisions) {
        expect(d.evidenceUtteranceIds.length).toBeGreaterThan(0);
        for (const id of d.evidenceUtteranceIds) {
          expect(validIds.has(id)).toBe(true);
        }
      }
      for (const item of meeting.actionItems) {
        expect(item.evidenceUtteranceIds.length).toBeGreaterThan(0);
        for (const id of item.evidenceUtteranceIds) {
          expect(validIds.has(id)).toBe(true);
        }
      }
    }
  });
});
