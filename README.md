# @keeway/react-native

Take payments with Keeway in a React Native or Expo app. Your customer pays by bank transfer (naira) or USDC on Base. You get paid in your Keeway business account.

- `KeewayButton` draws the "Pay with Keeway" button and opens the checkout.
- `KeewayCheckout` is the checkout sheet on its own, for your own button.

The checkout runs in a sheet that loads `pay.keeway.io`. Create sessions and check webhooks on your server with [`@keeway/js/server`](https://www.npmjs.com/package/@keeway/js).

## Install

Expo:

```sh
npx expo install @keeway/react-native react-native-webview react-native-svg
```

React Native CLI:

```sh
npm install @keeway/react-native react-native-webview react-native-svg
cd ios && pod install
```

## How it works

1. Your server creates a checkout session with your secret key.
2. The app shows `KeewayButton` with that session id, or creates it on press.
3. The customer pays in the Keeway sheet.
4. Keeway sends a signed webhook to your server. Give value only after you check it.

Never put your secret key in the app.

## Use

```tsx
import { KeewayButton } from "@keeway/react-native";

export function Checkout({ orderId }: { orderId: string }) {
  return (
    <KeewayButton
      prefix="Pay with"
      theme="black"
      shape="rect"
      createSession={() =>
        fetch(`https://your-server.example/orders/${orderId}/keeway-session`, { method: "POST" })
          .then((r) => r.json())
          .then((r) => r.id)
      }
      onSuccess={({ sessionId }) => confirmOnServer(sessionId)}
      onCancel={() => {}}
      onExpired={() => {}}
      onError={(err) => console.warn(err.code, err.message)}
    />
  );
}
```

Already have a session id? Pass `session="cs_live_..."` instead of `createSession`.

## Button options

The same names work in `@keeway/js` and the widget.keeway.io script tag.

| Option     | Values                                        | Default      |
| ---------- | --------------------------------------------- | ------------ |
| `prefix`   | `"Pay with"`, `"Checkout with"`, `"Buy with"` | `"Pay with"` |
| `theme`    | `"black"`, `"white"`, `"outline"`             | `"black"`    |
| `shape`    | `"rect"`, `"pill"`                            | `"rect"`     |
| `height`   | 40 to 55                                      | 48           |
| `tagline`  | `true`, `false`                               | `true`       |
| `disabled` | `true`, `false`                               | `false`      |

- The button always ends with the Keeway icon and "Keeway". The prefix is a fixed list, not free text.
- It fills the width of its parent, with a minimum of 160.
- The tagline lists the methods switched on for the session, like "Naira or USDC".
- It is disabled until it has a `session` or a `createSession` function, and shows a spinner while the checkout opens.

## Callbacks

| Callback    | Gets                            |
| ----------- | ------------------------------- |
| `onSuccess` | `{ sessionId, status: "paid" }` |
| `onCancel`  | `{ sessionId }`                 |
| `onExpired` | `{ sessionId }`                 |
| `onError`   | `KeewayError` with `code`       |

`onSuccess` means the checkout page saw the payment. Always confirm on your server before you give value.

## Your own button

```tsx
import { KeewayCheckout } from "@keeway/react-native";

const [sessionId, setSessionId] = useState<string | null>(null);

<KeewayCheckout
  sessionId={sessionId}
  onSuccess={() => {}}
  onClose={() => setSessionId(null)}
/>;
```

## Testing

Use a `sk_test_` key on your server. Test sessions start with `cs_test_` and never move real money.

```ts
import { configureKeeway } from "@keeway/react-native";

configureKeeway({ checkoutUrl: "https://pay.staging.keeway.io", apiUrl: "https://api.staging.keeway.io" });
```

## Analytics

The button sends anonymous usage events (rendered, pressed, opened, paid, cancelled). They hold no personal data. Turn them off with `configureKeeway({ analytics: false })`.

---

Secured by [Keeway.io](https://keeway.io)
