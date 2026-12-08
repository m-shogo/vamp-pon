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
//
// With --auto (implies --publish) the pass also keeps the image loop moving
// without a person: it squash-merges its own automation PRs once every check
// has passed (only when they change nothing but the work table and one
// original), and when no version is in flight it turns the next Human-written
// entry of docs/agent-work/image-briefs.md into the next approved run (a PR
// that a later pass merges the same way).
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BRIEFS, MASTER_TYPE, SHEET_LABELS, briefConsistencyError, PATCH_TYPES, QUEUE_BRANCH_PREFIX, recordStoredOriginal, REFERENCE_MAX_BYTES, applyBrief, nextBrief, parseBriefs } from './image-brief-queue.mjs';

export const QUEUE = 'docs/agent-work/dot-asset-pilot-jobs.json';
export const BRANCH_PREFIX = 'automation/background-intake/';
// Originals committed here are used before Drive (for when Drive cannot take the upload).
export const ORIGINALS_DIR = 'docs/agent-work/originals';
// The Chrome extension saves each generated original here (Downloads/vamp-pon-originals,
// since 2026-12-07). One found here is added to ORIGINALS_DIR on the record's branch.
export const downloadsDir = env => env.INTAKE_DOWNLOADS_DIR || join(env.HOME ?? '', 'Downloads/vamp-pon-originals');
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const DOWNLOAD_MAX_BYTES = 20 * 1024 * 1024;
export function readDownloadedOriginal(dir, file) {
  const path = join(dir, file);
  if (!existsSync(path)) return null;
  const png = readFileSync(path);
  if (png.length < 64 || png.length > DOWNLOAD_MAX_BYTES || !png.subarray(0, 8).equals(PNG_MAGIC)) return { invalid: true };
  return { png, sha256: createHash('sha256').update(png).digest('hex') };
}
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
    if (row?.type === MASTER_TYPE && run?.count === 1 && /^[a-z0-9-]+$/.test(row.id ?? '') && /^v\d+$/.test(run.version ?? '') &&
        run.driveFileName === `yorunoshirube-${row.id}-${run.version}.png`) {
      const candidate = row.progress[`candidate${run.version.toUpperCase()}`];
      const target = { id: row.id, version: run.version, file: run.driveFileName, recorded: candidate?.processing?.pngSha256 !== undefined, master: true };
      if (candidate?.status === 'no-image') target.noImage = true;
      targets.push(target);
      continue;
    }
    if (!PATCH_TYPES.includes(row?.type) || run?.count !== 1 || !/^[a-z0-9-]+$/.test(row.id ?? '') ||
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

const RETRYABLE = new Set(['waiting-for-download', 'no-image', 'drive-backoff', 'waiting-for-drive-file', 'drive-rate-limited', 'already-recorded', 'recorded', 'pr-open', 'pr-created', 'pr-closed']);

function sh(cmd, args, opts = {}) {
  return execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 16 * 1024 * 1024, ...opts });
}

// Reference copies made smaller than the extension's 1 MB limit, added by the approval PR.
export const DERIVED_REFS_DIR = 'docs/agent-work/refs/derived';
// A character design sheet also gets its labelled presentation board (compose-character-sheet.mjs).
export const SHEETS_DIR = 'docs/agent-work/character-sheets';
export const CHARACTER_SHEET_ID = /^char-[a-z]+-design-sheet-0[1-4]-[a-z-]+$/;
const CHECK_OK = new Set(['SUCCESS', 'SKIPPED', 'NEUTRAL']);
const CHECK_FAILED = new Set(['FAILURE', 'CANCELLED', 'TIMED_OUT', 'ACTION_REQUIRED', 'ERROR', 'STARTUP_FAILURE']);
// One status for an open automation PR from `gh pr view --json files,statusCheckRollup,mergeable`.
export function mergeDecision(headRefName, view) {
  const files = (view.files ?? []).map(file => file.path);
  const allowed = headRefName.startsWith(QUEUE_BRANCH_PREFIX)
    ? files.includes(QUEUE) && files.length <= 2 && files.every(path => path === QUEUE || new RegExp(`^${DERIVED_REFS_DIR}/[a-zA-Z0-9_.-]+\\.png$`).test(path))
    : headRefName.startsWith(BRANCH_PREFIX) && files.includes(QUEUE) && files.length <= 3 &&
      files.filter(path => path.startsWith(`${SHEETS_DIR}/`)).length <= 1 && files.filter(path => path.startsWith(`${ORIGINALS_DIR}/`)).length <= 1 &&
      files.every(path => path === QUEUE || new RegExp(`^${ORIGINALS_DIR}/[a-zA-Z0-9_-]+\\.png$`).test(path) ||
        new RegExp(`^${SHEETS_DIR}/[a-z0-9-]+\\.jpg$`).test(path));
  if (!allowed) return 'not-auto-mergeable';
  const checks = view.statusCheckRollup ?? [];
  const result = check => check.__typename === 'StatusContext' ? check.state : check.status === 'COMPLETED' ? check.conclusion : 'PENDING';
  if (checks.some(check => CHECK_FAILED.has(result(check)))) return 'checks-failed';
  if (!checks.length || !checks.every(check => CHECK_OK.has(result(check)))) return 'waiting-for-checks';
  if (view.mergeable !== 'MERGEABLE') return view.mergeable === 'CONFLICTING' ? 'conflicting' : 'waiting-for-checks';
  return 'mergeable';
}

export async function intake({ worktree, remote, reviewRoot, publish = false, auto = false, env = process.env, now = Date.now }) {
  if (auto) publish = true;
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
    const automationPrs = () => JSON.parse(gh('pr', 'list', '--state', 'open', '--json', 'number,headRefName,url'))
      .filter(pr => pr.headRefName.startsWith(BRANCH_PREFIX) || pr.headRefName.startsWith(QUEUE_BRANCH_PREFIX));
    const merges = [];
    if (auto) {
      for (const pr of automationPrs()) {
        const view = JSON.parse(gh('pr', 'view', String(pr.number), '--json', 'files,statusCheckRollup,mergeable'));
        const entry = { pr: pr.url, branch: pr.headRefName, status: mergeDecision(pr.headRefName, view) };
        if (entry.status === 'mergeable') {
          try {
            gh('pr', 'merge', String(pr.number), '--squash');
            entry.status = 'merged';
            try { git('push', '--quiet', 'origin', '--delete', pr.headRefName); } catch {}
          } catch (error) {
            entry.status = 'merge-failed';
            entry.detail = String(error.stderr ?? error.message).trim().slice(0, 200);
          }
        }
        merges.push(entry);
      }
    }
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
      const downloaded = inGit ? null : readDownloadedOriginal(downloadsDir(env), target.file);
      if (downloaded?.invalid) { item.status = 'download-invalid'; continue; }
      // Masters come only from the extension's download (or Git): never from Drive.
      if (target.master && !inGit && !downloaded) { item.status = 'waiting-for-download'; continue; }
      if (!inGit && !downloaded && state.backoffUntil && now() < state.backoffUntil) { item.status = 'drive-backoff'; item.until = new Date(state.backoffUntil).toISOString(); continue; }
      // A branch already pushed for this version holds the record: never redo it.
      if (git('branch', '-r', '--list', `origin/${branch}`).trim()) {
        const prs = JSON.parse(gh('pr', 'list', '--head', branch, '--state', 'all', '--json', 'number,state,url'));
        const pr = prs.find(p => p.state === 'OPEN') ?? prs[0];
        item.status = pr?.state === 'OPEN' ? 'pr-open' : pr ? 'pr-closed' : 'branch-without-pr';
        if (pr) item.pr = pr.url;
        continue;
      }
      git('checkout', '--quiet', '--detach', main);
      const originalPath = `${ORIGINALS_DIR}/${target.file}`;
      if (downloaded) {
        mkdirSync(join(worktree, ORIGINALS_DIR), { recursive: true });
        writeFileSync(join(worktree, originalPath), downloaded.png);
      }
      const fromRepo = inGit || !!downloaded;
      let run;
      let board = null;
      if (target.master) {
        try {
          const png = readFileSync(join(worktree, originalPath));
          const sha256 = createHash('sha256').update(png).digest('hex');
          if (!png.subarray(0, 8).equals(PNG_MAGIC)) throw new Error('The master original is not a PNG.');
          const table = readFileSync(join(worktree, QUEUE), 'utf8');
          writeFileSync(join(worktree, QUEUE), recordStoredOriginal(table, target.id, target.version,
            { path: originalPath, sha256, sizeBytes: png.length, width: png.readUInt32BE(16), height: png.readUInt32BE(20) }));
          run = { stdout: JSON.stringify({ status: 'review-exported', workTable: 'updated', output: originalPath, reviewSha256: sha256, recipe: { originalSha256: sha256 } }), code: 0 };
          // The labelled board is a convenience: if it cannot be drawn, the original is still stored.
          if (CHARACTER_SHEET_ID.test(target.id) && env.INTAKE_CHARACTER_BOARD !== 'skip') {
            try {
              execFileSync(node, [join(worktree, 'scripts/aseprite/compose-character-sheet.mjs'), target.id, target.version],
                { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env, cwd: worktree, timeout: 3 * 60 * 1000 });
              board = `${SHEETS_DIR}/${target.id}-${target.version}.jpg`;
            } catch (error) {
              item.boardError = String(error.stderr ?? error.message).trim().slice(0, 200);
            }
          }
        } catch (error) {
          run = { stdout: '', stderr: String(error.message), code: 1 };
        }
      } else try {
        run = { stdout: execFileSync(node, [join(worktree, 'scripts/aseprite/prepare-background-review.mjs'),
          target.id, target.version, ...(fromRepo ? ['.', '--git'] : [remote, '--rclone']), reviewRoot, '--record'],
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env, cwd: worktree, timeout: 10 * 60 * 1000 }), code: 0 };
      } catch (error) {
        run = { stdout: String(error.stdout ?? ''), stderr: String(error.stderr ?? error.message), code: error.status ?? 1 };
      }
      const outcome = classify(run);
      item.status = outcome.status;
      if (inGit) item.source = 'git';
      if (downloaded) item.source = 'download';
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
      const expected = [QUEUE, ...(downloaded ? [originalPath] : []), ...(board ? [board] : [])].sort();
      if (changed.length !== expected.length || [...changed].sort().some((path, i) => path !== expected[i])) {
        discard();
        item.status = 'error';
        item.detail = `unexpected changes: ${changed.join(', ')}`;
        continue;
      }
      // The record must be about the very file this pass put in the repository.
      if (downloaded && downloaded.sha256 !== item.review.originalSha256) {
        discard();
        item.status = 'hash-mismatch';
        item.detail = 'the record does not name the downloaded original';
        continue;
      }
      if (!publish) { item.status = 'recorded-local'; break; }
      git('switch', '--quiet', '-C', branch);
      git('add', ...expected);
      const origin = downloaded ? '拡張がダウンロードへ保存した原本' : inGit ? 'Git の原本' : 'Drive 原本';
      git('commit', '--quiet', '-m', target.master
        ? `${target.id} ${target.version} の原本を保存し作業表へ記録する\n\n${origin}（SHA-256 ${item.review.originalSha256}）を加工せずに保存した。`
        : `${target.id} ${target.version} の加工記録を作業表へ追記する\n\n${origin}（SHA-256 ${item.review.originalSha256}）を読み取り、\nAseprite で矩形外 0 画素の比較画像を書き出した。採用判断は含まない。`);
      if (env.INTAKE_REPO_CHECK !== 'skip') sh(env.INTAKE_REPO_CHECK || join(env.HOME ?? '', '.local/bin/repo-check'), [worktree], { env });
      git('push', '--quiet', 'origin', `HEAD:refs/heads/${branch}`);
      const url = gh('pr', 'create', '--base', 'main', '--head', branch,
        '--title', target.master ? `${target.id} ${target.version} の原本を保存する` : `${target.id} ${target.version} の加工記録を作業表へ追記する`,
        '--body', [
          target.master
            ? `承認済み候補 ${target.id} ${target.version} の${origin}を、加工せずに保存した記録です。`
            : `承認済み候補 ${target.id} ${target.version} の${origin}を読み取り、Aseprite で比較画像を書き出した記録です。`,
          '',
          `- 原本 SHA-256: \`${item.review.originalSha256}\``,
          ...(target.master ? [] : [`- 比較画像 SHA-256: \`${item.review.pngSha256}\``, '- 矩形外の変更画素: 0']),
          '',
          downloaded ? `変更は作業表と原本（\`${originalPath}\`）のみ。採用・本番差し替えの判断は含みません。Unity での比較は未実施です。` : '変更は作業表のみ。採用・本番差し替えの判断は含みません。Unity での比較は未実施です。',
        ].join('\n')).trim();
      item.status = 'pr-created';
      item.pr = url;
      git('checkout', '--quiet', '--detach', main);
      break;
    }
    const queue = auto ? advanceQueue() : undefined;
    const failed = items.some(item => !RETRYABLE.has(item.status) && item.status !== 'recorded-local') ||
      merges.some(entry => !['merged', 'waiting-for-checks'].includes(entry.status)) || queue?.status === 'error';
    return { status: failed ? 'attention' : 'ok', main, items, ...(auto && { merges, queue }) };

    // Turn the next Human-written brief into the next approved run, once nothing is in flight.
    function advanceQueue() {
      try {
        if (automationPrs().length) return { status: 'pr-in-flight' };
        git('fetch', '--quiet', '--prune', 'origin', 'main', `+refs/heads/${QUEUE_BRANCH_PREFIX}*:refs/remotes/origin/${QUEUE_BRANCH_PREFIX}*`);
        const head = git('rev-parse', 'origin/main').trim();
        let markdown;
        try { markdown = git('show', `${head}:${BRIEFS}`); } catch { return { status: 'no-briefs' }; }
        const tableText = git('show', `${head}:${QUEUE}`);
        const found = nextBrief(parseBriefs(markdown), JSON.parse(tableText));
        if (!found) return { status: 'empty' };
        const { id, version } = found.brief ?? found.waiting;
        if (found.waiting) return { status: 'waiting-for-current-version', id, version };
        const branch = `${QUEUE_BRANCH_PREFIX}${id}-${version}`;
        // A branch already pushed for this version means it was offered once: never redo it.
        if (git('branch', '-r', '--list', `origin/${branch}`).trim()) return { status: 'branch-exists', id, version, branch };
        let labels = null;
        try { labels = JSON.parse(git('show', `${head}:${SHEET_LABELS}`)); } catch {}
        const inconsistent = briefConsistencyError(found.brief, labels);
        if (inconsistent) return { status: 'error', detail: inconsistent };
        let referenceSha256;
        let derived = null;
        if (found.brief.reference) {
          if (!/^(?!.*\.\.)docs\/agent-work\/(refs|originals)\/[A-Za-z0-9._-]+\.png$/.test(found.brief.reference)) throw new Error(`参照 must be a PNG under docs/agent-work/refs/ or originals/: ${found.brief.reference}`);
          // An earlier sheet used as the reference may not have been generated yet.
          try { git('cat-file', '-e', `${head}:${found.brief.reference}`); } catch { return { status: 'waiting-for-reference', id, version, reference: found.brief.reference }; }
          const png = execFileSync('git', ['-C', worktree, 'show', `${head}:${found.brief.reference}`], { env, maxBuffer: 64 * 1024 * 1024 });
          if (!png.subarray(0, 8).equals(PNG_MAGIC)) throw new Error('参照 must be a PNG.');
          if (png.length > REFERENCE_MAX_BYTES) {
            // Attach a smaller copy: the extension reads at most 1 MB from GitHub.
            const name = found.brief.reference.split('/').pop().replace(/\.png$/, '');
            derived = { path: `${DERIVED_REFS_DIR}/${name}-1024.png`, source: found.brief.reference };
            mkdirSync(join(worktree, DERIVED_REFS_DIR), { recursive: true });
            const scratch = join(reviewRoot, `.reference-${process.pid}.png`);
            writeFileSync(scratch, png);
            for (const edge of [1024, 768, 512]) {
              sh(env.INTAKE_SIPS_BIN || '/usr/bin/sips', ['-Z', String(edge), scratch, '--out', join(worktree, derived.path)], { env });
              if (statSync(join(worktree, derived.path)).size <= REFERENCE_MAX_BYTES) break;
            }
            rmSync(scratch, { force: true });
            const small = readFileSync(join(worktree, derived.path));
            if (small.length > REFERENCE_MAX_BYTES) throw new Error('Could not make the reference smaller than 1 MB.');
            referenceSha256 = createHash('sha256').update(small).digest('hex');
          } else {
            referenceSha256 = createHash('sha256').update(png).digest('hex');
          }
        }
        const date = new Date(now()).toLocaleDateString('sv-SE', { timeZone: 'Asia/Tokyo' });
        const next = applyBrief(tableText, derived ? { ...found.brief, reference: derived.path } : found.brief, found.row, { referenceSha256, date });
        git('checkout', '--quiet', '--detach', head);
        writeFileSync(join(worktree, QUEUE), next);
        git('switch', '--quiet', '-C', branch);
        git('add', QUEUE, ...(derived ? [derived.path] : []));
        git('commit', '--quiet', '-m', `${id} ${version} を ${BRIEFS} の指示から承認する\n\nimage-briefs.md の生成指示を作業表の承認済みの版へ移した。生成は一度だけ。`);
        if (env.INTAKE_REPO_CHECK !== 'skip') sh(env.INTAKE_REPO_CHECK || join(env.HOME ?? '', '.local/bin/repo-check'), [worktree], { env });
        git('push', '--quiet', 'origin', `HEAD:refs/heads/${branch}`);
        const url = gh('pr', 'create', '--base', 'main', '--head', branch,
          '--title', `${id} ${version} を生成指示から承認する`,
          '--body', [
            `\`${BRIEFS}\` の ${id} ${version} の生成指示を、作業表の承認済みの版へ移します。`,
            '',
            '- 変更は作業表のみ（生成指示、queueStatus、approvedRun）',
            `- 参照画像: ${found.brief.reference ? `\`${found.brief.reference}\`（SHA-256 \`${referenceSha256}\`）` : 'なし'}`,
            '',
            'CI が通ると取り込み処理が自動でマージし、Chrome 拡張が一度だけ生成します。採用の判断は含みません。',
          ].join('\n')).trim();
        git('checkout', '--quiet', '--detach', head);
        return { status: 'pr-created', id, version, branch, pr: url };
      } catch (error) {
        try { git('checkout', '--quiet', '--', '.'); git('clean', '--quiet', '-fd', '--', DERIVED_REFS_DIR); git('checkout', '--quiet', '--detach', 'origin/main'); } catch {}
        return { status: 'error', detail: String(error.stderr ?? error.message).trim().slice(0, 300) };
      }
    }
  } finally {
    try { if (!git('status', '--porcelain').trim()) git('checkout', '--quiet', '--detach', 'origin/main'); } catch {}
    rmSync(lock, { recursive: true, force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [remote, reviewRoot, flag, extra] = process.argv.slice(2);
  try {
    if (!remote || !reviewRoot || extra !== undefined || (flag !== undefined && !['--publish', '--auto'].includes(flag))) {
      throw new Error('Usage: node intake-approved-backgrounds.mjs <rclone-remote:> <review-root> [--publish | --auto]');
    }
    const worktree = fileURLToPath(new URL('../../', import.meta.url)).replace(/\/$/, '');
    const result = await intake({ worktree, remote, reviewRoot: resolve(reviewRoot), publish: flag === '--publish', auto: flag === '--auto' });
    const line = JSON.stringify({ at: new Date().toISOString(), ...result });
    writeFileSync(join(resolve(reviewRoot), 'intake-last.json'), line + '\n');
    console.log(line);
    if (!['ok', 'locked'].includes(result.status)) process.exitCode = 1;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
