# runbooks/03 — Restore from Backup

Restore procedures for OS loss, database corruption, or disaster recovery. **RAID mirror and restic serve different purposes** — know which to use.

## Backup layers

| Layer | Location | Protects against |
|-------|----------|------------------|
| VD_Prod RAID 1 | Same server | Single drive failure in prod pair |
| VD_Mirror warm sync | Same server | Prod VD failure (with RPO lag) |
| restic encrypted repo | `/srv/clm/backups` + off-site copy | Delete, corruption, ransomware, fire (if off-site) |

## Restore Postgres from warm sync dump

```bash
LATEST=$(ls -t /srv/clm/mirror/pg/cabledb_*.dump | head -1)
docker compose -f /srv/clm/prod/compose/docker-compose.prod.yml stop cable-api
docker exec -i cable-db pg_restore -U vern -d cabledb --clean --if-exists < "$LATEST"
docker compose -f /srv/clm/prod/compose/docker-compose.prod.yml start cable-api
```

## Restore MinIO from mirror

```bash
docker compose -f /srv/clm/prod/compose/docker-compose.prod.yml stop minio
rsync -a --delete /srv/clm/mirror/minio/ /srv/clm/prod/minio/
docker compose -f /srv/clm/prod/compose/docker-compose.prod.yml start minio
```

## Restore from restic (encrypted repo)

List snapshots:

```bash
export RESTIC_REPOSITORY=/srv/clm/backups/restic
export RESTIC_PASSWORD_FILE=/etc/clm/restic-password
restic snapshots
```

Restore latest to temp path:

```bash
restic restore latest --target /tmp/restic-restore
```

Copy needed paths back to prod/mirror mounts.

## Full OS reinstall

If **VD_OS** fails:

1. Replace drive; recreate VD_OS in PERC
2. Reinstall Ubuntu — [02-ubuntu-install-and-drivers.md](../02-ubuntu-install-and-drivers.md)
3. Reformat/mount VD_Prod and VD_Mirror if intact (data may survive)
4. If prod VD lost, failover from mirror — [02-failover-prod-to-mirror.md](02-failover-prod-to-mirror.md)
5. Restore off-site restic copy if mirror also lost
6. Redeploy compose, warm sync, health monitor

## Monthly drill checklist

- [ ] Identify latest restic snapshot age
- [ ] Restore one Postgres dump to a **test** database name
- [ ] Verify one MinIO object from mirror path
- [ ] Log drill date in [00-hardware-inventory.md](../00-hardware-inventory.md)

## Related

- [04-mirror-strategies.md](../04-mirror-strategies.md)
- [06-hosting-and-operations](../Synthesized/06-hosting-and-operations.md) — off-site backup requirement
