#!/bin/sh
# One intake pass from the dedicated worktree (used by launchd; not enabled by
# default). Settings come from the environment; nothing secret is stored here.
set -eu
: "${INTAKE_WORKTREE:?set INTAKE_WORKTREE to the dedicated vamp-pon worktree}"
: "${INTAKE_REVIEW_ROOT:?set INTAKE_REVIEW_ROOT to the review output folder}"
REMOTE="${INTAKE_DRIVE_REMOTE:-vamp-pon-drive:}"
PATH="/opt/homebrew/bin:/usr/bin:/bin:$HOME/.local/share/mise/shims"
export PATH
BACKGROUND_RCLONE_BIN="${BACKGROUND_RCLONE_BIN:-/opt/homebrew/bin/rclone}"
export BACKGROUND_RCLONE_BIN
NODE="${INTAKE_NODE:-$HOME/.local/share/mise/shims/node}"
cd "$INTAKE_WORKTREE"
exec "$NODE" scripts/aseprite/intake-approved-backgrounds.mjs "$REMOTE" "$INTAKE_REVIEW_ROOT" --publish
