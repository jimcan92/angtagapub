#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_DIR="${ANGTAGAPUB_APP_DIR:-$(cd "${SCRIPT_DIR}/.." && pwd)}"
BUILD_CMD="${ANGTAGAPUB_BUILD_CMD:-pnpm build}"
RESTART_CMD="${ANGTAGAPUB_RESTART_CMD:-sudo systemctl restart angtagapub.service}"
HEALTH_URL="${ANGTAGAPUB_HEALTH_URL:-http://127.0.0.1:5007/}"
HEALTH_TIMEOUT="${ANGTAGAPUB_HEALTH_TIMEOUT:-15}"
HEALTH_INTERVAL="${ANGTAGAPUB_HEALTH_INTERVAL:-1}"
GRAPHIFY_BIN="${ANGTAGAPUB_GRAPHIFY_BIN:-${HOME}/.local/bin/graphify-refresh}"

usage() {
	cat <<'EOF'
Usage: scripts/redeploy.sh [--rollback]

  (default)   Staged build into build.next/, controlled swap into build/
              (retaining previous build in build.prev/), restart angtagapub.service,
              verify health, and auto-rollback on failure.
  --rollback  Restore build.prev/ into build/, restart angtagapub.service, and verify health.
EOF
}

wait_for_health() {
	local attempt status
	for ((attempt = 1; attempt <= HEALTH_TIMEOUT; attempt++)); do
		status="$(curl -sS -o /dev/null -w '%{http_code}' --max-time 2 "${HEALTH_URL}" 2>/dev/null || echo "000")"
		if [[ "${status}" =~ ^[23][0-9][0-9]$ ]]; then
			echo "Health check passed (${HEALTH_URL} -> HTTP ${status})."
			return 0
		fi
		if ((attempt < HEALTH_TIMEOUT)); then
			sleep "${HEALTH_INTERVAL}"
		fi
	done
	echo "Health check failed after ${HEALTH_TIMEOUT} attempts (${HEALTH_URL} -> HTTP ${status:-000})." >&2
	return 1
}

do_rollback() {
	cd "${APP_DIR}"

	if [[ ! -d "build.prev" || ! -f "build.prev/index.js" ]]; then
		echo "Cannot rollback: ${APP_DIR}/build.prev/index.js does not exist." >&2
		exit 1
	fi

	ROLLBACK_TMP_OLD="build.rollback-tmp.$$"
	ROLLBACK_MOVED_CURRENT=0

	cleanup_rollback() {
		if [[ "${ROLLBACK_MOVED_CURRENT:-0}" -eq 1 && -d "${ROLLBACK_TMP_OLD:-}" && ! -e "build" ]]; then
			mv "${ROLLBACK_TMP_OLD}" "build" || true
		fi
	}
	trap cleanup_rollback EXIT

	echo "Restoring build.prev -> build..."
	if [[ -e "build" ]]; then
		mv "build" "${ROLLBACK_TMP_OLD}"
		ROLLBACK_MOVED_CURRENT=1
	fi
	mv "build.prev" "build"
	if [[ "${ROLLBACK_MOVED_CURRENT}" -eq 1 ]]; then
		rm -rf "${ROLLBACK_TMP_OLD}"
		ROLLBACK_MOVED_CURRENT=0
	fi
	trap - EXIT

	echo "Restarting service..."
	bash -c "${RESTART_CMD}"

	echo "Verifying health at ${HEALTH_URL}..."
	wait_for_health

	echo "Rollback complete."
}

do_deploy() {
	cd "${APP_DIR}"

	STAGE_DIR="build.next"
	STALE_PREV="build.prev.stale.$$"
	SWAP_COMPLETE=0
	MOVED_OLD_PREV=0
	MOVED_LIVE_TO_PREV=0
	local had_prev_live=0

	cleanup_staging() {
		if [[ "${SWAP_COMPLETE:-0}" -eq 0 ]]; then
			if [[ "${MOVED_LIVE_TO_PREV:-0}" -eq 1 && ! -e "build" && -e "build.prev" ]]; then
				mv "build.prev" "build" || true
			fi
			if [[ "${MOVED_OLD_PREV:-0}" -eq 1 && ! -e "build.prev" && -e "${STALE_PREV:-}" ]]; then
				mv "${STALE_PREV}" "build.prev" || true
			fi
			if [[ -n "${STAGE_DIR:-}" ]]; then
				rm -rf "${STAGE_DIR}" || true
			fi
		fi
	}
	trap cleanup_staging EXIT

	echo "Cleaning stale ${STAGE_DIR}..."
	rm -rf "${STAGE_DIR}"

	echo "Building staged bundle into ${STAGE_DIR}..."
	BUILD_OUT="${STAGE_DIR}" ANGTAGAPUB_BUILD_OUT="${STAGE_DIR}" bash -c "${BUILD_CMD}"

	if [[ ! -f "${STAGE_DIR}/index.js" ]]; then
		echo "Staged build failed validation: ${APP_DIR}/${STAGE_DIR}/index.js not found." >&2
		exit 1
	fi

	echo "Switching staged build into place..."
	if [[ -d "build" ]]; then
		had_prev_live=1
		if [[ -e "build.prev" ]]; then
			mv "build.prev" "${STALE_PREV}"
			MOVED_OLD_PREV=1
		fi
		mv "build" "build.prev"
		MOVED_LIVE_TO_PREV=1
	fi

	mv "${STAGE_DIR}" "build"
	SWAP_COMPLETE=1
	trap - EXIT

	if [[ "${MOVED_OLD_PREV}" -eq 1 && -e "${STALE_PREV}" ]]; then
		rm -rf "${STALE_PREV}"
	fi

	echo "Restarting service..."
	local deploy_ok=1
	if ! bash -c "${RESTART_CMD}"; then
		echo "Service restart failed." >&2
		deploy_ok=0
	else
		echo "Verifying health at ${HEALTH_URL}..."
		if ! wait_for_health; then
			deploy_ok=0
		fi
	fi

	if [[ "${deploy_ok}" -eq 0 ]]; then
		if [[ "${had_prev_live}" -eq 1 && -d "build.prev" ]]; then
			local failed_dir="build.failed-$(date +%Y%m%d-%H%M%S)"
			echo "Auto-rolling back: moving broken build -> ${failed_dir} and restoring build.prev -> build..." >&2
			mv "build" "${failed_dir}"
			mv "build.prev" "build"
			if bash -c "${RESTART_CMD}"; then
				wait_for_health || echo "Warning: health check failed after auto-rollback." >&2
			else
				echo "Warning: service restart failed during auto-rollback." >&2
			fi
		else
			echo "Deploy failed and no previous build.prev is available for rollback." >&2
		fi
		exit 1
	fi

	if [[ -n "${GRAPHIFY_BIN}" && -x "${GRAPHIFY_BIN}" ]]; then
		echo "Refreshing graphify..."
		"${GRAPHIFY_BIN}" || echo "Warning: ${GRAPHIFY_BIN} failed (non-fatal)." >&2
	fi

	echo "Redeploy complete. Rollback build retained in ${APP_DIR}/build.prev."
}

case "${1:-}" in
	"")
		do_deploy
		;;
	--rollback)
		if [[ $# -gt 1 ]]; then
			usage >&2
			exit 2
		fi
		do_rollback
		;;
	-h|--help)
		usage
		exit 0
		;;
	*)
		echo "Unknown argument: $1" >&2
		usage >&2
		exit 2
		;;
esac
