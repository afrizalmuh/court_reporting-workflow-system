import { describe, it, expect } from "vitest";
import { validateTransition, STATUS_ORDER } from "../utils/status";

describe("STATUS_ORDER", () => {
  it("has correct sequence", () => {
    expect(STATUS_ORDER).toEqual(["NEW", "ASSIGNED", "TRANSCRIBED", "REVIEWED", "COMPLETED"]);
  });
});

describe("validateTransition", () => {
  it("allows NEW → ASSIGNED when reporter is present", () => {
    expect(
      validateTransition({ currentStatus: "NEW", nextStatus: "ASSIGNED", hasReporter: true, hasEditor: false })
    ).toBeNull();
  });

  it("blocks NEW → ASSIGNED without a reporter", () => {
    expect(
      validateTransition({ currentStatus: "NEW", nextStatus: "ASSIGNED", hasReporter: false, hasEditor: false })
    ).toBe("NEEDS_REPORTER");
  });

  it("allows ASSIGNED → TRANSCRIBED without an editor", () => {
    expect(
      validateTransition({ currentStatus: "ASSIGNED", nextStatus: "TRANSCRIBED", hasReporter: true, hasEditor: false })
    ).toBeNull();
  });

  it("allows TRANSCRIBED → REVIEWED when editor is present", () => {
    expect(
      validateTransition({ currentStatus: "TRANSCRIBED", nextStatus: "REVIEWED", hasReporter: true, hasEditor: true })
    ).toBeNull();
  });

  it("blocks TRANSCRIBED → REVIEWED without an editor", () => {
    expect(
      validateTransition({ currentStatus: "TRANSCRIBED", nextStatus: "REVIEWED", hasReporter: true, hasEditor: false })
    ).toBe("NEEDS_EDITOR");
  });

  it("allows REVIEWED → COMPLETED", () => {
    expect(
      validateTransition({ currentStatus: "REVIEWED", nextStatus: "COMPLETED", hasReporter: true, hasEditor: true })
    ).toBeNull();
  });

  it("blocks skipping statuses (NEW → TRANSCRIBED)", () => {
    expect(
      validateTransition({ currentStatus: "NEW", nextStatus: "TRANSCRIBED", hasReporter: true, hasEditor: false })
    ).toBe("NOT_SEQUENTIAL");
  });

  it("blocks going backwards (ASSIGNED → NEW)", () => {
    expect(
      validateTransition({ currentStatus: "ASSIGNED", nextStatus: "NEW", hasReporter: true, hasEditor: false })
    ).toBe("NOT_SEQUENTIAL");
  });

  it("blocks advancing from COMPLETED", () => {
    expect(
      validateTransition({ currentStatus: "COMPLETED", nextStatus: "COMPLETED", hasReporter: true, hasEditor: true })
    ).toBe("NOT_SEQUENTIAL");
  });
});
