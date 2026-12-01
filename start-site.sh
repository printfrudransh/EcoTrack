#!/usr/bin/env bash

# ==============================================================================
# 🌱 EcoTrack — Campus Sustainability Platform Startup Script
# Initializes MySQL, Express Backend API, and Vite Frontend Dev Server
# ==============================================================================

# Move to the directory where this script is located (EcoTrack root)
DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" >/dev/null 2>&1 && pwd )"
cd "$DIR"

# ANSI Color codes
GREEN='\033[0;32m'
CYAN='\033[0;36m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BOLD='\033[1m'
NC='\033[0m' # No Color

echo -e "${GREEN}${BOLD}"
echo "=================================================================="
echo "🌱  ECOTRACK — INITIALIZING SYSTEM SERVICES"
echo "=================================================================="
echo -e "${NC}"

PIDS_TO_KILL=()

cleanup() {
  echo ""
  echo -e "${YELLOW}🛑 Shutting down EcoTrack services...${NC}"
  for pid in "${PIDS_TO_KILL[@]}"; do
    if kill -0 "$pid" 2>/dev/null; then
      kill "$pid" 2>/dev/null
    fi
  done
  echo -e "${GREEN}✨ EcoTrack services stopped cleanly.${NC}"
  exit 0
}

trap cleanup SIGINT SIGTERM

# ------------------------------------------------------------------------------
# 1. Check and Start MySQL
# ------------------------------------------------------------------------------
echo -e "${CYAN}▶ [1/3] Checking MySQL Database...${NC}"

MYSQL_RUNNING=0
if lsof -i :3306 >/dev/null 2>&1 || [ -S "/tmp/mysql_ecotrack.sock" ]; then
  MYSQL_RUNNING=1
  echo -e "${GREEN}  ✓ MySQL is already active and listening.${NC}"
else
  # Find mysqld executable
  MYSQLD_BIN=""
  if command -v mysqld &>/dev/null; then
    MYSQLD_BIN="$(command -v mysqld)"
  elif [ -x "/usr/local/mysql/bin/mysqld" ]; then
    MYSQLD_BIN="/usr/local/mysql/bin/mysqld"
  elif [ -x "/usr/local/mysql-8.4.11-macos15-arm64/bin/mysqld" ]; then
    MYSQLD_BIN="/usr/local/mysql-8.4.11-macos15-arm64/bin/mysqld"
  fi

  if [ -z "$MYSQLD_BIN" ]; then
    echo -e "${RED}  ✗ Error: mysqld binary not found in standard paths.${NC}"
    echo -e "${YELLOW}    Please ensure MySQL 8.x is installed.${NC}"
  else
    echo -e "${YELLOW}  • Starting MySQL using ${DIR}/my_local.cnf...${NC}"
    # Remove any stale truncation marker and undo tablespaces if an unclean shutdown occurred
    if ls "$DIR/.mysql_data/"undo_*_trunc.log 1>/dev/null 2>&1; then
      rm -f "$DIR/.mysql_data/"undo* 2>/dev/null
    fi
    "$MYSQLD_BIN" --defaults-file="$DIR/my_local.cnf" > "$DIR/.mysql.log" 2>&1 &
    MYSQL_PID=$!
    PIDS_TO_KILL+=("$MYSQL_PID")

    # Wait up to 10 seconds for socket / port
    for i in {1..20}; do
      if lsof -i :3306 >/dev/null 2>&1 || [ -S "/tmp/mysql_ecotrack.sock" ]; then
        MYSQL_RUNNING=1
        break
      fi
      sleep 0.5
    done

    if [ "$MYSQL_RUNNING" -eq 1 ]; then
      echo -e "${GREEN}  ✓ MySQL started successfully.${NC}"
    else
      echo -e "${RED}  ✗ Warning: MySQL did not respond within 10 seconds. Check .mysql.log for details.${NC}"
    fi
  fi
fi

# ------------------------------------------------------------------------------
# 2. Check and Start Express Backend API (Port 5001)
# ------------------------------------------------------------------------------
echo -e "${CYAN}▶ [2/3] Checking Backend API (Port 5001)...${NC}"

BACKEND_RUNNING=0
if lsof -i :5001 >/dev/null 2>&1; then
  BACKEND_RUNNING=1
  echo -e "${GREEN}  ✓ Backend API is already running on port 5001.${NC}"
else
  echo -e "${YELLOW}  • Starting Backend server (node backend/src/server.js)...${NC}"
  node "$DIR/backend/src/server.js" &
  BACKEND_PID=$!
  PIDS_TO_KILL+=("$BACKEND_PID")

  # Wait for backend to be ready
  for i in {1..20}; do
    if lsof -i :5001 >/dev/null 2>&1; then
      BACKEND_RUNNING=1
      break
    fi
    sleep 0.5
  done

  if [ "$BACKEND_RUNNING" -eq 1 ]; then
    echo -e "${GREEN}  ✓ Backend API is ready at http://localhost:5001${NC}"
  else
    echo -e "${RED}  ✗ Warning: Backend did not report ready within 10 seconds.${NC}"
  fi
fi

# ------------------------------------------------------------------------------
# 3. Check and Start Vite Frontend (Port 5173)
# ------------------------------------------------------------------------------
echo -e "${CYAN}▶ [3/3] Checking Frontend Dev Server (Port 5173)...${NC}"

if lsof -i :5173 >/dev/null 2>&1; then
  echo -e "${GREEN}  ✓ Frontend dev server is already running on port 5173.${NC}"
  echo ""
  echo -e "${GREEN}${BOLD}=================================================================="
  echo -e "🚀  ECOTRACK IS ACTIVE AND RUNNING"
  echo -e "=================================================================="
  echo -e "  • Frontend Web App : ${CYAN}http://localhost:5173/${NC}"
  echo -e "  • Admin Dashboard  : ${CYAN}http://localhost:5173/admin/login${NC}"
  echo -e "  • Backend API      : ${CYAN}http://localhost:5001/${NC}"
  echo -e "==================================================================${NC}"
  echo -e "${YELLOW}Press Ctrl+C at any time to exit.${NC}"
  while true; do
    sleep 3600 &
    wait $!
  done
else
  echo ""
  echo -e "${GREEN}${BOLD}=================================================================="
  echo -e "🚀  STARTING ECOTRACK FRONTEND DEV SERVER"
  echo -e "=================================================================="
  echo -e "  • Frontend Web App : ${CYAN}http://localhost:5173/${NC}"
  echo -e "  • Admin Dashboard  : ${CYAN}http://localhost:5173/admin/login${NC}"
  echo -e "  • Backend API      : ${CYAN}http://localhost:5001/${NC}"
  echo -e "==================================================================${NC}"
  echo -e "${YELLOW}Press Ctrl+C to stop all EcoTrack services.${NC}\n"

  # Launch Vite and wait for it
  npm run dev
fi
