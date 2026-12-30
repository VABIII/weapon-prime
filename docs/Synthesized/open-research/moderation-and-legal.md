# Moderation and Legal

**Status:** Open

**Blocks:** Phase 2 community MVP ([04-community-and-messaging](../04-community-and-messaging.md))

## Context

User-generated photos and messages on venue/event boards require abuse handling and legal coverage. Venue scraping also has TOS considerations.

## Topics to resolve

| Topic | Questions |
|-------|-----------|
| **UGC Terms of Use** | What users grant on upload? Prohibited content? |
| **Takedown process** | Who can request removal? SLA for moderator response? |
| **Scraping legality** | Per-venue TOS review before enabling scrapers |
| **Crowd photos** | Liability for photos of attendees at shows |
| **DMCA / copyright** | Process if user uploads copyrighted poster art |
| **Age / content policy** | Minimum age for accounts? |

## MVP minimum (already planned)

- Auth required to post/upload
- Rate limits per user and IP
- Report flow + moderator role
- Board pages `noindex` until quality gates met
- Terms acceptance on register (content TBD)

## Next steps

1. Draft short Terms of Use and Privacy Policy for community features
2. Add venue scraping to city onboarding checklist (legal review column)
3. Define moderator workflow: report → review → soft-delete / ban
4. Consult local requirements if operating as public-facing brand

## Decision log

| Date | Choice | Notes |
|------|--------|-------|
| — | Pending | City-scale plan mentions legal/TOS in venue checklist only |
