# Push Notifications

**Status:** Open

**Blocks:** Mobile Phase 6c ([09-mobile-app](../09-mobile-app.md))

## Context

Push notifications were deferred in web MVP. Mobile DMs and board reply alerts need **APNs (iOS)** and **FCM (Android)**. Cable API remains on PowerEdge T440; push delivery uses Apple/Google infrastructure, not self-hosted.

## Architecture

```mermaid
flowchart LR
  api[CableApi]
  pg[(DeviceTokens)]
  fcm[FCM]
  apns[APNs]
  ios[iOS_App]
  android[Android_App]

  ios -->|register_token| api
  android -->|register_token| api
  api --> pg
  api -->|on_new_dm_or_reply| fcm
  api -->|on_new_dm_or_reply| apns
  fcm --> android
  apns --> ios
```

## Cable backend additions

| Piece | Purpose |
|-------|---------|
| `DeviceTokens` table | UserId, platform, token, lastSeenAt |
| `POST /api/devices/register` | Upsert token after login (auth required) |
| `DELETE /api/devices/{id}` | Revoke on logout |
| Push dispatch | Background job or inline on message create — sends to FCM/APNs |

Full endpoint detail → [09-mobile-app](../09-mobile-app.md).

## Options

| Area | Options | Notes |
|------|---------|-------|
| **Android delivery** | FCM (Firebase Cloud Messaging) | Standard; requires Firebase project; free tier |
| **iOS delivery** | APNs via Apple Developer account | Required for App Store; p8 key or cert |
| **Dispatch from Cable** | Direct HTTP to FCM/APNs vs queue + worker | Worker reduces API latency on post; optional Redis later |
| **Web push** | Browser Push API | Out of scope for native mobile MVP; could extend later |

## Self-hosting note

T440 hosts Cable API only. **Push tokens and message content** flow: Cable → FCM/APNs → device. No change to the on-prem hosting model; Firebase project is a small external dependency for Android (and optional for unified tooling).

## Events to notify (MVP)

| Event | Notify |
|-------|--------|
| New DM received | Recipient |
| Reply to user's board post | Post author |
| @mention (future) | Mentioned user |

Board-wide live activity does not require push if polling suffices while app is open.

## Next steps

1. Create Apple Developer + Firebase projects
2. Implement `DeviceTokens` migration and register endpoint in Cable
3. Choose dispatch pattern (sync vs background worker)
4. Integrate Expo Notifications or native SDK in mobile app (depends on [mobile-stack-choice](mobile-stack-choice.md))
5. Test on physical devices (simulators limited for push)

## Decision log

| Date | Choice | Notes |
|------|--------|-------|
| — | Pending | Tied to mobile stack choice for client SDK |
