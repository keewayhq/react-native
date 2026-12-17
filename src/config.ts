import { DEFAULT_API_URL, DEFAULT_CHECKOUT_URL } from "./constants";

export interface KeewayConfig {
  /** Where the checkout runs. Default https://pay.keeway.io. */
  checkoutUrl: string;
  /** Keeway API, used for the public session summary. Default https://api.keeway.io. */
  apiUrl: string;
  /** Anonymous usage events (no personal data). Default true. */
  analytics: boolean;
}

const config: KeewayConfig = {
  checkoutUrl: DEFAULT_CHECKOUT_URL,
  apiUrl: DEFAULT_API_URL,
  analytics: true,
};

export function configureKeeway(next: Partial<KeewayConfig>): KeewayConfig {
  if (next.checkoutUrl !== undefined) config.checkoutUrl = clean(next.checkoutUrl);
  if (next.apiUrl !== undefined) config.apiUrl = clean(next.apiUrl);
  if (next.analytics !== undefined) config.analytics = next.analytics;
  return { ...config };
}

export function getConfig(): Readonly<KeewayConfig> {
  return config;
}

/** "https://pay.keeway.io/c/x?y" -> "https://pay.keeway.io". Works without the URL global. */
export function originOf(url: string): string {
  const m = /^(https?:\/\/[^/?#]+)/i.exec(url);
  return m ? m[1]!.toLowerCase() : "";
}

function clean(url: string): string {
  const origin = originOf(url);
  const local = /^http:\/\/(localhost|127\.0\.0\.1|10\.0\.2\.2)(:\d+)?$/.test(origin);
  if (!origin.startsWith("https://") && !local) throw new Error(`Keeway: ${url} must use https`);
  return url.replace(/\/+$/, "");
}
