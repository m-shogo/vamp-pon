import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { asepriteCandidatePaths, canExecute } from './aseprite-config.mjs';
import { PATCH_TYPES } from './image-brief-queue.mjs';

const repo = fileURLToPath(new URL('../../', import.meta.url));
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const pngName = 'review.png';
const recordName = 'processing.json';

const queuePath = join(repo, 'docs/agent-work/dot-asset-pilot-jobs.json');

async function fetchDriveOriginal(folder, name) {
  const token = process.env.BACKGROUND_DRIVE_ACCESS_TOKEN;
  if (!token) throw new Error('Drive read-only authorization is required.');
  const endpoint = new URL('https://www.googleapis.com/drive/v3/files');
  const request = async url => {
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
      redirect: 'error', signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) throw new Error(`Drive API returned HTTP ${response.status}.`);
    return response;
  };
  endpoint.search = new URLSearchParams({
    q: `'${folder}' in parents and name = '${name}' and trashed = false`,
    fields: 'nextPageToken,incompleteSearch,files(id,name,mimeType,size,sha256Checksum)',
  });
  const { files, nextPageToken, incompleteSearch } = await (await request(endpoint)).json();
  if (incompleteSearch || nextPageToken || !Array.isArray(files) || files.length > 1) {
    throw new Error('Drive search did not establish a unique original.');
  }
  if (!files.length) return null;
  const [file] = files;
  const sizeBytes = Number(file.size);
  if (file.name !== name || file.mimeType !== 'image/png' || !/^[a-zA-Z0-9_-]+$/.test(file.id ?? '') ||
      !/^[a-f0-9]{64}$/.test(file.sha256Checksum ?? '') ||
      !Number.isSafeInteger(sizeBytes) || sizeBytes < 24 || sizeBytes > 20 * 1024 * 1024) {
    throw new Error('Drive original has missing or invalid PNG metadata.');
  }
  const media = new URL(file.id + '?alt=media', 'https://www.googleapis.com/drive/v3/files/');
  const response = await request(media);
  const chunks = [];
  let received = 0;
  for await (const chunk of response.body) {
    received += chunk.length;
    if (received > sizeBytes) throw new Error('Drive original exceeds its recorded size.');
    chunks.push(chunk);
  }
  const png = Buffer.concat(chunks);
  if (received !== sizeBytes || createHash('sha256').update(png).digest('hex') !== file.sha256Checksum) {
    throw new Error('Drive original does not match its metadata.');
  }
  return { png, storage: { status: 'verified', provider: 'google-drive', candidateKey: name,
    sizeBytes, sha256: file.sha256Checksum } };
}

function fetchRcloneOriginal(remote, name) {
  if (!/^[a-zA-Z0-9_-]+:$/.test(remote)) throw new Error('Expected a configured rclone remote name followed by a colon.');
  const rclone = process.env.BACKGROUND_RCLONE_BIN || 'rclone';
  const read = (command, args, limit) => execFileSync(rclone, [
    command, ...args, '--drive-scope', 'drive.readonly', '--retries', '1',
    '--low-level-retries', '4', '--contimeout', '8s', '--timeout', '30s',
  ], { maxBuffer: limit, timeout: 45_000, stdio: ['ignore', 'pipe', 'pipe'] });
  const files = JSON.parse(read('lsjson', [remote, '--files-only', '--include', '/' + name,
    '--hash-type', 'SHA-256'], 1024 * 1024));
  if (!Array.isArray(files) || files.length > 1) throw new Error('Drive search did not establish a unique original.');
  if (!files.length) return null;
  const [file] = files;
  const sha256 = file.Hashes?.sha256;
  const sizeBytes = file.Size;
  if (file.Name !== name || file.MimeType !== 'image/png' || !/^[a-f0-9]{64}$/.test(sha256 ?? '') ||
      !Number.isSafeInteger(sizeBytes) || sizeBytes < 24 || sizeBytes > 20 * 1024 * 1024) {
    throw new Error('Drive original has missing or invalid PNG metadata.');
  }
  const png = read('cat', [remote + name], sizeBytes + 64 * 1024);
  if (png.length !== sizeBytes || createHash('sha256').update(png).digest('hex') !== sha256) {
    throw new Error('Drive original does not match its metadata.');
  }
  return { png, storage: { status: 'verified', provider: 'google-drive', candidateKey: name, sizeBytes, sha256 } };
}

// Originals committed to this repository (used when Drive cannot accept the
// upload). The file must sit in ORIGINALS_DIR under the approved PNG name.
const ORIGINALS_DIR = 'docs/agent-work/originals';
function readGitOriginal(name) {
  const path = `${ORIGINALS_DIR}/${name}`;
  const absolute = join(repo, path);
  if (!existsSync(absolute)) return null;
  const png = readFileSync(absolute);
  return { png, storage: { status: 'verified', provider: 'git', candidateKey: name, path,
    sizeBytes: png.length, sha256: createHash('sha256').update(png).digest('hex') } };
}

function recordProcessing(record, storage) {
  const { id, version, originalSha256, patch, featherPx, cropPx, pixelScale, alphaFloor, alphaThreshold, maxColors, fitSubject } = record.recipe;
  const key = `candidate${version.toUpperCase()}`;
  const scratch = mkdtempSync(join(dirname(queuePath), '.processing-record-'));
  try {
    const original = readFileSync(queuePath, 'utf8');
    const publish = next => {
      const temporary = join(scratch, 'jobs.json');
      writeFileSync(temporary, next);
      if (readFileSync(queuePath, 'utf8') !== original) throw new Error('The work table changed. Retry with the latest table.');
      renameSync(temporary, queuePath);
    };
    const row = JSON.parse(original).assets.find(asset => asset.id === id);
    const candidate = row?.progress?.[key];
    if (row?.progress?.approvedRun?.version !== version || row.progress.approvedRun.count !== 1 ||
        (candidate && (candidate.storage?.status !== 'verified' || candidate.storage.sha256 !== originalSha256)) ||
        (!candidate && (!storage || storage.candidateKey !== row.progress.approvedRun.driveFileName))) {
      throw new Error('The work table no longer identifies this verified original.');
    }
    const fields = {
      status: record.status,
      patchPx: [patch.width, patch.height],
      featherPx,
      ...(cropPx && { cropPx }),
      outsideChangedPixels: record.outsideChangedPixels,
      insideChangedPixels: record.insideChangedPixels,
      pngSha256: record.reviewSha256,
      patchSha256: record.patchSha256,
      ...(pixelScale && { pixelScale }),
      ...(alphaFloor !== undefined && { alphaFloor }),
      ...(alphaThreshold !== undefined && { alphaThreshold }),
      ...(maxColors !== undefined && { maxColors }),
      ...(record.chromaKey && { chromaKey: record.chromaKey }),
      ...(fitSubject && { fitSubject, fit: record.fit }),
    };
    for (const [name, value] of Object.entries(fields)) {
      if (candidate?.processing?.[name] !== undefined &&
          JSON.stringify(candidate.processing[name]) !== JSON.stringify(value)) {
        throw new Error(`Existing work-table processing evidence differs at ${name}.`);
      }
    }
    const missing = Object.entries(fields).filter(([name]) => candidate?.processing?.[name] === undefined);
    if (!missing.length) return 'already-recorded';

    if (!candidate) {
      const marker = `          "driveFileName": ${JSON.stringify(storage.candidateKey)}`;
      const approvedStart = original.lastIndexOf('        "approvedRun": {', original.indexOf(marker));
      if (approvedStart === -1 || original.indexOf(marker) !== original.lastIndexOf(marker)) {
        throw new Error('Cannot locate the unique approved run in the work table.');
      }
      const entry = JSON.stringify({ version, storage, processing: fields }, null, 2).replaceAll('\n', '\n        ');
      const next = original.slice(0, approvedStart) + `        "${key}": ${entry},\n` + original.slice(approvedStart);
      if (JSON.parse(next).assets.find(asset => asset.id === id)?.progress?.[key]?.storage?.sha256 !== originalSha256) {
        throw new Error('Work table update did not target the expected run.');
      }
      publish(next);
      return 'updated';
    }

    // Match the recorded candidate block without reformatting unrelated rows or QA notes.
    const blocks = [...original.matchAll(new RegExp(`^        "${key}": \\{[\\s\\S]*?^        \\}`, 'gm'))]
      .filter(match => match[0].includes(`"sha256": "${originalSha256}"`));
    if (blocks.length !== 1) throw new Error('Cannot identify a unique candidate block in the work table.');
    const [{ index, 0: before }] = blocks;
    const additions = missing.map(([name, value]) => `            "${name}": ${JSON.stringify(value)}`).join(',\n');
    const processing = '\n          "processing": {';
    const after = candidate.processing
      ? before.replace(processing + '\n', processing + '\n' + additions + ',\n')
      : before.slice(0, -10).trimEnd() + ',' + processing + '\n' + additions + '\n          }\n        }';
    if (after === before) throw new Error('Unsupported processing entry formatting.');
    const next = original.slice(0, index) + after + original.slice(index + before.length);
    const nextCandidate = JSON.parse(next).assets.find(asset => asset.id === id).progress[key];
    if (!missing.every(([name, value]) => JSON.stringify(nextCandidate.processing?.[name]) === JSON.stringify(value))) {
      throw new Error('Work table update did not target the expected candidate.');
    }
    publish(next);
    return 'updated';
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

async function run() {
  const [id, version, source, checksumOrInbox, reviewRoot, recordFlag, extra] = process.argv.slice(2);
  const fromInbox = checksumOrInbox === '--inbox';
  const fromDrive = checksumOrInbox === '--drive';
  const fromRclone = checksumOrInbox === '--rclone';
  const fromGit = checksumOrInbox === '--git';
  if (!/^[a-z0-9-]+$/.test(id ?? '') || !/^v\d+$/.test(version ?? '') ||
      extra !== undefined || (recordFlag !== undefined && (recordFlag !== '--record' || (!fromInbox && !fromDrive && !fromRclone && !fromGit))) ||
      !source || (!fromInbox && !fromDrive && !fromRclone && !fromGit && !/^[a-f0-9]{64}$/.test(checksumOrInbox ?? '')) || !reviewRoot) {
    throw new Error('Usage: node prepare-background-review.mjs <asset-id> <version> <original.png> <Drive SHA-256> <review-root> or <asset-id> <version> <inbox-dir> --inbox <review-root> [--record] or <asset-id> <version> <Drive-folder-id> --drive <review-root> [--record] or <asset-id> <version> <rclone-remote:> --rclone <review-root> [--record] or <asset-id> <version> . --git <review-root> [--record]');
  }
  const queue = JSON.parse(readFileSync(queuePath, 'utf8'));
  const row = queue.assets.find(asset => asset.id === id);
  const approved = row?.progress?.approvedRun;
  const patch = approved?.patch;
  if (!PATCH_TYPES.includes(row?.type) || approved?.version !== version || approved.count !== 1 || !patch ||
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
  let drive;
  if (fromGit) {
    if (source !== '.' || !/^[a-zA-Z0-9_-]+\.png$/.test(approved.driveFileName ?? '')) {
      throw new Error('Use "." as the source for --git and an approved PNG name.');
    }
    drive = readGitOriginal(approved.driveFileName);
    if (!drive) return { id, version, status: 'waiting-for-git-file' };
  }
  if (fromDrive || fromRclone) {
    if ((fromDrive && !/^[a-zA-Z0-9_-]+$/.test(source)) || !/^[a-zA-Z0-9_-]+\.png$/.test(approved.driveFileName ?? '')) {
      throw new Error('Invalid Drive folder ID or approved PNG name.');
    }
    try {
      drive = fromRclone ? fetchRcloneOriginal(source, approved.driveFileName) : await fetchDriveOriginal(source, approved.driveFileName);
    } catch (error) {
      if (fromRclone && /rateLimitExceeded|RATE_LIMIT_EXCEEDED|Quota exceeded/i.test(String(error.stderr ?? ''))) {
        return { id, version, status: 'drive-rate-limited' };
      }
      throw error;
    }
    if (!drive) return { id, version, status: 'waiting-for-drive-file' };
  }
  const expectedSha256 = drive?.storage.sha256 ?? (fromInbox ? recorded.sha256 : checksumOrInbox);
  if (recorded?.sha256 && recorded.sha256 !== expectedSha256) {
    throw new Error('Drive SHA-256 differs from the recorded original.');
  }
  const input = fromInbox ? resolve(source, approved.driveFileName) : resolve(source);
  if (fromInbox && !existsSync(input)) return { id, version, status: 'waiting-for-inbox-file' };
  const png = drive?.png ?? readFileSync(input);
  if (!drive && createHash('sha256').update(png).digest('hex') !== expectedSha256) {
    throw new Error('Downloaded original does not match the Drive SHA-256.');
  }
  if (png.length < 24 || png.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a' ||
      png.toString('ascii', 12, 16) !== 'IHDR') {
    throw new Error('Expected a PNG original.');
  }
  const width = png.readUInt32BE(16);
  const height = png.readUInt32BE(20);
  // A full-frame run may set patch.featherPx (default 8) and patch.cropToAspect, which
  // centre-crops an original whose aspect ratio differs from the patch before scaling.
  const featherPx = patch.featherPx ?? 8;
  if (!Number.isSafeInteger(featherPx) || featherPx < 0) throw new Error('patch.featherPx must be a non-negative integer.');
  if (patch.alphaThreshold !== undefined && !(Number.isSafeInteger(patch.alphaThreshold) && patch.alphaThreshold >= 1 && patch.alphaThreshold <= 255)) {
    throw new Error('patch.alphaThreshold must be an integer from 1 to 255.');
  }
  if (patch.alphaFloor !== undefined && !(Number.isSafeInteger(patch.alphaFloor) && patch.alphaFloor >= 1 && patch.alphaFloor <= 255 && patch.alphaThreshold === undefined)) {
    throw new Error('patch.alphaFloor must be an integer from 1 to 255, without alphaThreshold.');
  }
  // The baseline's dot grid: each candidate pixel becomes a pixelScale square block.
  const pixelScale = patch.pixelScale ?? 1;
  if (!Number.isSafeInteger(pixelScale) || pixelScale < 1 || patch.width % pixelScale || patch.height % pixelScale || patch.x % pixelScale || patch.y % pixelScale) {
    throw new Error('patch.pixelScale must be a positive integer dividing the patch size and position.');
  }
  const needsAlpha = patch.alphaThreshold !== undefined || patch.alphaFloor !== undefined;
  if (patch.maxColors !== undefined && !(Number.isSafeInteger(patch.maxColors) && patch.maxColors >= 1 && patch.maxColors <= 256)) {
    throw new Error('patch.maxColors must be an integer from 1 to 256.');
  }
  // A sheet cell can take its size and ground line from the neighbouring cells of the row.
  if (patch.fitSubject !== undefined && patch.fitSubject !== 'neighbors') throw new Error('patch.fitSubject must be "neighbors".');
  let crop = null;
  if (!width || !height) throw new Error('Original PNG has no size.');
  if (Math.abs(width * patch.height / height - patch.width) > 1) {
    if (patch.cropToAspect !== true) throw new Error('Original and patch aspect ratios differ by more than one output pixel.');
    crop = width * patch.height > height * patch.width
      ? { width: Math.round(height * patch.width / patch.height), height }
      : { width, height: Math.round(width * patch.height / patch.width) };
  }

  const baseline = resolve(repo, row.baseline);
  const lua = join(repo, 'scripts/aseprite/compose-background-review.lua');
  // A transparent sheet whose original came back opaque gets its flat background keyed out first.
  const keyer = join(repo, 'scripts/aseprite/key-opaque-background.lua');
  const fitter = join(repo, 'scripts/aseprite/fit-subject-to-cell.lua');
  const recipe = {
    id, version, originalSha256: expectedSha256, baselineSha256: hash(baseline),
    compositorSha256: hash(lua), patch: { x: patch.x, y: patch.y, width: patch.width, height: patch.height },
    featherPx, ...(crop && !patch.fitSubject && { cropPx: [crop.width, crop.height] }),
    ...(patch.alphaThreshold !== undefined && { alphaThreshold: patch.alphaThreshold }),
    ...(patch.alphaFloor !== undefined && { alphaFloor: patch.alphaFloor }),
    ...(needsAlpha && { keyerSha256: hash(keyer) }),
    ...(pixelScale > 1 && { pixelScale }),
    ...(patch.maxColors !== undefined && { maxColors: patch.maxColors }),
    ...(patch.fitSubject && { fitSubject: patch.fitSubject, fitterSha256: hash(fitter) }),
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
    return { ...record, output, reused: true, ...(recordFlag && { workTable: recordProcessing(record, drive?.storage) }) };
  }

  const aseprite = asepriteCandidatePaths().find(canExecute);
  if (!aseprite) throw new Error('Aseprite CLI is unavailable. Set ASEPRITE_BIN.');
  mkdirSync(parent, { recursive: true });
  const scratch = mkdtempSync(join(parent, '.processing-'));
  try {
    const patchPng = join(scratch, 'patch.png');
    const review = join(scratch, pngName);
    const original = drive ? join(scratch, 'original.png') : input;
    if (drive) writeFileSync(original, png);
    let scaled = original;
    let chromaKey;
    if (needsAlpha) {
      const keyed = join(scratch, 'keyed.png');
      const out = execFileSync(aseprite, ['-b', '--script-param', `input=${original}`, '--script-param', `output=${keyed}`, '--script', keyer], { encoding: 'utf8' });
      const match = out.match(/^Keyed background: colors=(\S+) pixels=(\d+) of=(\d+)$/m);
      if (match && existsSync(keyed)) {
        scaled = keyed;
        chromaKey = { colors: match[1].split(','), keyedPixels: Number(match[2]), totalPixels: Number(match[3]) };
      } else if (!/^Already transparent: \d+$/m.test(out)) {
        throw new Error('The background keyer gave no result.');
      }
    }
    let fit;
    if (recipe.fitSubject) {
      const framed = join(scratch, 'framed.png');
      const out = execFileSync(aseprite, ['-b', ...Object.entries({ input: scaled, baseline, output: framed, ...recipe.patch })
        .flatMap(([key, value]) => ['--script-param', `${key}=${value}`]), '--script', fitter], { encoding: 'utf8' });
      const match = out.match(/^Fitted subject: (.+)$/m);
      if (!match || !existsSync(framed)) throw new Error('The subject could not be fitted to the cell.');
      scaled = framed;
      fit = match[1];
    } else if (crop) {
      const cropped = join(scratch, 'cropped.png');
      execFileSync('/usr/bin/sips', ['-c', String(crop.height), String(crop.width), scaled, '--out', cropped]);
      scaled = cropped;
    }
    execFileSync('/usr/bin/sips', ['-z', String(patch.height / pixelScale), String(patch.width / pixelScale), scaled, '--out', patchPng]);
    const params = { baseline, candidate: patchPng, output: review, ...recipe.patch, feather: recipe.featherPx,
      ...(recipe.alphaThreshold !== undefined && { alphaThreshold: recipe.alphaThreshold }),
      ...(recipe.alphaFloor !== undefined && { alphaFloor: recipe.alphaFloor }),
      ...(pixelScale > 1 && { pixelScale }),
      ...(recipe.maxColors !== undefined && { maxColors: recipe.maxColors }) };
    const args = Object.entries(params).flatMap(([key, value]) => ['--script-param', `${key}=${value}`]);
    const result = execFileSync(aseprite, ['-b', ...args, '--script', lua], { encoding: 'utf8' });
    const verified = result.match(/^Verified review: inside=(\d+) outside=0$/m);
    if (!verified || !existsSync(review)) throw new Error('Aseprite did not confirm unchanged pixels outside the patch.');
    const record = { recipe, status: 'review-exported', outsideChangedPixels: 0,
      insideChangedPixels: Number(verified[1]), reviewSha256: hash(review), patchSha256: hash(patchPng), ...(chromaKey && { chromaKey }), ...(fit && { fit }) };
    writeFileSync(join(scratch, recordName), JSON.stringify(record, null, 2) + '\n');
    renameSync(scratch, output);
    return { ...record, output, reused: false, ...(recordFlag && { workTable: recordProcessing(record, drive?.storage) }) };
  } finally {
    if (existsSync(scratch)) rmSync(scratch, { recursive: true, force: true });
  }
}

try {
  console.log(JSON.stringify(await run()));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
