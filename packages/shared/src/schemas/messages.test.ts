import { describe, expect, it } from "vitest";
import { RUBRIC_KEYS, ScorecardSchema } from "../rubric.js";
import { InterviewSchema } from "./applications.js";
import { ChangePasswordSchema } from "./auth.js";
import { StudentProfileUpdateSchema } from "./profile.js";

/** The first issue message and path a failed parse reports. */
const firstIssue = (result: { success: boolean; error?: { issues: readonly unknown[] } }) => {
  expect(result.success).toBe(false);
  const issue = result.error?.issues[0] as { message: string; path: PropertyKey[] };
  return { message: issue.message, path: issue.path };
};

describe("custom validation messages", () => {
  it("reports a past interview time", () => {
    const result = InterviewSchema.safeParse({
      startsAt: "2000-01-01T10:00:00Z",
      meetingUrl: "https://meet.example/abc",
    });
    expect(firstIssue(result)).toEqual({
      message: "Interview must be in the future",
      path: ["startsAt"],
    });
  });

  it("reports an unchanged password on the new password field", () => {
    const result = ChangePasswordSchema.safeParse({
      currentPassword: "a-long-enough-password",
      newPassword: "a-long-enough-password",
    });
    expect(firstIssue(result)).toEqual({
      message: "New password must differ from the current password",
      path: ["newPassword"],
    });
  });

  it("reports a graduation year outside the allowed range", () => {
    const result = StudentProfileUpdateSchema.safeParse({ gradYear: 1900 });
    expect(firstIssue(result)).toEqual({
      message: "Graduation year is out of range",
      path: ["gradYear"],
    });
  });

  it("reports a repeated rubric dimension", () => {
    const dimension = (key: (typeof RUBRIC_KEYS)[number]) => ({
      key,
      score: 3,
      justification: "Clear enough.",
      evidence: null,
    });
    const keys = [...RUBRIC_KEYS.slice(1), RUBRIC_KEYS[1] as (typeof RUBRIC_KEYS)[number]];
    const result = ScorecardSchema.safeParse({
      overall: 50,
      dimensions: keys.map(dimension),
      strengths: ["a", "b", "c"],
      improvements: ["a", "b", "c"],
      strongerLine: { original: "x", improved: "y" },
    });
    expect(firstIssue(result).message).toBe("Each rubric dimension must appear exactly once");
  });
});
