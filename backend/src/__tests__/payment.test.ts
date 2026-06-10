import { describe, it, expect } from "vitest";
import { calcPayment } from "../utils/payment";

describe("calcPayment", () => {
  it("returns zero for a job with no reporter and no editor", () => {
    const result = calcPayment({ duration: 60, reporter: null, editor: null });
    expect(result).toEqual({ reporter_pay: 0, editor_pay: 0, total: 0, currency: "IDR" });
  });

  it("calculates reporter pay as duration × ratePerMinute", () => {
    const result = calcPayment({
      duration: 90,
      reporter: { ratePerMinute: 2000 },
      editor: null,
    });
    expect(result.reporter_pay).toBe(180_000);
    expect(result.editor_pay).toBe(0);
    expect(result.total).toBe(180_000);
  });

  it("uses editor flat fee regardless of duration", () => {
    const result = calcPayment({
      duration: 30,
      reporter: null,
      editor: { flatFee: 150_000 },
    });
    expect(result.reporter_pay).toBe(0);
    expect(result.editor_pay).toBe(150_000);
    expect(result.total).toBe(150_000);
  });

  it("sums both when reporter and editor are assigned", () => {
    const result = calcPayment({
      duration: 60,
      reporter: { ratePerMinute: 2500 },
      editor: { flatFee: 175_000 },
    });
    expect(result.reporter_pay).toBe(150_000);
    expect(result.editor_pay).toBe(175_000);
    expect(result.total).toBe(325_000);
    expect(result.currency).toBe("IDR");
  });

  it("handles zero-duration jobs without throwing", () => {
    const result = calcPayment({
      duration: 0,
      reporter: { ratePerMinute: 2000 },
      editor: { flatFee: 150_000 },
    });
    expect(result.reporter_pay).toBe(0);
    expect(result.total).toBe(150_000);
  });
});
