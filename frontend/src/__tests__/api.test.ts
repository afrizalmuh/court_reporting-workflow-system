import { describe, it, expect } from "vitest";
import { formatIDR, STATUS_ORDER } from "../api";

describe("formatIDR", () => {
  it("formats zero correctly", () => {
    expect(formatIDR(0)).toMatch(/0/);
  });

  it("formats 150000 as IDR currency", () => {
    const result = formatIDR(150_000);
    expect(result).toMatch(/150/);
    expect(result).toMatch(/IDR|Rp/);
  });

  it("formats large amounts without fractional digits", () => {
    const result = formatIDR(1_500_000);
    // Indonesian locale uses '.' for thousands: "Rp 1.500.000"
    expect(result).toMatch(/1[.,]500[.,]000/);
    // no trailing decimal fraction
    expect(result).not.toMatch(/[.,]\d{2}$/);
  });
});

describe("STATUS_ORDER", () => {
  it("contains exactly 5 statuses in the correct sequence", () => {
    expect(STATUS_ORDER).toHaveLength(5);
    expect(STATUS_ORDER[0]).toBe("NEW");
    expect(STATUS_ORDER[4]).toBe("COMPLETED");
  });

  it("has ASSIGNED before TRANSCRIBED", () => {
    const assignedIdx = STATUS_ORDER.indexOf("ASSIGNED");
    const transcribedIdx = STATUS_ORDER.indexOf("TRANSCRIBED");
    expect(assignedIdx).toBeLessThan(transcribedIdx);
  });

  it("has REVIEWED as the penultimate status", () => {
    const reviewedIdx = STATUS_ORDER.indexOf("REVIEWED");
    expect(reviewedIdx).toBe(STATUS_ORDER.length - 2);
  });
});
