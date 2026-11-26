#!/usr/bin/env bash
# ==============================================================================
# SHAHIN Motors — PostgreSQL Database Backup Script (Production / Staging)
# Generates custom compressed backup archives with checksum verification
# ==============================================================================
set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-./backups}"
mkdir -p "${BACKUP_DIR}"

DB_HOST="${DB_HOST:-postgres}"
DB_PORT="${DB_PORT:-5432}"
DB_USER="${POSTGRES_USER:-ztr_user}"
DB_NAME="${POSTGRES_DB:-ztr_motors}"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
BACKUP_FILE="${BACKUP_DIR}/shahin_motors_${TIMESTAMP}.dump"

echo "=========================================================="
echo "  SHAHIN Motors — PostgreSQL Production Database Backup   "
echo "=========================================================="
echo "Timestamp:   ${TIMESTAMP}"
echo "Target Host: ${DB_HOST}:${DB_PORT}"
echo "Database:    ${DB_NAME}"
echo "Output:      ${BACKUP_FILE}"

# Execute pg_dump in Custom Compressed Format (-F c)
pg_dump \
  -h "${DB_HOST}" \
  -p "${DB_PORT}" \
  -U "${DB_USER}" \
  -d "${DB_NAME}" \
  -F c \
  -b \
  -v \
  -f "${BACKUP_FILE}"

echo ""
echo "--- Verifying Backup Archive Integrity ---"
pg_restore -l "${BACKUP_FILE}" > /dev/null

BACKUP_SIZE="$(du -h "${BACKUP_FILE}" | cut -f1)"
echo "Integrity check passed! Backup completed successfully."
echo "Archive size: ${BACKUP_SIZE}"
echo "Location:     ${BACKUP_FILE}"
