#!/bin/bash
BACKUP_DIR="/root/.openclaw/workspace/laowang3/backups"
DB="/root/.openclaw/workspace/laowang3/data/wujin.db"
mkdir -p "$BACKUP_DIR"
DATE=$(date +%Y%m%d_%H%M%S)
sqlite3 "$DB" ".backup '$BACKUP_DIR/wujin_$DATE.db'"
find "$BACKUP_DIR" -name 'wujin_*.db' -mtime +14 -delete
echo "[$(date)] Backup: wujin_$DATE.db ($(ls -lh $BACKUP_DIR/wujin_$DATE.db | awk '{print $5}'))"
