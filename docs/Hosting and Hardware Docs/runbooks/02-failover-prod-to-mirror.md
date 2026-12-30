# runbooks/02 — Failover Prod to Mirror

Manual failover when **VD_Prod** fails or prod data is corrupted. Assumes **warm sync** has been running — mirror data may be up to **15 minutes** stale.

**Practice this once** on a maintenance window before relying on it.

## When to use

- VD_Prod RAID degraded and you need to serve from mirror
- Accidental prod data corruption
- Planned migration while replacing prod drives

## Prerequisites

- Mirror has recent `last_sync.json` (check age on health monitor or file directly)
- You have SSH access to **`weapon-x`** (`vabiii@<LAN IP>`)
- You accept **RPO** = time since last warm sync

## Failover steps

### 1. Stop production stack

```bash
cd /srv/clm/prod/compose
docker compose -f docker-compose.prod.yml down
```

### 2. Assess prod volume

```bash
df -h /srv/clm/prod /srv/clm/mirror
cat /srv/clm/mirror/last_sync.json
```

If prod RAID is dead but mirror is healthy, continue.

### 3. Point stack at mirror data

**Option A — Symlink swap (quick MVP):**

```bash
mv /srv/clm/prod/postgres /srv/clm/prod/postgres.broken
mv /srv/clm/prod/minio /srv/clm/prod/minio.broken
ln -s /srv/clm/mirror/pg/latest /srv/clm/prod/postgres-restore
```

**Option B — Edit compose bind mounts** to use `/srv/clm/mirror/...` paths directly (preferred for clarity). See comments in `docker-compose.prod.yml`.

### 4. Restore Postgres from latest dump

Warm sync stores dumps under `/srv/clm/mirror/pg/`:

```bash
LATEST=$(ls -t /srv/clm/mirror/pg/*.dump | head -1)
docker compose -f docker-compose.prod.yml up -d postgres
sleep 10
docker exec -i cable-db pg_restore -U vern -d cabledb --clean --if-exists < "$LATEST"
```

Adjust user/db names to match prod env.

### 5. MinIO from mirror

If mirror filesystem has MinIO data under `/srv/clm/mirror/minio/`:

```bash
# Point minio volume to mirror copy or sync into prod path:
rsync -a /srv/clm/mirror/minio/ /srv/clm/prod/minio/
```

### 6. Start full stack

```bash
docker compose -f docker-compose.prod.yml up -d
curl -s http://localhost:5265/health
```

### 7. Verify

- [ ] Cable `/health` returns OK
- [ ] Sample event read from API
- [ ] MinIO poster object accessible
- [ ] Record failover time and data loss window in inventory change log

### 8. After hardware repair

When VD_Prod is healthy again:

1. Reverse sync mirror → new prod volumes
2. Re-enable warm sync timer
3. Run failover drill again

## Rollback

If failover fails, stop compose, restore original bind mounts, investigate logs, restore from `/srv/clm/backups` restic repo → [03-restore-from-backup.md](03-restore-from-backup.md).

## Related

- [04-mirror-strategies.md](../04-mirror-strategies.md)
- [03-restore-from-backup.md](03-restore-from-backup.md)
