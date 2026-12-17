import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type PressableStateCallbackType,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import Svg, { Path } from "react-native-svg";
import { track } from "./analytics";
import { DEFAULT_METHODS, ICON_PATH, ICON_VIEWBOX, MIN_WIDTH, taglineFor } from "./constants";
import { KeewayCheckout, type CheckoutCallbacks } from "./KeewayCheckout";
import { KeewayError, isSessionId } from "./messages";
import { ariaLabel, resolveStyle, type ButtonStyleOptions } from "./options";
import { fetchSessionSummary } from "./session";
import { THEME_TOKENS } from "./theme";

export interface KeewayButtonProps extends ButtonStyleOptions, Omit<CheckoutCallbacks, "onReady"> {
  /** A session id your server already created. */
  session?: string | null;
  /** Or create it on press: return the session id from your server. Shows the loading state while it runs. */
  createSession?: () => Promise<string> | string;
  /** Force the disabled state. */
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** The Pay with Keeway button. It opens the checkout sheet on press. */
export function KeewayButton(props: KeewayButtonProps) {
  const { session, createSession, disabled: forceDisabled, style, testID, onError } = props;
  const s = resolveStyle(props);
  const t = THEME_TOKENS[s.theme];
  const [busy, setBusy] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [methods, setMethods] = useState<string[]>(DEFAULT_METHODS);
  const rendered = useRef(false);

  const disabled = !!forceDisabled || (!isSessionId(session) && typeof createSession !== "function");

  useEffect(() => {
    if (rendered.current) return;
    rendered.current = true;
    track("keeway_sdk_button_rendered", { prefix: s.prefix, theme: s.theme, shape: s.shape, height: s.height, tagline: s.tagline });
  }, [s.prefix, s.theme, s.shape, s.height, s.tagline]);

  useEffect(() => {
    if (!s.tagline || !isSessionId(session)) return;
    let live = true;
    void fetchSessionSummary(session).then((summary) => {
      if (live && summary?.methods.length) setMethods(summary.methods);
    });
    return () => {
      live = false;
    };
  }, [session, s.tagline]);

  const fail = useCallback((err: unknown) => {
    const e =
      err instanceof KeewayError ? err : new KeewayError("create_session_failed", String((err as Error)?.message ?? err));
    onError?.(e);
  }, [onError]);

  const onPress = useCallback(async () => {
    if (busy || disabled) return;
    track("keeway_sdk_button_clicked", { prefix: s.prefix, theme: s.theme, shape: s.shape });
    setBusy(true);
    try {
      let id = session ?? null;
      if (!isSessionId(id)) {
        id = await createSession!();
        if (!isSessionId(id)) throw new KeewayError("invalid_session", "Keeway: createSession must return a session id");
      }
      setOpenId(id);
    } catch (err) {
      setBusy(false);
      fail(err);
    }
  }, [busy, disabled, session, createSession, fail, s.prefix, s.theme, s.shape]);

  const radius = s.shape === "pill" ? s.height / 2 : 8;
  const font = Math.round(s.height * 0.33);
  const icon = Math.round(s.height * 0.4);

  const boxStyle = ({ pressed, hovered }: PressableStateCallbackType & { hovered?: boolean }): StyleProp<ViewStyle> => [
    styles.button,
    {
      height: s.height,
      borderRadius: radius,
      paddingHorizontal: Math.round(s.height * 0.4),
      backgroundColor: disabled ? t.disabledBg : pressed ? t.pressed : hovered && !busy ? t.hover : t.bg,
      borderColor: disabled ? t.disabledBorder : t.border,
    },
  ];

  const fg = disabled ? t.disabledFg : t.fg;

  return (
    <View style={[styles.wrap, style]} testID={testID}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={ariaLabel(s.prefix)}
        accessibilityState={{ disabled, busy }}
        disabled={disabled || busy}
        onPress={onPress}
        style={boxStyle}
      >
        {busy ? (
          <ActivityIndicator color={t.icon} size="small" />
        ) : (
          <View style={styles.row}>
            <Text style={[styles.prefix, { color: fg, fontSize: font }]} allowFontScaling={false}>
              {s.prefix}
            </Text>
            <View style={[styles.brand, { marginLeft: Math.round(font * 0.35) }]}>
              <Svg
                width={Math.round((icon * 43) / 47)}
                height={icon}
                viewBox={ICON_VIEWBOX}
                opacity={disabled ? 0.55 : 1}
                accessibilityElementsHidden
                importantForAccessibility="no"
              >
                <Path d={ICON_PATH} fill={t.icon} fillRule="evenodd" clipRule="evenodd" />
              </Svg>
              <Text
                style={[styles.brandText, { color: fg, fontSize: font, marginLeft: Math.round(font * 0.3) }]}
                allowFontScaling={false}
              >
                Keeway
              </Text>
            </View>
          </View>
        )}
      </Pressable>
      {s.tagline ? <Text style={styles.tagline}>{taglineFor(methods)}</Text> : null}
      <KeewayCheckout
        sessionId={openId}
        onReady={() => setBusy(false)}
        onSuccess={props.onSuccess}
        onCancel={props.onCancel}
        onExpired={props.onExpired}
        onError={onError}
        onClose={() => {
          setOpenId(null);
          setBusy(false);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignSelf: "stretch", minWidth: MIN_WIDTH },
  button: { borderWidth: 1, alignItems: "center", justifyContent: "center" },
  row: { flexDirection: "row", alignItems: "center" },
  prefix: { fontWeight: "400", letterSpacing: 0.2 },
  brand: { flexDirection: "row", alignItems: "center" },
  brandText: { fontWeight: "600", letterSpacing: 0.2 },
  tagline: { marginTop: 6, textAlign: "center", fontSize: 12, lineHeight: 16, color: "#6B7178" },
});
