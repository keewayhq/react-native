import { afterEach, describe, expect, it } from "vitest";
import { configureKeeway, originOf } from "../src/config";
import { checkoutUrl, isSessionId, parseCheckoutMessage } from "../src/messages";

const SID = "cs_test_abc12345";
const FROM = `https://pay.keeway.io/c/${SID}?embed=rn`;

afterEach(() => {
  configureKeeway({ checkoutUrl: "https://pay.keeway.io" });
});

describe("parseCheckoutMessage", () => {
  it("accepts known messages from the checkout page", () => {
    expect(parseCheckoutMessage(JSON.stringify({ keeway: 1, type: "paid", sessionId: SID }), FROM, SID)?.type).toBe("paid");
    expect(parseCheckoutMessage({ keeway: 1, type: "closed", sessionId: SID }, FROM, SID)?.type).toBe("closed");
  });

  it("drops messages from other pages", () => {
    const msg = JSON.stringify({ keeway: 1, type: "paid", sessionId: SID });
    expect(parseCheckoutMessage(msg, "https://evil.example/c/x", SID)).toBeNull();
    expect(parseCheckoutMessage(msg, "https://pay.keeway.io.evil.example/c/x", SID)).toBeNull();
  });

  it("drops other sessions, unknown types and junk", () => {
    expect(parseCheckoutMessage({ keeway: 1, type: "paid", sessionId: "cs_test_other123" }, FROM, SID)).toBeNull();
    expect(parseCheckoutMessage({ keeway: 1, type: "refund", sessionId: SID }, FROM, SID)).toBeNull();
    expect(parseCheckoutMessage("{oops", FROM, SID)).toBeNull();
  });
});

describe("checkoutUrl", () => {
  it("points at pay.keeway.io in React Native mode", () => {
    expect(checkoutUrl(SID)).toMatch(/^https:\/\/pay\.keeway\.io\/c\/cs_test_abc12345\?embed=rn&v=/);
  });

  it("follows configureKeeway", () => {
    configureKeeway({ checkoutUrl: "https://pay.staging.keeway.io/" });
    expect(checkoutUrl(SID).startsWith("https://pay.staging.keeway.io/c/")).toBe(true);
  });

  it("refuses plain http except local", () => {
    expect(() => configureKeeway({ checkoutUrl: "http://pay.keeway.io" })).toThrow(/https/);
    expect(() => configureKeeway({ checkoutUrl: "http://10.0.2.2:5173" })).not.toThrow();
  });
});

describe("helpers", () => {
  it("validates session ids", () => {
    expect(isSessionId(SID)).toBe(true);
    expect(isSessionId("x")).toBe(false);
    expect(isSessionId("cs_test_abc 123")).toBe(false);
  });

  it("reads origins without the URL global", () => {
    expect(originOf("https://Pay.Keeway.io/c/x?y=1")).toBe("https://pay.keeway.io");
    expect(originOf("about:blank")).toBe("");
  });
});
