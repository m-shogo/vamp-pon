// One unattended pass: read the latest work table on origin/main, fetch each
// approved background original from Drive (rclone, read-only) and process it
// with prepare-background-review.mjs. A new processing record is committed on
// its own branch and offered as a pull request; nothing else is changed.
//
// Usage:
//   node scripts/aseprite/intake-approved-backgrounds.mjs <rclone-remote:> <review-root> [--publish]
//
// Runs inside a dedicated, clean worktree of this repository (the worktree is
// moved to a detached origin/main; it never touches another branch's files).
// Without --publish a new record stays as an uncommitted change in that
// worktree and the pass reports it.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const QUEUE = 'docs/agent-work/dot-asset-pilot-jobs.json';
export const BRANCH_PREFIX = 'automation/background-intake/';
// Originals committed here are used before Drive (for when Drive cannot take the upload).
export const ORIGINALS_DIR = 'docs/agent-work/originals';
const PROCESSING_FIELDS = ['status', 'patchPx', 'featherPx', 'outsideChangedPixels', 'insideChangedPixels', 'pngSha256', 'patchSha256'];
const LOCK_STALE_MS = 2 * 60 * 60 * 1000;
// Drive's shared OAuth client hits its quota now and then (observed 2026-12-04).
// After a rate limit, Drive is left alone for a while, doubling up to 4 hours.
export const BACKOFF_MIN_MS = 15 * 60 * 1000;
export const BACKOFF_MAX_MS = 4 * 60 * 60 * 1000;
export const nextBackoff = previous => Math.min(BACKOFF_MAX_MS, Math.max(BACKOFF_MIN_MS, (previous ?? 0) * 2));

// Approved single-candidate backgrounds from a parsed work table. A row whose
// candidate already holds every processing field, or is recorded as no-image,
// needs no Drive call.
export function selectTargets(queue) {
  const targets = [];
  for (const row of queue?.assets ?? []) {
    const run = row?.progress?.approvedRun;
    const patch = run?.patch;
    if (row?.type !== 'background' || run?.count !== 1 || !/^[a-z0-9-]+$/.test(row.id ?? '') ||
        !/^v\d+$/.test(run.version ?? '') || !/^[a-zA-Z0-9_-]+\.png$/.test(run.driveFileName ?? '') ||
        ![patch?.x, patch?.y, patch?.width, patch?.height].every(Number.isSafeInteger)) continue;
    const candidate = row.progress[`candidate${run.version.toUpperCase()}`];
    const recorded = PROCESSING_FIELDS.every(name => candidate?.processing?.[name] !== undefined);
    const target = { id: row.id, version: run.version, file: run.driveFileName, recorded };
    // A version recorded as producing no image will never reach Drive: do not ask Drive for it.
    if (candidate?.status === 'no-image') target.noImage = true;
    targets.push(target);
  }
  return targets;
}

// Map the processing script's result or error text to one pass status.
export function classify({ stdout = '', stderr = '', code = 0 }) {
  if (code === 0) {
    let result;
    try { result = JSON.parse(stdout.trim().split('\n').pop()); } catch { return { status: 'error', detail: 'unreadable result' }; }
    if (result.status === 'waiting-for-drive-file' || result.status === 'drive-rate-limited') return { status: result.status };
    if (result.status !== 'review-exported') return { status: 'error', detail: String(result.status) };
    if (result.workTable === 'updated') return { status: 'recorded', result };
    if (result.workTable === 'already-recorded') return { status: 'already-recorded', result };
    return { status: 'error', detail: `workTable=${result.workTable}` };
  }
  const text = String(stderr);
  if (/unique original/.test(text)) return { status: 'duplicate-original', detail: text.trim().slice(0, 200) };
  if (/SHA-256|does not match|differs/.test(text)) return { status: 'hash-mismatch', detail: text.trim().slice(0, 200) };
  if (/rateLimitExceeded|RATE_LIMIT_EXCEEDED|Quota exceeded|userRateLimitExceeded|HTTP 403/i.test(text)) return { status: 'drive-rate-limited' };
  return { status: 'error', detail: text.trim().slice(0, 200) };
}

const RETRYABLE = new Set(['no-image', 'drive-backoff', 'waiting-for-drive-file', 'drive-rate-limited', 'already-recorded', 'recorded', 'pr-open', 'pr-created', 'pr-closed']);

function sh(cmd, args, opts = {}) {
  return execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 16 * 1024 * 1024, ...opts });
}

export async function intake({ worktree, remote, reviewRoot, publish = false, env = process.env, now = Date.now }) {
  const git = (...args) => sh('git', ['-C', worktree, ...args], { env });
  const gh = (...args) => sh(env.INTAKE_GH_BIN || 'gh', args, { cwd: worktree, env });
  const node = env.INTAKE_NODE_BIN || process.execPath;
  if (!/^[a-zA-Z0-9_-]+:$/.test(remote ?? '')) throw new Error('Expected an rclone remote name followed by a colon.');
  mkdirSync(reviewRoot, { recursive: true });
  const lock = join(reviewRoot, '.intake.lock');
  try {
    mkdirSync(lock);
  } catch {
    if (Date.now() - statSync(lock).mtimeMs < LOCK_STALE_MS) return { status: 'locked', items: [] };
    rmSync(lock, { recursive: true, force: true });
    mkdirSync(lock);
  }
  const items = [];
  const statePath = join(reviewRoot, 'intake-state.json');
  let state = {};
  try { state = JSON.parse(readFileSync(statePath, 'utf8')); } catch {}
  const saveState = next => { state = next; writeFileSync(statePath, JSON.stringify(state) + '\n'); };
  // Only this pass writes in the dedicated worktree; ignored files are kept.
  const discard = () => { git('checkout', '--quiet', '--', '.'); git('clean', '--quiet', '-fd'); };
  try {
    if (git('status', '--porcelain').trim()) return { status: 'worktree-dirty', items };
    git('fetch', '--quiet', '--prune', 'origin', 'main', `+refs/heads/${BRANCH_PREFIX}*:refs/remotes/origin/${BRANCH_PREFIX}*`);
    const main = git('rev-parse', 'origin/main').trim();
    const targets = selectTargets(JSON.parse(git('show', `${main}:${QUEUE}`)));
    for (const target of targets) {
      const branch = `${BRANCH_PREFIX}${target.id}-${target.version}`;
      const item = { id: target.id, version: target.version, branch };
      items.push(item);
      if (target.recorded) { item.status = 'already-recorded'; continue; }
      if (target.noImage) { item.status = 'no-image'; continue; }
      let inGit = true;
      try { git('cat-file', '-e', `${main}:${ORIGINALS_DIR}/${target.file}`); } catch { inGit = false; }
      if (!inGit && state.backoffUntil && now() < state.backoffUntil) { item.status = 'drive-backoff'; item.until = new Date(state.backoffUntil).toISOString(); continue; }
      // A branch already pushed for this version holds the record: never redo it.
      if (git('branch', '-r', '--list', `origin/${branch}`).trim()) {
        const prs = JSON.parse(gh('pr', 'list', '--head', branch, '--state', 'all', '--json', 'number,state,url'));
        const pr = prs.find(p => p.state === 'OPEN') ?? prs[0];
        item.status = pr?.state === 'OPEN' ? 'pr-open' : pr ? 'pr-closed' : 'branch-without-pr';
        if (pr) item.pr = pr.url;
        continue;
      }
      git('checkout', '--quiet', '--detach', main);
      let run;
      try {
        run = { stdout: execFileSync(node, [join(worktree, 'scripts/aseprite/prepare-background-review.mjs'),
          target.id, target.version, ...(inGit ? ['.', '--git'] : [remote, '--rclone']), reviewRoot, '--record'],
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env, cwd: worktree, timeout: 10 * 60 * 1000 }), code: 0 };
      } catch (error) {
        run = { stdout: String(error.stdout ?? ''), stderr: String(error.stderr ?? error.message), code: error.status ?? 1 };
      }
      const outcome = classify(run);
      item.status = outcome.status;
      if (inGit) item.source = 'git';
      if (outcome.status === 'drive-rate-limited') {
        const backoffMs = nextBackoff(state.backoffMs);
        saveState({ backoffMs, backoffUntil: now() + backoffMs, rateLimitedAt: now() });
        item.until = new Date(state.backoffUntil).toISOString();
      } else if (['waiting-for-drive-file', 'recorded', 'already-recorded'].includes(outcome.status) && state.backoffMs) {
        saveState({});
      }
      if (outcome.detail) item.detail = outcome.detail;
      if (outcome.result) item.review = { output: outcome.result.output, pngSha256: outcome.result.reviewSha256, originalSha256: outcome.result.recipe?.originalSha256 };
      const changed = git('status', '--porcelain', '--untracked-files=all').split('\n').filter(Boolean).map(line => line.slice(3));
      if (outcome.status !== 'recorded') {
        if (changed.length) { discard(); item.detail = `${item.detail ?? ''} (unexpected changes discarded)`.trim(); item.status = 'error'; }
        continue;
      }
      if (changed.length !== 1 || changed[0] !== QUEUE) {
        discard();
        item.status = 'error';
        item.detail = `unexpected changes: ${changed.join(', ')}`;
        continue;
      }
      if (!publish) { item.status = 'recorded-local'; break; }
      git('switch', '--quiet', '-C', branch);
      git('add', QUEUE);
      git('commit', '--quiet', '-m', `${target.id} ${target.version} の加工記録を作業表へ追記する\n\nDrive 原本（SHA-256 ${item.review.originalSha256}）を読み取り専用で取得し、\nAseprite で矩形外 0 画素の比較画像を書き出した。採用判断は含まない。`);
      if (env.INTAKE_REPO_CHECK !== 'skip') sh(env.INTAKE_REPO_CHECK || join(env.HOME ?? '', '.local/bin/repo-check'), [worktree], { env });
      git('push', '--quiet', 'origin', `HEAD:refs/heads/${branch}`);
      const url = gh('pr', 'create', '--base', 'main', '--head', branch,
        '--title', `${target.id} ${target.version} の加工記録を作業表へ追記する`,
        '--body', [
          `承認済み候補 ${target.id} ${target.version} の Drive 原本を取得し、Aseprite で比較画像を書き出した記録です。`,
          '',
          `- 原本 SHA-256: \`${item.review.originalSha256}\``,
          `- 比較画像 SHA-256: \`${item.review.pngSha256}\``,
          '- 矩形外の変更画素: 0',
          '',
          '変更は作業表のみ。採用・本番差し替えの判断は含みません。Unity での比較は未実施です。',
        ].join('\n')).trim();
      item.status = 'pr-created';
      item.pr = url;
      git('checkout', '--quiet', '--detach', main);
      break;
    }
    const failed = items.some(item => !RETRYABLE.has(item.status) && item.status !== 'recorded-local');
    return { status: failed ? 'attention' : 'ok', main, items };
  } finally {
    try { if (!git('status', '--porcelain').trim()) git('checkout', '--quiet', '--detach', 'origin/main'); } catch {}
    rmSync(lock, { recursive: true, force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [remote, reviewRoot, flag, extra] = process.argv.slice(2);
  try {
    if (!remote || !reviewRoot || extra !== undefined || (flag !== undefined && flag !== '--publish')) {
      throw new Error('Usage: node intake-approved-backgrounds.mjs <rclone-remote:> <review-root> [--publish]');
    }
    const worktree = fileURLToPath(new URL('../../', import.meta.url)).replace(/\/$/, '');
    const result = await intake({ worktree, remote, reviewRoot: resolve(reviewRoot), publish: flag === '--publish' });
    const line = JSON.stringify({ at: new Date().toISOString(), ...result });
    writeFileSync(join(resolve(reviewRoot), 'intake-last.json'), line + '\n');
    console.log(line);
    if (!['ok', 'locked'].includes(result.status)) process.exitCode = 1;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
