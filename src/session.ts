import { getConfig } from "./config";

export interface PublicSessionSummary {
  id: string;
  status: "open" | "paid" | "expired" | "cancelled";
  methods: string[];
}

const cache = new Map<string, Promise<PublicSessionSummary | null>>();

/** Public summary of a session (status and methods). Needs no key. Null when it can't be read. */
export function fetchSessionSummary(sessionId: string): Promise<PublicSessionSummary | null> {
  let p = cache.get(sessionId);
  if (!p) {
    p = fetch(`${getConfig().apiUrl}/v1/checkout/sessions/${encodeURIComponent(sessionId)}/public`, {
      headers: { Accept: "application/json" },
    })
      .then((r) => (r.ok ? (r.json() as Promise<PublicSessionSummary>) : null))
      .then((s) => (s && Array.isArray(s.methods) ? s : null))
      .catch(() => null);
    cache.set(sessionId, p);
  }
  return p;
}
