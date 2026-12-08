#!/bin/sh
# One intake pass from the dedicated worktree (run by launchd every 10 minutes).
# Settings come from the environment; nothing secret is stored here.
# A macOS notification is shown when a pass opens a PR, and when the overall
# status turns into something other than ok/locked (once, not every pass).
set -eu
# The pass moves this worktree to the latest main, which may replace this file
# while it runs; sh reads scripts as it goes, so everything sits in one function
# that is parsed in full before anything runs.
main() {
  : "${INTAKE_WORKTREE:?set INTAKE_WORKTREE to the dedicated vamp-pon worktree}"
  : "${INTAKE_REVIEW_ROOT:?set INTAKE_REVIEW_ROOT to the review output folder}"
  REMOTE="${INTAKE_DRIVE_REMOTE:-vamp-pon-drive:}"
  PATH="/opt/homebrew/bin:/usr/bin:/bin:$HOME/.local/share/mise/shims"
  export PATH
  BACKGROUND_RCLONE_BIN="${BACKGROUND_RCLONE_BIN:-/opt/homebrew/bin/rclone}"
  export BACKGROUND_RCLONE_BIN
  NODE="${INTAKE_NODE:-$HOME/.local/share/mise/shims/node}"
  LAST="$INTAKE_REVIEW_ROOT/intake-last.json"

  # The overall status is the first "status" field of the one-line result.
  status_of() { sed -n 's/^{"at":"[^"]*","status":"\([a-z-]*\)".*/\1/p' "$1" 2>/dev/null | head -n 1; }
  notify() {
    [ "${INTAKE_NOTIFY:-1}" = 0 ] && return 0
    /usr/bin/osascript -e "display notification \"$1\" with title \"vamp-pon 背景取り込み\"" >/dev/null 2>&1 || true
  }

  # Last status seen by this script, so a lasting failure is announced only once.
  SEEN="$INTAKE_REVIEW_ROOT/intake-seen-status"
  PREV="$(cat "$SEEN" 2>/dev/null || true)"
  mkdir -p "$INTAKE_REVIEW_ROOT"
  # Keep the previous result aside so a fresh intake-last.json proves this pass finished.
  if [ -f "$LAST" ]; then mv "$LAST" "$LAST.prev"; fi
  cd "$INTAKE_WORKTREE"
  CODE=0
  # --auto also merges its own PRs once CI passes and approves the next brief of
  # docs/agent-work/image-briefs.md; INTAKE_AUTO=0 keeps the older publish-only pass.
  MODE=--auto
  [ "${INTAKE_AUTO:-1}" = 0 ] && MODE=--publish
  "$NODE" scripts/aseprite/intake-approved-backgrounds.mjs "$REMOTE" "$INTAKE_REVIEW_ROOT" "$MODE" || CODE=$?
  # The CLI writes intake-last.json unless it failed before finishing a pass.
  if [ -f "$LAST" ]; then NOW="$(status_of "$LAST")"; else NOW=failed; fi
  printf '%s\n' "$NOW" > "$SEEN"
  if [ -f "$LAST" ] && grep -q '"status":"pr-created"' "$LAST"; then
    notify "加工記録の PR を作成しました。CI が通れば次の回で自動マージします。"
  fi
  # Announce once when the brief queue runs out.
  QSEEN="$INTAKE_REVIEW_ROOT/intake-seen-queue"
  QNOW="$(sed -n 's/.*"queue":{"status":"\([a-z-]*\)".*/\1/p' "$LAST" 2>/dev/null | head -n 1)"
  if [ "$QNOW" = empty ] && [ "$(cat "$QSEEN" 2>/dev/null || true)" != empty ]; then
    notify "image-briefs.md の生成指示をすべて実行しました。"
  fi
  printf '%s\n' "$QNOW" > "$QSEEN"
  case "$NOW" in
    ok|locked|'') ;;
    *) [ "$NOW" != "$PREV" ] && notify "取り込みが止まっています（$NOW）。intake.log を確認してください。" ;;
  esac
  return "$CODE"
}
main "$@"
exit
