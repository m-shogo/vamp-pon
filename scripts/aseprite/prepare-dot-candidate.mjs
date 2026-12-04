import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { asepriteCandidatePaths, canExecute, readAsepriteVersion } from './aseprite-config.mjs';

const repo = fileURLToPath(new URL('../../', import.meta.url));
const queue = join(repo, 'docs/agent-work/dot-asset-pilot-jobs.json');

function sha256(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

function run() {
  const [id, version, inputPath, outputRoot, threshold = '1'] = process.argv.slice(2);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id ?? '') || !/^v\d+$/.test(version ?? '') ||
      !inputPath || !outputRoot || !/^(?:[1-9]\d{0,2})$/.test(threshold) || Number(threshold) > 255) {
    throw new Error('Usage: node prepare-dot-candidate.mjs <asset-id> <version> <original.png> <review-root> [min-alpha]');
  }

  const asset = JSON.parse(readFileSync(queue, 'utf8')).assets.find((row) => row.id === id);
  const deliverable = asset?.deliverables?.[0];
  if (!asset || asset.layout || asset.deliverables?.length !== 1 || deliverable.count !== 1 ||
      deliverable.alpha !== 'required' || deliverable.sizePx?.length !== 2 ||
      !deliverable.sizePx.every((value) => Number.isSafeInteger(value) && value >= 3)) {
    throw new Error('The job does not define a single transparent cell for this processor.');
  }

  const root = resolve(outputRoot);
  const candidateRoot = join(root, id);
  const output = join(candidateRoot, version);
  const input = resolve(inputPath);
  const originalHash = sha256(input);
  const progress = asset.progress;
  const storage = progress?.candidate?.version === version
    ? progress.storage
    : progress?.additionalCandidates?.find((candidate) => candidate.version === version)?.storage;
  if (storage?.sha256 && storage.sha256 !== originalHash) {
    throw new Error('Original does not match the hash recorded for this candidate.');
  }

  const recipe = { candidateKey: `${id}/${version}.png`, originalSha256: originalHash,
    sizePx: deliverable.sizePx, minAlpha: Number(threshold) };
  if (existsSync(output)) {
    const receipt = JSON.parse(readFileSync(join(output, 'processing.json'), 'utf8'));
    if (!Object.entries(recipe).every(([key, value]) => JSON.stringify(receipt[key]) === JSON.stringify(value)) ||
        sha256(join(output, 'review.png')) !== receipt.pngSha256 ||
        sha256(join(output, 'review.aseprite')) !== receipt.sourceSha256) {
      throw new Error('Existing review differs or is incomplete. Inspect it before processing again.');
    }
    return { ...receipt, output, reused: true };
  }

  const aseprite = asepriteCandidatePaths().find(canExecute);
  if (!aseprite) throw new Error('Aseprite CLI is unavailable. Set ASEPRITE_BIN.');
  const tool = readAsepriteVersion(aseprite);
  if (!tool.ok || !tool.version) throw new Error('Aseprite CLI version could not be verified.');
  mkdirSync(candidateRoot, { recursive: true });
  const temp = mkdtempSync(join(candidateRoot, '.processing-'));
  try {
    const base = join(temp, 'review');
    const [width, height] = recipe.sizePx;
    const result = spawnSync(aseprite, ['-b', '--script-param', `input=${input}`,
      '--script-param', `output=${base}`, '--script-param', `width=${width}`,
      '--script-param', `height=${height}`, '--script-param', `min-alpha=${threshold}`,
      '--script', join(repo, 'scripts/aseprite/prepare-dot-candidate.lua')], { encoding: 'utf8' });
    if (result.error || result.status !== 0 || !existsSync(`${base}.png`) || !existsSync(`${base}.aseprite`)) {
      throw new Error(`Aseprite did not produce both outputs: ${result.error ?? result.stderr ?? ''}`);
    }
    const receipt = { ...recipe, status: 'review-exported', tool: `Aseprite ${tool.version}`,
      pngSha256: sha256(`${base}.png`), sourceSha256: sha256(`${base}.aseprite`) };
    writeFileSync(join(temp, 'processing.json'), JSON.stringify(receipt, null, 2) + '\n');
    renameSync(temp, output);
    return { ...receipt, output, reused: false };
  } finally {
    if (existsSync(temp)) rmSync(temp, { recursive: true, force: true });
  }
}

try {
  console.log(JSON.stringify(run()));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
