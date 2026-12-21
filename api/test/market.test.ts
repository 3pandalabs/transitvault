import { describe, expect, it } from "vitest";
import { freeOnly, isIndianPhone, marketFromCountry, signupMarket } from "../src/lib/market.js";

describe("market", () => {
  it("recognises Indian mobiles only with their country code", () => {
    for (const p of ["+919876543210", "919876543210", "+916000000000"]) expect(isIndianPhone(p)).toBe(true);
    // 916 is also a California area code; a bare 10-digit number is ambiguous.
    for (const p of ["9161234567", "9876543210", "+19161234567", "+14155550123", "+447911123456", "+911234567890"]) expect(isIndianPhone(p)).toBe(false);
  });

  it("maps only India's country header to IN", () => {
    for (const c of ["IN", " in ", ["IN"]]) expect(marketFromCountry(c)).toBe("IN");
    for (const c of ["US", "GB", "XX", "T1", "", undefined]) expect(marketFromCountry(c)).toBe("US");
  });

  it("puts an account in India when the phone or the connection is Indian", () => {
    expect(signupMarket("+919876543210", "US")).toBe("IN");
    expect(signupMarket("+14155550123", "IN")).toBe("IN");
    expect(signupMarket("+14155550123", "US")).toBe("US");
    expect(signupMarket("+14155550123", undefined)).toBe("US");
  });

  it("makes India free only", () => {
    expect(freeOnly("IN")).toBe(true);
    for (const m of ["US", null, undefined]) expect(freeOnly(m)).toBe(false);
  });
});
