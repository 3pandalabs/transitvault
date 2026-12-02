import { describe, expect, it } from "vitest";
import { matchReason } from "../src/lib/match.js";

const need = { travelDate: "2026-12-01", dateFlexDays: 0, flightNumbers: ["LH761", "LH430"], origin: "DEL", destination: "ORD" };

describe("need ↔ flight post matching", () => {
  it("matches on a shared flight number", () => {
    expect(matchReason(need, { travelDate: "2026-12-01", flightNumbers: ["LH761", "LH1234"], origin: "DEL", destination: "MUC" })).toBe("Same flight LH761");
  });
  it("tolerates a one-day difference for shared flights (overnight departures)", () => {
    expect(matchReason(need, { ...need, travelDate: "2026-12-02" })).toBe("Same flights LH761, LH430");
    expect(matchReason(need, { ...need, travelDate: "2026-12-03" })).toBeNull();
  });
  it("matches the same route on the same day without a shared flight", () => {
    expect(matchReason(need, { travelDate: "2026-12-01", flightNumbers: ["AI127"], origin: "DEL", destination: "ORD" })).toBe("Same route DEL → ORD on 1 Dec");
  });
  it("does not match a different route without a shared flight", () => {
    expect(matchReason(need, { travelDate: "2026-12-01", flightNumbers: ["AI127"], origin: "DEL", destination: "SFO" })).toBeNull();
    expect(matchReason(need, { travelDate: "2026-12-02", flightNumbers: ["AI127"], origin: "DEL", destination: "ORD" })).toBeNull();
  });

  describe("flexible dates (dateFlexDays)", () => {
    const flexible = { ...need, dateFlexDays: 2 };
    const flight = (travelDate: string) => ({ travelDate, flightNumbers: ["AI127"], origin: "DEL", destination: "ORD" });

    it("matches the same route within the need's window, naming the flight's date", () => {
      expect(matchReason(flexible, flight("2026-12-03"))).toBe("Same route DEL → ORD on 3 Dec (dates flexible ±2 days)");
      expect(matchReason(flexible, flight("2026-11-29"))).toBe("Same route DEL → ORD on 29 Nov (dates flexible ±2 days)");
      expect(matchReason({ ...need, dateFlexDays: 1 }, flight("2026-12-02"))).toBe("Same route DEL → ORD on 2 Dec (dates flexible ±1 day)");
    });
    it("keeps the plain wording for the exact date", () => {
      expect(matchReason(flexible, flight("2026-12-01"))).toBe("Same route DEL → ORD on 1 Dec");
    });
    it("does not match outside the window, or a different route inside it", () => {
      expect(matchReason(flexible, flight("2026-12-04"))).toBeNull();
      expect(matchReason(flexible, { ...flight("2026-12-02"), destination: "SFO" })).toBeNull();
    });
    it("does not widen the shared-flight tolerance", () => {
      expect(matchReason({ ...need, dateFlexDays: 3 }, { travelDate: "2026-12-04", flightNumbers: ["LH761"], origin: "BOM", destination: "ORD" })).toBeNull();
    });
  });
});
