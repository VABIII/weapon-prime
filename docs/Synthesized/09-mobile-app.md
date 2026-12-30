# 09 — Mobile App (iOS + Android)

## Purpose

Defines native mobile clients for iOS and Android: screen map, Cable API usage, native capabilities, backend extensions, and delivery sub-phases. Mobile starts **after web MVP** (Phase 6+).

## Decisions locked in

- **Native apps** for iOS and Android — not a PWA-only substitute for mobile
- **Post-web MVP** — begin after Phase 5 ops hardening and Chattanooga pilot gates pass
- **Same Cable backend** — no mobile API fork; extend Cable only for device tokens and push
- **Feature parity target** — discovery → community → DMs, matching web route semantics
- **Deep link path parity** — app routes mirror web paths; support universal links (iOS) and app links (Android); optional custom scheme `clm://` for development

## Architecture

```mermaid
flowchart TB
  subgraph clients [ClientApps]
    web[Apollo_Web]
    ios[iOS_App]
    android[Android_App]
  end
  subgraph onprem [PowerEdgeT440]
    api[CableApi]
    pg[(PostgreSQL)]
    minio[MinIO]
  end
  web --> api
  ios --> api
  android --> api
  ios --> minio
  android --> minio
  api --> pg
```

All clients share the OpenAPI contract, JWT auth, and MinIO media URLs documented in [02-backend-cable-mercury](02-backend-cable-mercury.md) and [05-media-and-storage](05-media-and-storage.md).

## Screen / route map

Web routes in [03-frontend-apollo](03-frontend-apollo.md) are canonical for deep linking.

| Web route | Mobile screen |
|-----------|---------------|
| `/` | Home / Today's shows |
| `/venues` | Venue list |
| `/venues/{slug}` | Venue detail (Shows tab) |
| `/venues/{slug}/community` | Venue board |
| `/venues/{slug}/events/{eventId}/community` | Event board |
| `/messages` | DM inbox |
| `/messages/{id}` | DM thread |
| `/login`, `/register` | Auth stack |

SEO and JSON-LD are web-only → [07-seo-and-discovery](07-seo-and-discovery.md).

## Mobile-native capabilities

| Capability | Implementation |
|------------|----------------|
| Camera / gallery upload | Native picker → presign → MinIO PUT → post with `mediaIds` (same as [04-community-and-messaging](04-community-and-messaging.md)) |
| Secure token storage | iOS Keychain / Android Keystore for refresh token |
| Push notifications | FCM + APNs; device register API → [open-research/push-notifications](open-research/push-notifications.md) |
| Foreground refresh | Poll boards/DM inbox while app active (web Option B parity) |
| Offline cache | Optional read-only cache of today's shows — post-MVP |

## Cable backend extensions

Mobile-specific additions only; ingest/Mercury/MinIO poster pipeline unchanged.

| Addition | Purpose |
|----------|---------|
| `DeviceTokens` entity | UserId, platform (`ios` \| `android`), push token, device id, lastSeenAt |
| `POST /api/devices/register` | Register or update push token (auth required) |
| `DELETE /api/devices/{id}` | Revoke token on logout |
| Push dispatch service | Send to FCM/APNs on new DM or board reply to user's post |

Brief pointer in [02-backend-cable-mercury](02-backend-cable-mercury.md#mobile-extensions).

## Delivery sub-phases (Phase 6)

| Sub-phase | Deliverables | Exit criteria |
|-----------|--------------|---------------|
| **6a Discovery** | Home, venues, venue detail, auth | Chattanooga events on TestFlight + internal Android track |
| **6b Community** | Boards, image upload, report flow | Auth post + presign upload on device |
| **6c Messaging** | DMs, push for new messages | Inbox/thread parity; push on both platforms |
| **6d Store release** | App Store + Play Store | Privacy policy, ToS, moderation links |

Depends on stable Cable read API + auth (web Phases 0–1) and pilot validation (Phase 5). Does not require SEO completion.

→ Full roadmap context: [08-delivery-roadmap](08-delivery-roadmap.md)

## Project layout (placeholder)

Stack TBD → [open-research/mobile-stack-choice](open-research/mobile-stack-choice.md)

```
clients/
  web/          # apollo_redux
  mobile/       # TBD: Expo | Capacitor | Flutter | MAUI
packages/
  api-client/   # OpenAPI-generated client — shared where stack allows
```

## App store considerations

- UGC (boards, photos) requires moderation story → [open-research/moderation-and-legal](open-research/moderation-and-legal.md)
- Privacy policy and terms linked from app and store listings
- Age rating reflects user-generated content and messaging
- Export compliance and data collection disclosures for auth + push tokens

## Risks

| Risk | Mitigation |
|------|------------|
| App Store rejection for UGC | Report flow, moderator role, ToS before 6d |
| Stack choice delays sharing with web | Prototype early; see open research |
| Push complexity | Start with DM-only notifications in 6c |
| On-prem API latency | Acceptable for MVP; monitor p95 from mobile networks |

## Dependencies

- Web routes and API → [03-frontend-apollo](03-frontend-apollo.md)
- Boards/DMs/media → [04-community-and-messaging](04-community-and-messaging.md)
- Auth/JWT → [02-backend-cable-mercury](02-backend-cable-mercury.md)
- Rollout timing → [08-delivery-roadmap](08-delivery-roadmap.md)

## Open research

- [Mobile stack choice](open-research/mobile-stack-choice.md) — Expo vs Capacitor vs Flutter vs MAUI
- [Push notifications](open-research/push-notifications.md) — FCM, APNs, Cable device registry
