import { execFileSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { BACKOFF_MAX_MS, BACKOFF_MIN_MS, BRANCH_PREFIX, ORIGINALS_DIR, QUEUE, SHEETS_DIR, classify, intake, mergeDecision, nextBackoff, selectTargets } from './intake-approved-backgrounds.mjs';
import { BRIEFS, QUEUE_BRANCH_PREFIX, SHEET_LABELS, applyBrief, briefConsistencyError, nextBrief, parseBriefs, recordStoredOriginal } from './image-brief-queue.mjs';

const row = (version, processing) => ({
  id: 'stage1-background', type: 'background',
  progress: {
    ...(processing && { [`candidate${version.toUpperCase()}`]: { version, processing } }),
    approvedRun: { version, count: 1, driveFileName: `yorunoshirube-stage1-background-${version}.png`, patch: { x: 240, y: 90, width: 80, height: 100 } },
  },
});
const full = { status: 'review-exported', patchPx: [80, 100], featherPx: 8, outsideChangedPixels: 0, insideChangedPixels: 1, pngSha256: 'a', patchSha256: 'b' };

describe('intake target selection', () => {
  it('takes approved single-candidate backgrounds and marks complete records', () => {
    const targets = selectTargets({ assets: [
      row('v06', full), row('v07', { status: 'review-exported' }),
      { id: 'enemy-onbu', type: 'enemy', progress: { approvedRun: { version: 'v01', count: 1 } } },
      { id: 'pickup-exp', type: 'item', progress: null },
      { ...row('v08'), progress: { approvedRun: { ...row('v08').progress.approvedRun, count: 2 } } },
    ] });
    expect(targets).toEqual([
      { id: 'stage1-background', version: 'v06', file: 'yorunoshirube-stage1-background-v06.png', recorded: true },
      { id: 'stage1-background', version: 'v07', file: 'yorunoshirube-stage1-background-v07.png', recorded: false },
    ]);
  });

  it('skips a version recorded as producing no image', () => {
    const noImage = row('v07');
    noImage.progress.candidateV07 = { version: 'v07', status: 'no-image' };
    expect(selectTargets({ assets: [noImage] })).toEqual([
      { id: 'stage1-background', version: 'v07', file: 'yorunoshirube-stage1-background-v07.png', recorded: false, noImage: true },
    ]);
  });

  it('separates retryable Drive states from failures', () => {
    expect(classify({ stdout: '{"status":"waiting-for-drive-file"}' }).status).toBe('waiting-for-drive-file');
    expect(classify({ stdout: '{"status":"drive-rate-limited"}' }).status).toBe('drive-rate-limited');
    expect(classify({ stdout: '{"status":"review-exported","workTable":"updated"}' }).status).toBe('recorded');
    expect(classify({ stdout: '{"status":"review-exported","workTable":"already-recorded"}' }).status).toBe('already-recorded');
    expect(classify({ code: 1, stderr: 'Drive search did not establish a unique original.' }).status).toBe('duplicate-original');
    expect(classify({ code: 1, stderr: 'Drive SHA-256 differs from the recorded original.' }).status).toBe('hash-mismatch');
    expect(classify({ code: 1, stderr: 'Aseprite CLI is unavailable.' }).status).toBe('error');
  });
});

// Each test runs real git and node processes; CI runners can take longer than vitest's 5 s default.
describe('intake pass against an isolated origin', { timeout: 60_000 }, () => {
  const dirs = [];
  afterEach(() => { for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true }); });

  const setup = (assets, mode, opts = {}) => {
    const root = mkdtempSync(join(tmpdir(), 'intake-'));
    dirs.push(root);
    const git = (cwd, ...args) => execFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    const origin = join(root, 'origin.git');
    const seed = join(root, 'seed');
    const work = join(root, 'work');
    execFileSync('git', ['init', '--quiet', '--bare', '-b', 'main', origin]);
    execFileSync('git', ['init', '--quiet', '-b', 'main', seed]);
    git(seed, 'config', 'user.email', 'test@example.invalid');
    git(seed, 'config', 'user.name', 'test');
    mkdirSync(join(seed, 'docs/agent-work'), { recursive: true });
    mkdirSync(join(seed, 'scripts/aseprite'), { recursive: true });
    writeFileSync(join(seed, QUEUE), JSON.stringify({ assets }, null, 2) + '\n');
    // Stand-in for prepare-background-review.mjs: behaves as FAKE_MODE says.
    writeFileSync(join(seed, 'scripts/aseprite/prepare-background-review.mjs'), `
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
appendFileSync(process.env.FAKE_LOG, 'prepare ' + process.argv.slice(2, 6).join(' ') + '\\n');
const mode = process.env.FAKE_MODE_FILE ? readFileSync(process.env.FAKE_MODE_FILE, 'utf8').trim() : process.env.FAKE_MODE;
if (mode === 'missing') console.log(JSON.stringify({ status: 'waiting-for-drive-file' }));
else if (mode === 'limited') console.log(JSON.stringify({ status: 'drive-rate-limited' }));
else if (mode === 'duplicate') { console.error('Drive search did not establish a unique original.'); process.exit(1); }
else {
  const path = 'docs/agent-work/dot-asset-pilot-jobs.json';
  const table = JSON.parse(readFileSync(path, 'utf8'));
  table.assets[0].progress.candidateV07 = { version: 'v07', processing: { status: 'review-exported' } };
  writeFileSync(path, JSON.stringify(table, null, 2) + '\\n');
  if (mode === 'stray') writeFileSync('stray.txt', 'x');
  const original = 'docs/agent-work/originals/yorunoshirube-stage1-background-v07.png';
  const originalSha256 = mode === 'other-hash' ? 'x' : existsSync(original) ? createHash('sha256').update(readFileSync(original)).digest('hex') : 'o';
  console.log(JSON.stringify({ status: 'review-exported', workTable: 'updated', output: '/tmp/out', reviewSha256: 'r', recipe: { originalSha256 } }));
}
`);
    if (opts.briefs !== undefined) writeFileSync(join(seed, BRIEFS), opts.briefs);
    if (opts.reference) {
      mkdirSync(join(seed, 'docs/agent-work/refs'), { recursive: true });
      writeFileSync(join(seed, 'docs/agent-work/refs/ref.png'), opts.reference);
    }
    if (opts.gitOriginal) {
      mkdirSync(join(seed, ORIGINALS_DIR), { recursive: true });
      writeFileSync(join(seed, ORIGINALS_DIR, 'yorunoshirube-stage1-background-v07.png'), 'png');
    }
    git(seed, 'add', '.');
    git(seed, 'commit', '--quiet', '-m', 'seed');
    git(seed, 'push', '--quiet', origin, 'main');
    execFileSync('git', ['clone', '--quiet', origin, work]);
    git(work, 'config', 'user.email', 'test@example.invalid');
    git(work, 'config', 'user.name', 'test');
    const log = join(root, 'log.txt');
    writeFileSync(log, '');
    const ghBin = join(root, 'gh');
    writeFileSync(ghBin, `#!/bin/sh\necho "gh $*" >> "${log}"\ncase "$2" in list) cat "${join(root, 'prs.json')}" ;; view) cat "${join(root, 'view.json')}" ;; create) echo https://example.invalid/pull/1 ;; esac\n`);
    chmodSync(ghBin, 0o755);
    writeFileSync(join(root, 'prs.json'), '[]');
    const downloads = join(root, 'downloads');
    mkdirSync(downloads);
    const env = { ...process.env, FAKE_MODE: mode, FAKE_LOG: log, INTAKE_GH_BIN: ghBin, INTAKE_REPO_CHECK: 'skip', INTAKE_DOWNLOADS_DIR: downloads };
    const run = (publish = true, now = Date.now, auto = false) => intake({ worktree: work, remote: 'drive:', reviewRoot: join(root, 'review'), publish, auto, env, now });
    return { root, work, origin, log, env, run, git, downloads, prs: list => writeFileSync(join(root, 'prs.json'), JSON.stringify(list)),
      view: value => writeFileSync(join(root, 'view.json'), JSON.stringify(value)) };
  };

  it('does not call Drive for a recorded version and creates no branch', async () => {
    const t = setup([row('v06', full)], 'record');
    const result = await t.run();
    expect(result.status).toBe('ok');
    expect(result.items.map(item => item.status)).toEqual(['already-recorded']);
    expect(readFileSync(t.log, 'utf8')).toBe('');
    expect(t.git(t.origin, 'branch', '--list').trim()).toBe('* main');
  });

  it('does not call Drive for a version recorded as no-image', async () => {
    const noImage = row('v07');
    noImage.progress.candidateV07 = { version: 'v07', status: 'no-image' };
    const t = setup([noImage], 'record');
    const result = await t.run();
    expect(result.status).toBe('ok');
    expect(result.items.map(item => item.status)).toEqual(['no-image']);
    expect(readFileSync(t.log, 'utf8')).toBe('');
  });

  it('uses an original committed to the repository before Drive, even during a backoff', async () => {
    const t = setup([row('v07')], 'record', { gitOriginal: true });
    mkdirSync(join(t.root, 'review'), { recursive: true });
    writeFileSync(join(t.root, 'review/intake-state.json'), JSON.stringify({ backoffMs: BACKOFF_MIN_MS, backoffUntil: Date.now() + BACKOFF_MIN_MS }));
    const result = await t.run();
    expect(result.items[0]).toMatchObject({ status: 'pr-created', source: 'git' });
    expect(readFileSync(t.log, 'utf8')).toMatch(/^prepare stage1-background v07 \. --git$/m);
  });

  it('adds an original the extension saved to Downloads to the record branch, before Drive and during a backoff', async () => {
    const t = setup([row('v07')], 'record');
    const png = Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), Buffer.alloc(100, 3)]);
    writeFileSync(join(t.downloads, 'yorunoshirube-stage1-background-v07.png'), png);
    mkdirSync(join(t.root, 'review'), { recursive: true });
    writeFileSync(join(t.root, 'review/intake-state.json'), JSON.stringify({ backoffMs: BACKOFF_MIN_MS, backoffUntil: Date.now() + BACKOFF_MIN_MS }));
    const result = await t.run();
    expect(result.status).toBe('ok');
    expect(result.items[0]).toMatchObject({ status: 'pr-created', source: 'download' });
    expect(readFileSync(t.log, 'utf8')).toMatch(/^prepare stage1-background v07 \. --git$/m);
    const branch = `${BRANCH_PREFIX}stage1-background-v07`;
    const original = `${ORIGINALS_DIR}/yorunoshirube-stage1-background-v07.png`;
    expect(t.git(t.origin, 'diff', '--name-only', 'main', branch).trim().split('\n').sort()).toEqual([original, QUEUE].sort());
    expect(execFileSync('git', ['-C', t.origin, 'show', `${branch}:${original}`]).equals(png)).toBe(true);
    expect(t.git(t.work, 'status', '--porcelain')).toBe('');
  });

  it('refuses a downloaded file that is not a PNG, and a record that names another original', async () => {
    const bad = setup([row('v07')], 'record');
    writeFileSync(join(bad.downloads, 'yorunoshirube-stage1-background-v07.png'), 'not a png'.repeat(20));
    const refused = await bad.run();
    expect(refused.status).toBe('attention');
    expect(refused.items[0].status).toBe('download-invalid');
    expect(readFileSync(bad.log, 'utf8')).toBe('');
    const other = setup([row('v07')], 'other-hash');
    writeFileSync(join(other.downloads, 'yorunoshirube-stage1-background-v07.png'), Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), Buffer.alloc(100, 3)]));
    const mismatch = await other.run();
    expect(mismatch.items[0].status).toBe('hash-mismatch');
    expect(other.git(other.work, 'status', '--porcelain')).toBe('');
    expect(other.git(other.origin, 'branch', '--list').trim()).toBe('* main');
  });

  it('waits without changes while the original is not in Drive', async () => {
    const t = setup([row('v07')], 'missing');
    const result = await t.run();
    expect(result.items[0].status).toBe('waiting-for-drive-file');
    expect(t.git(t.work, 'status', '--porcelain')).toBe('');
    expect(t.git(t.origin, 'branch', '--list').trim()).toBe('* main');
  });

  it('opens one PR for a new record and never repeats it', async () => {
    const t = setup([row('v07')], 'record');
    const first = await t.run();
    expect(first.items[0]).toMatchObject({ status: 'pr-created', pr: 'https://example.invalid/pull/1' });
    const branch = `${BRANCH_PREFIX}stage1-background-v07`;
    expect(t.git(t.origin, 'diff', '--name-only', 'main', branch).trim()).toBe(QUEUE);
    expect(JSON.parse(t.git(t.origin, 'show', `${branch}:${QUEUE}`)).assets[0].progress.candidateV07).toBeTruthy();
    expect(t.git(t.work, 'status', '--porcelain')).toBe('');
    t.prs([{ number: 1, state: 'OPEN', url: 'https://example.invalid/pull/1' }]);
    const second = await t.run();
    expect(second.items[0]).toMatchObject({ status: 'pr-open', pr: 'https://example.invalid/pull/1' });
    const log = readFileSync(t.log, 'utf8');
    expect(log.match(/^prepare /gm)).toHaveLength(1);
    expect(log.match(/pr create/g)).toHaveLength(1);
  });

  it('stops on a duplicate original and on changes outside the work table', async () => {
    const dup = setup([row('v07')], 'duplicate');
    expect((await dup.run()).status).toBe('attention');
    const stray = setup([row('v07')], 'stray');
    const result = await stray.run();
    expect(result.items[0].status).toBe('error');
    expect(stray.git(stray.origin, 'branch', '--list').trim()).toBe('* main');
  });

  it('keeps an unpublished record in the worktree and refuses the next pass', async () => {
    const t = setup([row('v07')], 'record');
    expect((await t.run(false)).items[0].status).toBe('recorded-local');
    expect(t.git(t.work, 'status', '--porcelain').trim()).toBe(`M ${QUEUE}`);
    expect((await t.run(false)).status).toBe('worktree-dirty');
  });

  it('leaves Drive alone after a rate limit, doubling the wait, and resets once Drive answers', async () => {
    const t = setup([row('v07')], 'limited');
    const modeFile = join(t.root, 'mode');
    writeFileSync(modeFile, 'limited');
    t.env.FAKE_MODE_FILE = modeFile;
    let clock = Date.parse('2026-12-05T00:00:00Z');
    const now = () => clock;
    const prepares = () => (readFileSync(t.log, 'utf8').match(/^prepare /gm) ?? []).length;
    expect((await t.run(true, now)).items[0].status).toBe('drive-rate-limited');
    clock += BACKOFF_MIN_MS - 1000;
    const held = await t.run(true, now);
    expect(held.status).toBe('ok');
    expect(held.items[0].status).toBe('drive-backoff');
    expect(prepares()).toBe(1);
    clock += 2000;
    expect((await t.run(true, now)).items[0].status).toBe('drive-rate-limited');
    expect(JSON.parse(readFileSync(join(t.root, 'review/intake-state.json'), 'utf8')).backoffMs).toBe(2 * BACKOFF_MIN_MS);
    clock += 2 * BACKOFF_MIN_MS;
    writeFileSync(modeFile, 'missing');
    expect((await t.run(true, now)).items[0].status).toBe('waiting-for-drive-file');
    expect(JSON.parse(readFileSync(join(t.root, 'review/intake-state.json'), 'utf8'))).toEqual({});
    expect(nextBackoff(BACKOFF_MAX_MS)).toBe(BACKOFF_MAX_MS);
  });

  const fullRow = version => ({
    id: 'stage1-background', type: 'background',
    deliverables: [{ name: 'ground-candidate', sizePx: [390, 844], count: 1 }],
    generate: '前の指示',
    queueStatus: 'external-qa',
    checks: ['x'],
    progress: {
      state: 'external-qa',
      [`candidate${version.toUpperCase()}`]: { version, processing: full },
      approvedRun: { ...row(version).progress.approvedRun, scope: 'old' },
      baselineReview: { keep: true },
    },
  });
  const briefs = '## stage1-background v08\n- 参照: docs/agent-work/refs/ref.png\n- 範囲: 全体\n地面全体を\n暗くする。\n';
  const pngRef = Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), Buffer.alloc(50, 1)]);
  const passing = { files: [{ path: QUEUE }], mergeable: 'MERGEABLE', statusCheckRollup: [{ __typename: 'CheckRun', status: 'COMPLETED', conclusion: 'SUCCESS' }] };

  it('auto: merges a passing automation PR that changes only the work table', async () => {
    const t = setup([fullRow('v07')], 'record', { briefs: '' });
    t.prs([{ number: 5, headRefName: `${QUEUE_BRANCH_PREFIX}stage1-background-v08`, url: 'https://example.invalid/pull/5' }]);
    t.view(passing);
    const result = await t.run(true, Date.now, true);
    expect(result.merges).toEqual([{ pr: 'https://example.invalid/pull/5', branch: `${QUEUE_BRANCH_PREFIX}stage1-background-v08`, status: 'merged' }]);
    expect(readFileSync(t.log, 'utf8')).toMatch(/^gh pr merge 5 --squash$/m);
    expect(result.queue).toEqual({ status: 'pr-in-flight' });
  });

  it('auto: does not merge a PR with other files or failed checks', async () => {
    const t = setup([fullRow('v07')], 'record', { briefs: '' });
    t.prs([{ number: 6, headRefName: `${BRANCH_PREFIX}stage1-background-v07`, url: 'u' }]);
    t.view({ ...passing, files: [{ path: QUEUE }, { path: 'scripts/x.mjs' }] });
    const result = await t.run(true, Date.now, true);
    expect(result.merges[0].status).toBe('not-auto-mergeable');
    expect(result.status).toBe('attention');
    expect(readFileSync(t.log, 'utf8')).not.toMatch(/pr merge/);
  });

  it('auto: turns the next brief into one approval PR and never repeats it', async () => {
    const t = setup([fullRow('v07')], 'record', { briefs, reference: pngRef });
    const result = await t.run(true, () => Date.parse('2026-12-08T01:00:00Z'), true);
    expect(result.queue).toMatchObject({ status: 'pr-created', id: 'stage1-background', version: 'v08' });
    const branch = `${QUEUE_BRANCH_PREFIX}stage1-background-v08`;
    expect(t.git(t.origin, 'diff', '--name-only', 'main', branch).trim()).toBe(QUEUE);
    const written = JSON.parse(t.git(t.origin, 'show', `${branch}:${QUEUE}`)).assets[0];
    expect(written.generate).toBe('地面全体を暗くする。');
    expect(written.queueStatus).toBe('revise');
    expect(written.progress.state).toBe('revise');
    expect(written.progress.baselineReview).toEqual({ keep: true });
    expect(written.progress.approvedRun).toMatchObject({ version: 'v08', count: 1, driveFileName: 'yorunoshirube-stage1-background-v08.png',
      referenceImage: { path: 'docs/agent-work/refs/ref.png' }, patch: { x: 0, y: 0, width: 390, height: 844, featherPx: 0, cropToAspect: true } });
    expect(written.progress.approvedRun.scope).toMatch(/^2026-12-08 /);
    expect(t.git(t.work, 'status', '--porcelain')).toBe('');
    const again = await t.run(true, Date.now, true);
    expect(again.queue).toMatchObject({ status: 'branch-exists', version: 'v08' });
    expect(readFileSync(t.log, 'utf8').match(/pr create/g)).toHaveLength(1);
  });

  it('stores a downloaded master original unchanged and records it without calling the processor', async () => {
    const master = { id: 'char-asa-sheet-01', type: 'master', generate: 'g', queueStatus: 'revise', activation: 'human-approved-single-candidate',
      progress: { state: 'revise', approvedRun: { version: 'v01', count: 1, driveFileName: 'yorunoshirube-char-asa-sheet-01-v01.png' } } };
    const t = setup([master], 'record');
    expect((await t.run()).items[0].status).toBe('waiting-for-download');
    const png = Buffer.concat([Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex'), Buffer.from([0, 0, 6, 0, 0, 0, 4, 0]), Buffer.alloc(60, 2)]);
    writeFileSync(join(t.downloads, 'yorunoshirube-char-asa-sheet-01-v01.png'), png);
    const result = await t.run();
    expect(result.items[0]).toMatchObject({ status: 'pr-created', source: 'download' });
    expect(readFileSync(t.log, 'utf8')).not.toMatch(/^prepare /m);
    const branch = `${BRANCH_PREFIX}char-asa-sheet-01-v01`;
    const written = JSON.parse(t.git(t.origin, 'show', `${branch}:${QUEUE}`)).assets[0].progress.candidateV01;
    expect(written.processing).toMatchObject({ status: 'stored-original', sizePx: [1536, 1024] });
    expect(execFileSync('git', ['-C', t.origin, 'show', `${branch}:${ORIGINALS_DIR}/yorunoshirube-char-asa-sheet-01-v01.png`]).equals(png)).toBe(true);
  });

  it('auto: waits while the current version is not yet processed', async () => {
    const pending = fullRow('v07');
    delete pending.progress.candidateV07;
    const t = setup([pending], 'missing', { briefs, reference: pngRef });
    const result = await t.run(true, Date.now, true);
    expect(result.queue).toEqual({ status: 'waiting-for-current-version', id: 'stage1-background', version: 'v08' });
  });
});

describe('master sheets', () => {
  const base = JSON.stringify({ schemaVersion: 1, assets: [{ id: 'pickup-exp', type: 'item', progress: null }], commonChecks: ['c'] }, null, 2);
  it('appends a new master row from its first brief and records the stored original', () => {
    const [brief] = parseBriefs('## char-asa-sheet-01 v01\n- 種類: master\n- 題名: アサ Sheet 01\n- 参照: docs/agent-work/refs/a.png\n正面・左右・背面。\n');
    const found = nextBrief([brief], JSON.parse(base));
    expect(found).toEqual({ brief, row: null });
    const text = applyBrief(base, brief, null, { referenceSha256: 'r', date: '2026-12-08' });
    const row = JSON.parse(text).assets[1];
    expect(row).toMatchObject({ id: 'char-asa-sheet-01', type: 'master', title: 'アサ Sheet 01', generate: '正面・左右・背面。', queueStatus: 'revise', activation: 'human-approved-single-candidate' });
    expect(row.progress.approvedRun).toMatchObject({ version: 'v01', count: 1, driveFileName: 'yorunoshirube-char-asa-sheet-01-v01.png', referenceImage: { path: 'docs/agent-work/refs/a.png', sha256: 'r' } });
    expect(selectTargets(JSON.parse(text)).at(-1)).toEqual({ id: 'char-asa-sheet-01', version: 'v01', file: 'yorunoshirube-char-asa-sheet-01-v01.png', recorded: false, master: true });
    const stored = recordStoredOriginal(text, 'char-asa-sheet-01', 'v01', { path: `${ORIGINALS_DIR}/x.png`, sha256: 's', sizeBytes: 9, width: 1536, height: 1024 });
    const after = JSON.parse(stored);
    expect(after.assets[1].progress.candidateV01.processing).toEqual({ status: 'stored-original', sizePx: [1536, 1024], pngSha256: 's' });
    expect(selectTargets(after).at(-1).recorded).toBe(true);
    expect(nextBrief([{ ...brief, version: 'v02' }], after).brief.version).toBe('v02');
    // The next version keeps the earlier original and replaces only the approved run, without a patch.
    const v02 = { ...brief, version: 'v02', brief: '描き直し。', reference: `${ORIGINALS_DIR}/x.png` };
    const next = JSON.parse(applyBrief(stored, v02, after.assets[1], { referenceSha256: 'q', date: '2026-12-08' })).assets[1];
    expect(next.generate).toBe('描き直し。');
    expect(next.progress.candidateV01).toEqual(after.assets[1].progress.candidateV01);
    expect(next.progress.approvedRun).toMatchObject({ version: 'v02', count: 1, driveFileName: 'yorunoshirube-char-asa-sheet-01-v02.png', referenceImage: { path: `${ORIGINALS_DIR}/x.png`, sha256: 'q' } });
    expect(next.progress.approvedRun.patch).toBeUndefined();
  });
  it('skips briefs inside an HTML comment, headings included', () => {
    const briefs = parseBriefs('## a-sheet-01 v01\nA\n<!-- 一時停止\n## a-sheet-02 v01\nB\n一時停止ここまで -->\n## a-sheet-01 v02\nC\n');
    expect(briefs.map(b => `${b.id} ${b.version} ${b.brief}`)).toEqual(['a-sheet-01 v01 A', 'a-sheet-01 v02 C']);
  });

  it('approves a second new master only after the first one is stored', () => {
    const briefs = parseBriefs('## char-asa-sheet-01 v01\n- 種類: master\nA\n## char-nagi-sheet-01 v01\n- 種類: master\nN\n');
    const text = applyBrief(base, briefs[0], null, { date: 'd' });
    expect(nextBrief(briefs, JSON.parse(text))).toMatchObject({ waiting: { id: 'char-asa-sheet-01', version: 'v01' } });
    const stored = recordStoredOriginal(text, 'char-asa-sheet-01', 'v01', { path: `${ORIGINALS_DIR}/x.png`, sha256: 's', sizeBytes: 9, width: 2, height: 2 });
    expect(nextBrief(briefs, JSON.parse(stored))).toEqual({ brief: briefs[1], row: null });
  });
  it('allows a smaller reference copy in an approval PR', () => {
    const ok = { files: [{ path: QUEUE }, { path: 'docs/agent-work/refs/derived/a-1024.png' }], mergeable: 'MERGEABLE', statusCheckRollup: [{ __typename: 'CheckRun', status: 'COMPLETED', conclusion: 'SUCCESS' }] };
    expect(mergeDecision(`${QUEUE_BRANCH_PREFIX}a-v1`, ok)).toBe('mergeable');
    expect(mergeDecision(`${QUEUE_BRANCH_PREFIX}a-v1`, { ...ok, files: [{ path: QUEUE }, { path: 'docs/x.png' }] })).toBe('not-auto-mergeable');
  });
});

describe('image brief queue', () => {
  it('reads entries outside code blocks and comments', () => {
    const md = '# t\n```\n## stage1-background v99\nx\n```\n## 書き方\n- 参照: no\n## stage1-background v13\n- 範囲: 240,90,80,100\n<!-- memo -->\n一行目\n二行目\n';
    expect(parseBriefs(md)).toEqual([{ id: 'stage1-background', version: 'v13', range: '240,90,80,100', brief: '一行目二行目' }]);
  });

  it('skips older versions and keeps the previous range when none is given', () => {
    const table = { assets: [{ ...row('v12', full), deliverables: [{ sizePx: [390, 844] }] }] };
    table.assets[0].progress.candidateV12 = { version: 'v12', processing: { ...full } };
    const found = nextBrief([{ id: 'stage1-background', version: 'v11', brief: 'a' }, { id: 'stage1-background', version: 'v13', brief: 'b' }], table);
    expect(found.brief.version).toBe('v13');
    const text = JSON.stringify({ assets: [{ id: 'stage1-background', type: 'background', generate: 'x', queueStatus: 'external-qa', progress: { state: 'external-qa', approvedRun: table.assets[0].progress.approvedRun } }] }, null, 2);
    const next = JSON.parse(applyBrief(text, found.brief, JSON.parse(text).assets[0], { date: '2026-12-08' }));
    expect(next.assets[0].progress.approvedRun.patch).toEqual({ x: 240, y: 90, width: 80, height: 100 });
    expect(() => applyBrief(text, { ...found.brief, brief: 'あ'.repeat(801) }, JSON.parse(text).assets[0], { date: 'd' })).toThrow(/800/);
  });

  it('replaces one transparent enemy cell outright', () => {
    const text = JSON.stringify({ assets: [{ id: 'enemy-onbu', type: 'enemy', deliverables: [{ sizePx: [1440, 1080], alpha: 'required' }], generate: 'x', queueStatus: 'revise',
      progress: { state: 'revise', candidateV01: { version: 'v01', processing: { pngSha256: 'p' } }, approvedRun: { version: 'v01', count: 1, patch: { x: 180, y: 180, width: 180, height: 180 } } } }] }, null, 2);
    const table = JSON.parse(text);
    const found = nextBrief(parseBriefs('## enemy-onbu v02\n- 範囲: 540,180,180,180\n4コマ目\n'), table);
    const next = JSON.parse(applyBrief(text, found.brief, table.assets[0], { date: 'd' }));
    expect(next.assets[0].progress.approvedRun.patch).toMatchObject({ x: 540, y: 180, width: 180, height: 180, featherPx: 0, cropToAspect: true, alphaThreshold: 128 });
    expect(next.assets[0].progress.approvedRun.driveFileName).toBe('yorunoshirube-enemy-onbu-v02.png');
  });

  it('finishes the candidate like the measured production image', () => {
    const cell = { id: 'enemy-onbu', type: 'enemy', dotStandard: { alphaFloor: 16, fitSubject: 'neighbors' }, deliverables: [{ sizePx: [1440, 1080], alpha: 'required' }], generate: 'x', queueStatus: 'revise',
      progress: { state: 'revise', candidateV01: { version: 'v01', processing: { pngSha256: 'p' } }, approvedRun: { version: 'v01', count: 1, patch: { x: 180, y: 180, width: 180, height: 180, alphaThreshold: 128 } } } };
    const text = JSON.stringify({ assets: [cell] }, null, 2);
    const [brief] = parseBriefs('## enemy-onbu v02\n- 範囲: 540,180,180,180\n4コマ目\n');
    const patch = JSON.parse(applyBrief(text, brief, JSON.parse(text).assets[0], { date: 'd' })).assets[0].progress.approvedRun.patch;
    expect(patch).toMatchObject({ x: 540, alphaFloor: 16, fitSubject: 'neighbors', featherPx: 0, cropToAspect: true });
    expect(patch.alphaThreshold).toBeUndefined();
    const bg = { ...row('v12', full), dotStandard: { pixelScale: 2 }, deliverables: [{ sizePx: [390, 844] }] };
    bg.progress.candidateV12 = { version: 'v12', processing: { pngSha256: 'p' } };
    const bgText = JSON.stringify({ assets: [{ id: 'stage1-background', type: 'background', generate: 'x', queueStatus: 'revise', progress: { state: 'revise', approvedRun: bg.progress.approvedRun } }] }, null, 2);
    const [whole] = parseBriefs('## stage1-background v13\n- 範囲: 全体\n全体\n');
    const bgRow = { ...JSON.parse(bgText).assets[0], dotStandard: { pixelScale: 2 }, deliverables: [{ sizePx: [390, 844] }] };
    expect(JSON.parse(applyBrief(bgText, whole, bgRow, { date: 'd' })).assets[0].progress.approvedRun.patch).toMatchObject({ width: 390, height: 844, pixelScale: 2 });
  });

  it('opens the approved run of an item row from before the queue with its first ranged brief', () => {
    const item = { id: 'pickup-exp', dotStandard: { pixelScale: 2, alphaThreshold: 128, maxColors: 3, fitSubject: 'neighbors' }, type: 'item',
      deliverables: [{ sizePx: [180, 180], alpha: 'required' }], generate: 'x', queueStatus: 'external-qa',
      progress: { state: 'external-qa', candidate: { version: 'v01' }, additionalCandidates: [{ version: 'v02' }] } };
    const text = JSON.stringify({ assets: [item] }, null, 2);
    const table = JSON.parse(text);
    expect(nextBrief(parseBriefs('## pickup-exp v03\n紙片\n'), table)).toBeNull();
    const found = nextBrief(parseBriefs('## pickup-exp v03\n- 範囲: 全体\n紙片\n'), table);
    expect(found.brief.version).toBe('v03');
    const next = JSON.parse(applyBrief(text, found.brief, table.assets[0], { date: 'd' })).assets[0];
    expect(next).toMatchObject({ queueStatus: 'revise', activation: 'human-approved-single-candidate', generate: '紙片' });
    expect(next.progress.state).toBe('revise');
    expect(next.progress.additionalCandidates).toEqual([{ version: 'v02' }]);
    expect(next.progress.approvedRun).toMatchObject({ version: 'v03', count: 1, driveFileName: 'yorunoshirube-pickup-exp-v03.png' });
    expect(next.progress.approvedRun.patch).toMatchObject({ x: 0, y: 0, width: 180, height: 180, pixelScale: 2, alphaThreshold: 128, maxColors: 3, fitSubject: 'neighbors' });
    // The next version replaces the run without touching the activation.
    const after = JSON.stringify({ assets: [{ ...next, progress: { ...next.progress, candidateV03: { version: 'v03', processing: { pngSha256: 'p' } } } }] }, null, 2);
    const [v04] = parseBriefs('## pickup-exp v04\n紙片2\n');
    const again = JSON.parse(applyBrief(after, v04, JSON.parse(after).assets[0], { date: 'd' })).assets[0];
    expect(again.progress.approvedRun.version).toBe('v04');
    expect(again.activation).toBe('human-approved-single-candidate');
  });

  it('classifies automation PRs for merging', () => {
    const ok = { files: [{ path: QUEUE }, { path: `${ORIGINALS_DIR}/a.png` }], mergeable: 'MERGEABLE', statusCheckRollup: [{ __typename: 'CheckRun', status: 'COMPLETED', conclusion: 'SUCCESS' }, { __typename: 'StatusContext', state: 'SUCCESS' }] };
    expect(mergeDecision(`${BRANCH_PREFIX}a-v1`, ok)).toBe('mergeable');
    expect(mergeDecision(`${QUEUE_BRANCH_PREFIX}a-v1`, ok)).toBe('not-auto-mergeable');
    expect(mergeDecision(`${BRANCH_PREFIX}a-v1`, { ...ok, statusCheckRollup: [{ __typename: 'CheckRun', status: 'IN_PROGRESS', conclusion: '' }] })).toBe('waiting-for-checks');
    expect(mergeDecision(`${BRANCH_PREFIX}a-v1`, { ...ok, statusCheckRollup: [] })).toBe('waiting-for-checks');
    expect(mergeDecision(`${BRANCH_PREFIX}a-v1`, { ...ok, statusCheckRollup: [{ __typename: 'CheckRun', status: 'COMPLETED', conclusion: 'FAILURE' }] })).toBe('checks-failed');
    expect(mergeDecision('feature/x', ok)).toBe('not-auto-mergeable');
    // A stored character sheet may carry its one labelled board, and still only one original.
    const board = { path: `${SHEETS_DIR}/char-asa-design-sheet-01-identity-turnaround-v01.jpg` };
    expect(mergeDecision(`${BRANCH_PREFIX}a-v1`, { ...ok, files: [...ok.files, board] })).toBe('mergeable');
    expect(mergeDecision(`${BRANCH_PREFIX}a-v1`, { ...ok, files: [...ok.files, board, { path: `${SHEETS_DIR}/b.jpg` }] })).toBe('not-auto-mergeable');
    expect(mergeDecision(`${BRANCH_PREFIX}a-v1`, { ...ok, files: [...ok.files, { path: `${ORIGINALS_DIR}/b.png` }] })).toBe('not-auto-mergeable');
  });
});

describe('brief consistency with the locked style', () => {
  const labels = { styleAnchor: '紙の絵本のような', canonicalSheet01: { asa: 'docs/agent-work/originals/asa-01-v01.png' } };
  const brief = (id, text, reference) => ({ id, version: 'v01', kind: 'master', brief: text, ...(reference && { reference }) });
  it('requires the style words and the canonical sheet 01 for later character sheets', () => {
    expect(briefConsistencyError(brief('char-asa-design-sheet-01-x', '紙の絵本のような絵'), labels)).toBeNull();
    expect(briefConsistencyError(brief('char-asa-design-sheet-02-x', '紙の絵本のような絵', 'docs/agent-work/originals/asa-01-v01.png'), labels)).toBeNull();
    expect(briefConsistencyError(brief('char-asa-design-sheet-02-x', '紙の絵本のような絵', 'docs/agent-work/originals/asa-01-v02.png'), labels)).toMatch(/canonical/);
    expect(briefConsistencyError(brief('char-asa-design-sheet-02-x', '紙の絵本のような絵'), labels)).toMatch(/canonical/);
    expect(briefConsistencyError(brief('char-sen-design-sheet-02-x', '紙の絵本のような絵', 'x.png'), labels)).toMatch(/sheet 01 first/);
    expect(briefConsistencyError(brief('enemy-family-x', '油絵'), labels)).toMatch(/locked style/);
    expect(briefConsistencyError(brief('char-asa-design-sheet-01-x', '紙の絵本のような絵のデフォルメ'), labels)).toMatch(/deformed/);
    expect(briefConsistencyError({ id: 'enemy-onbu', version: 'v02', brief: 'コマ' }, labels)).toBeNull();
    const game = { ...labels, gameStyleAnchor: '3頭身のドット絵' };
    const sheet = 'docs/agent-work/originals/asa-01-v01.png';
    const sample = 'docs/agent-work/refs/yorunoshirube-char-asa-game-reference.png';
    expect(briefConsistencyError(brief('char-asa-game-idle-right', '3頭身のドット絵', sample), game)).toBeNull();
    expect(briefConsistencyError(brief('char-asa-game-idle-right', '3頭身のドット絵', sheet), game)).toMatch(/game reference/);
    expect(briefConsistencyError(brief('char-asa-game-walk-right', '3頭身のドット絵', 'docs/agent-work/originals/yorunoshirube-char-asa-game-idle-right-v01.png'), game)).toBeNull();
    expect(briefConsistencyError(brief('char-asa-game-walk-right', '3頭身のドット絵', 'docs/agent-work/originals/yorunoshirube-char-yui-game-idle-right-v01.png'), game)).toMatch(/game frame of asa/);
    expect(briefConsistencyError(brief('char-asa-game-idle-right', '紙の絵本のような絵', sheet), game)).toMatch(/game style/);
    expect(briefConsistencyError(brief('char-asa-design-sheet-01-x', '3頭身のドット絵'), game)).toMatch(/locked style/);
    expect(briefConsistencyError(brief('char-asa-design-sheet-01-x', '紙の絵本のような絵'), null)).toMatch(/styleAnchor/);
  });
  it('holds for every brief written in the queue', () => {
    const labels = JSON.parse(readFileSync(SHEET_LABELS, 'utf8'));
    const errors = parseBriefs(readFileSync(BRIEFS, 'utf8')).map(b => briefConsistencyError(b, labels)).filter(Boolean);
    expect(errors).toEqual([]);
  });
});
