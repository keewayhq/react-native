import { getConfig, originOf } from "./config";
import { VERSION } from "./constants";

export type CheckoutMessage =
  | { keeway: 1; type: "ready"; sessionId: string }
  | { keeway: 1; type: "paid"; sessionId: string }
  | { keeway: 1; type: "closed"; sessionId: string }
  | { keeway: 1; type: "expired"; sessionId: string }
  | { keeway: 1; type: "error"; sessionId: string; code?: string; message?: string };

const TYPES = new Set(["ready", "paid", "closed", "expired", "error"]);

/** Reads a WebView message. Drops anything not from the checkout origin or not for this session. */
export function parseCheckoutMessage(data: unknown, fromUrl: string, sessionId: string): CheckoutMessage | null {
  if (originOf(fromUrl) !== originOf(getConfig().checkoutUrl)) return null;
  let value = data;
  if (typeof value === "string") {
    try {
      value = JSON.parse(value);
    } catch {
      return null;
    }
  }
  if (!value || typeof value !== "object") return null;
  const m = value as Record<string, unknown>;
  if (m.keeway !== 1 || typeof m.type !== "string" || !TYPES.has(m.type)) return null;
  if (m.sessionId !== sessionId) return null;
  return m as unknown as CheckoutMessage;
}

const SESSION_ID = /^[A-Za-z0-9_-]{8,128}$/;

export function isSessionId(value: unknown): value is string {
  return typeof value === "string" && SESSION_ID.test(value);
}

export function checkoutUrl(sessionId: string): string {
  return `${getConfig().checkoutUrl}/c/${encodeURIComponent(sessionId)}?embed=rn&v=${encodeURIComponent(VERSION)}`;
}

export class KeewayError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "KeewayError";
  }
}
