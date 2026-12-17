import { Platform } from "react-native";
import { getConfig } from "./config";
import { POSTHOG_HOST, POSTHOG_KEY, VERSION } from "./constants";

/** Anonymous usage events. No personal data. Random id per app launch, person profiles off. */
export type SdkEvent =
  | "keeway_sdk_button_rendered"
  | "keeway_sdk_button_clicked"
  | "keeway_sdk_checkout_opened"
  | "keeway_sdk_checkout_succeeded"
  | "keeway_sdk_checkout_cancelled"
  | "keeway_sdk_checkout_expired"
  | "keeway_sdk_checkout_failed";

const launchId = `sdk_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;

export function track(event: SdkEvent, properties: Record<string, string | number | boolean | undefined> = {}): void {
  if (!getConfig().analytics || !POSTHOG_KEY) return;
  const body = JSON.stringify({
    api_key: POSTHOG_KEY,
    event,
    distinct_id: launchId,
    properties: {
      ...properties,
      sdk: "react-native",
      sdk_version: VERSION,
      platform: Platform.OS,
      $process_person_profile: false,
    },
  });
  fetch(`${POSTHOG_HOST}/capture/`, { method: "POST", body, headers: { "Content-Type": "application/json" } }).catch(
    () => {},
  );
}
