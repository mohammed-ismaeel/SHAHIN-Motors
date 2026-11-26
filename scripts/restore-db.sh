#!/usr/bin/env bash
# ==============================================================================
# SHAHIN Motors — PostgreSQL Database Restoration Script (Production / Staging)
# Safely restores from custom compressed backup archives
# ==============================================================================
set -euo pipefail

if [ "$#" -lt 1 ]; then
    echo "Usage: $0 <path-to-backup-file.dump> [target-database-name]"
    exit 1
fi

BACKUP_FILE="$1"
DB_NAME="${2:-${POSTGRES_DB:-ztr_motors}}"
DB_HOST="${DB_HOST:-postgres}"
DB_PORT="${DB_PORT:-5432}"
DB_USER="${POSTGRES_USER:-ztr_user}"

if [ ! -f "${BACKUP_FILE}" ]; then
    echo "[ERROR] Backup archive '${BACKUP_FILE}' does not exist."
    exit 1
fi

echo "=========================================================="
echo "  SHAHIN Motors — PostgreSQL Database Restoration         "
echo "=========================================================="
echo "Archive File:  ${BACKUP_FILE}"
echo "Target Host:   ${DB_HOST}:${DB_PORT}"
echo "Database:      ${DB_NAME}"
echo "Database User: ${DB_USER}"
echo ""

# Step 1: Pre-Restoration Archive Integrity Check
echo "--- 1. Pre-Restoration Archive Inspection ---"
pg_restore -l "${BACKUP_FILE}" | head -n 15
echo "... Archive Table of Contents verified successfully."

# Step 2: Confirmation Warning
echo ""
echo "[WARNING] This operation will clean and replace existing tables in '${DB_NAME}'."
read -p "Type 'RESTORE' to proceed: " CONFIRMATION
if [ "${CONFIRMATION}" != "RESTORE" ]; then
    echo "Restoration aborted by user."
    exit 0
fi

# Step 3: Execute Restoration
echo "--- 2. Executing Restoration ---"
pg_restore \
  -h "${DB_HOST}" \
  -p "${DB_PORT}" \
  -U "${DB_USER}" \
  -d "${DB_NAME}" \
  --clean \
  --if-exists \
  --no-owner \
  --no-privileges \
  -v \
  "${BACKUP_FILE}"

echo ""
echo "[SUCCESS] Database restoration complete. All tables recovered."
