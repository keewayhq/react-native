import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Linking, Modal, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { WebView, type WebViewMessageEvent } from "react-native-webview";
import type { ShouldStartLoadRequest } from "react-native-webview/lib/WebViewTypes";
import { track } from "./analytics";
import { getConfig, originOf } from "./config";
import { BRAND_TEAL } from "./constants";
import { KeewayError, checkoutUrl, isSessionId, parseCheckoutMessage } from "./messages";

export interface CheckoutResult {
  sessionId: string;
  /** What the checkout page saw. Always confirm on your server before you give value. */
  status: "paid";
}

export interface CheckoutCallbacks {
  /** The customer paid. Confirm with your server before you ship. */
  onSuccess?: (result: CheckoutResult) => void;
  /** The customer closed the checkout. */
  onCancel?: (info: { sessionId: string }) => void;
  /** The session ran out of time. Create a new one to try again. */
  onExpired?: (info: { sessionId: string }) => void;
  onError?: (error: KeewayError) => void;
  /** The checkout page has loaded. */
  onReady?: () => void;
}

export interface KeewayCheckoutProps extends CheckoutCallbacks {
  /** The session your server created. Null keeps the sheet closed. */
  sessionId: string | null;
  /** Called whenever the sheet closes, whatever the reason. */
  onClose?: () => void;
}

/** The Keeway checkout in a sheet. Show it by passing a session id. */
export function KeewayCheckout({ sessionId, onClose, ...callbacks }: KeewayCheckoutProps) {
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const finished = useRef(false);
  const cb = useRef(callbacks);
  cb.current = callbacks;

  const visible = isSessionId(sessionId);

  useEffect(() => {
    if (!visible) return;
    finished.current = false;
    setLoading(true);
    setFailed(false);
    track("keeway_sdk_checkout_opened", { session_id: sessionId! });
  }, [visible, sessionId]);

  const end = useCallback(
    (fn: () => void) => {
      if (finished.current) return;
      finished.current = true;
      fn();
      onClose?.();
    },
    [onClose],
  );

  const cancel = useCallback(() => {
    if (!sessionId) return;
    end(() => {
      track("keeway_sdk_checkout_cancelled", { session_id: sessionId });
      cb.current.onCancel?.({ sessionId });
    });
  }, [end, sessionId]);

  const onMessage = useCallback(
    (event: WebViewMessageEvent) => {
      if (!sessionId) return;
      const msg = parseCheckoutMessage(event.nativeEvent.data, event.nativeEvent.url, sessionId);
      if (!msg) return;
      switch (msg.type) {
        case "ready":
          setLoading(false);
          cb.current.onReady?.();
          break;
        case "paid":
          end(() => {
            track("keeway_sdk_checkout_succeeded", { session_id: sessionId });
            cb.current.onSuccess?.({ sessionId, status: "paid" });
          });
          break;
        case "closed":
          cancel();
          break;
        case "expired":
          end(() => {
            track("keeway_sdk_checkout_expired", { session_id: sessionId });
            cb.current.onExpired?.({ sessionId });
          });
          break;
        case "error":
          end(() => {
            track("keeway_sdk_checkout_failed", { session_id: sessionId, code: msg.code ?? "unknown" });
            cb.current.onError?.(new KeewayError(msg.code ?? "checkout_error", msg.message ?? "Keeway: checkout failed"));
          });
          break;
      }
    },
    [cancel, end, sessionId],
  );

  const checkoutOrigin = originOf(getConfig().checkoutUrl);

  // Keep the checkout inside the sheet. Anything else (keeway.io, bank apps, wallets) opens outside.
  const onShouldStart = useCallback(
    (req: ShouldStartLoadRequest) => {
      if (originOf(req.url) === checkoutOrigin || req.url === "about:blank") return true;
      void Linking.openURL(req.url).catch(() => {});
      return false;
    },
    [checkoutOrigin],
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle={Platform.OS === "ios" ? "pageSheet" : "fullScreen"}
      onRequestClose={cancel}
    >
      <View style={styles.sheet}>
        {visible && !failed ? (
          <WebView
            key={`${sessionId}-${attempt}`}
            source={{ uri: checkoutUrl(sessionId!) }}
            originWhitelist={[checkoutOrigin]}
            onMessage={onMessage}
            onShouldStartLoadWithRequest={onShouldStart}
            onLoadEnd={() => setLoading(false)}
            onError={() => setFailed(true)}
            onHttpError={(e) => {
              if (e.nativeEvent.statusCode >= 500) setFailed(true);
            }}
            javaScriptEnabled
            domStorageEnabled
            sharedCookiesEnabled={false}
            incognito
            setSupportMultipleWindows={false}
            allowsBackForwardNavigationGestures={false}
            style={styles.web}
          />
        ) : null}
        {loading && !failed ? (
          <View style={styles.center} pointerEvents="none">
            <ActivityIndicator color={BRAND_TEAL} />
          </View>
        ) : null}
        {failed ? (
          <View style={styles.center}>
            <Text style={styles.failText}>We could not load the checkout.</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setFailed(false);
                setLoading(true);
                setAttempt((n) => n + 1);
              }}
              style={styles.retry}
            >
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={cancel} style={styles.close}>
              <Text style={styles.closeText}>Close</Text>
            </Pressable>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1, backgroundColor: "#FFFFFF" },
  web: { flex: 1, backgroundColor: "#FFFFFF" },
  center: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, alignItems: "center", justifyContent: "center", padding: 24 },
  failText: { fontSize: 16, color: "#111418", marginBottom: 16, textAlign: "center" },
  retry: { backgroundColor: "#111418", borderRadius: 8, paddingHorizontal: 20, paddingVertical: 12 },
  retryText: { color: "#FFFFFF", fontSize: 15, fontWeight: "600" },
  close: { marginTop: 12, padding: 8 },
  closeText: { color: "#6B7178", fontSize: 15 },
});
