import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { asepriteCandidatePaths, canExecute } from './aseprite-config.mjs';

const repo = fileURLToPath(new URL('../../', import.meta.url));
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const pngName = 'review.png';
const recordName = 'processing.json';

function run() {
  const [id, version, source, checksumOrInbox, reviewRoot] = process.argv.slice(2);
  const fromInbox = checksumOrInbox === '--inbox';
  if (!/^[a-z0-9-]+$/.test(id ?? '') || !/^v\d+$/.test(version ?? '') ||
      !source || (!fromInbox && !/^[a-f0-9]{64}$/.test(checksumOrInbox ?? '')) || !reviewRoot) {
    throw new Error('Usage: node prepare-background-review.mjs <asset-id> <version> <original.png> <Drive SHA-256> <review-root> or <asset-id> <version> <inbox-dir> --inbox <review-root>');
  }
  const queue = JSON.parse(readFileSync(join(repo, 'docs/agent-work/dot-asset-pilot-jobs.json'), 'utf8'));
  const row = queue.assets.find(asset => asset.id === id);
  const approved = row?.progress?.approvedRun;
  const patch = approved?.patch;
  if (row?.type !== 'background' || approved?.version !== version || approved.count !== 1 || !patch ||
      ![patch.x, patch.y, patch.width, patch.height].every(Number.isSafeInteger)) {
    throw new Error('No matching single-candidate background recipe in the work table.');
  }
  const recorded = row.progress[`candidate${version.toUpperCase()}`]?.storage;
  if (fromInbox && (recorded?.status !== 'verified' || recorded.provider !== 'google-drive' ||
      !/^[a-f0-9]{64}$/.test(recorded.sha256 ?? '') ||
      !/^[a-zA-Z0-9_-]+\.png$/.test(approved.driveFileName ?? '') ||
      recorded.candidateKey !== approved.driveFileName)) {
    return { id, version, status: 'waiting-for-verified-storage' };
  }
  const expectedSha256 = fromInbox ? recorded.sha256 : checksumOrInbox;
  if (recorded?.sha256 && recorded.sha256 !== expectedSha256) {
    throw new Error('Drive SHA-256 differs from the recorded original.');
  }
  const input = fromInbox ? resolve(source, approved.driveFileName) : resolve(source);
  if (fromInbox && !existsSync(input)) return { id, version, status: 'waiting-for-inbox-file' };
  if (hash(input) !== expectedSha256) throw new Error('Downloaded original does not match the Drive SHA-256.');
  const png = readFileSync(input);
  if (png.length < 24 || png.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a' ||
      png.toString('ascii', 12, 16) !== 'IHDR') {
    throw new Error('Expected a PNG original.');
  }
  const width = png.readUInt32BE(16);
  const height = png.readUInt32BE(20);
  if (!width || !height || Math.abs(width * patch.height / height - patch.width) > 1) {
    throw new Error('Original and patch aspect ratios differ by more than one output pixel.');
  }

  const baseline = resolve(repo, row.baseline);
  const lua = join(repo, 'scripts/aseprite/compose-background-review.lua');
  const recipe = {
    id, version, originalSha256: expectedSha256, baselineSha256: hash(baseline),
    compositorSha256: hash(lua), patch: { x: patch.x, y: patch.y, width: patch.width, height: patch.height },
    featherPx: 8,
  };
  const parent = resolve(reviewRoot, id);
  const output = join(parent, version);
  if (existsSync(output)) {
    const record = JSON.parse(readFileSync(join(output, recordName), 'utf8'));
    if (JSON.stringify(record.recipe) !== JSON.stringify(recipe) ||
        hash(join(output, pngName)) !== record.reviewSha256 ||
        hash(join(output, 'patch.png')) !== record.patchSha256 ||
        record.outsideChangedPixels !== 0) {
      throw new Error('Existing output does not match the recipe or recorded hashes.');
    }
    return { ...record, output, reused: true };
  }

  const aseprite = asepriteCandidatePaths().find(canExecute);
  if (!aseprite) throw new Error('Aseprite CLI is unavailable. Set ASEPRITE_BIN.');
  mkdirSync(parent, { recursive: true });
  const scratch = mkdtempSync(join(parent, '.processing-'));
  try {
    const patchPng = join(scratch, 'patch.png');
    const review = join(scratch, pngName);
    execFileSync('/usr/bin/sips', ['-z', String(patch.height), String(patch.width), input, '--out', patchPng]);
    const params = { baseline, candidate: patchPng, output: review, ...recipe.patch, feather: recipe.featherPx };
    const args = Object.entries(params).flatMap(([key, value]) => ['--script-param', `${key}=${value}`]);
    const result = execFileSync(aseprite, ['-b', ...args, '--script', lua], { encoding: 'utf8' });
    const verified = result.match(/^Verified review: inside=(\d+) outside=0$/m);
    if (!verified || !existsSync(review)) throw new Error('Aseprite did not confirm unchanged pixels outside the patch.');
    const record = { recipe, status: 'review-exported', outsideChangedPixels: 0,
      insideChangedPixels: Number(verified[1]), reviewSha256: hash(review), patchSha256: hash(patchPng) };
    writeFileSync(join(scratch, recordName), JSON.stringify(record, null, 2) + '\n');
    renameSync(scratch, output);
    return { ...record, output, reused: false };
  } finally {
    if (existsSync(scratch)) rmSync(scratch, { recursive: true, force: true });
  }
}

try {
  console.log(JSON.stringify(run()));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
