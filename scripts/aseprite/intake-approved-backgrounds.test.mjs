import { execFileSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { BACKOFF_MAX_MS, BACKOFF_MIN_MS, BRANCH_PREFIX, ORIGINALS_DIR, QUEUE, classify, intake, nextBackoff, selectTargets } from './intake-approved-backgrounds.mjs';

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

describe('intake pass against an isolated origin', () => {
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
    writeFileSync(ghBin, `#!/bin/sh\necho "gh $*" >> "${log}"\ncase "$2" in list) cat "${join(root, 'prs.json')}" ;; create) echo https://example.invalid/pull/1 ;; esac\n`);
    chmodSync(ghBin, 0o755);
    writeFileSync(join(root, 'prs.json'), '[]');
    const downloads = join(root, 'downloads');
    mkdirSync(downloads);
    const env = { ...process.env, FAKE_MODE: mode, FAKE_LOG: log, INTAKE_GH_BIN: ghBin, INTAKE_REPO_CHECK: 'skip', INTAKE_DOWNLOADS_DIR: downloads };
    const run = (publish = true, now = Date.now) => intake({ worktree: work, remote: 'drive:', reviewRoot: join(root, 'review'), publish, env, now });
    return { root, work, origin, log, env, run, git, downloads, prs: list => writeFileSync(join(root, 'prs.json'), JSON.stringify(list)) };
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
});
