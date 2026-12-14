// Human-written image briefs (docs/agent-work/image-briefs.md) turned into the
// next approved single-candidate run of the work table, one version at a time.
//
// Entry format (fenced code blocks are ignored, so examples can live in the file):
//
//   ## stage1-background v13
//   - 参照: docs/agent-work/refs/example.png     (optional; keeps none when omitted)
//   - 範囲: 全体 | x,y,width,height              (optional; keeps the previous range)
//   - 種類: master                               (optional; a new row whose original is kept as is)
//   - 題名: <title>                              (with 種類: master)
//   <brief text, up to 800 characters>
//
// A 参照 that does not exist on main yet (for example the original of an earlier sheet)
// makes the queue wait until it does.
//
// Writing an entry is the Human approval to generate that version once.

export const BRIEFS = 'docs/agent-work/image-briefs.md';
// Rows processed by compositing one generated image into a rectangle of the baseline:
// a background area, one cell of an enemy sheet, or a whole single-sprite item.
export const PATCH_TYPES = ['background', 'enemy', 'item'];
// Rows whose generated original is stored unchanged (design sheets and other masters).
export const MASTER_TYPE = 'master';
export const QUEUE_BRANCH_PREFIX = 'automation/image-queue/';
export const BRIEF_MAX = 800;
export const REFERENCE_MAX_BYTES = 1_000_000; // the extension fetches at most 1 MB

const versionNumber = version => Number(/^v(\d+)$/.exec(version ?? '')?.[1] ?? NaN);

export function parseBriefs(markdown) {
  const entries = [];
  let current = null;
  let fenced = false;
  // A commented-out brief (<!-- ... -->), headings included, is not a brief.
  for (const line of String(markdown).replace(/<!--[\s\S]*?-->/g, '').split('\n')) {
    if (/^\s*```/.test(line)) { fenced = !fenced; continue; }
    if (fenced) continue;
    const heading = /^##\s+([a-z0-9-]+)\s+(v\d+)\s*$/.exec(line);
    if (heading) {
      current = { id: heading[1], version: heading[2], lines: [] };
      entries.push(current);
      continue;
    }
    if (/^#{1,2}\s/.test(line)) { current = null; continue; }
    if (!current) continue;
    const reference = /^-\s*参照\s*[:：]\s*(\S+)\s*$/.exec(line);
    const range = /^-\s*範囲\s*[:：]\s*(.+?)\s*$/.exec(line);
    const kind = /^-\s*種類\s*[:：]\s*(\S+)\s*$/.exec(line);
    const title = /^-\s*題名\s*[:：]\s*(.+?)\s*$/.exec(line);
    if (reference) current.reference = reference[1];
    else if (range) current.range = range[1];
    else if (kind) current.kind = kind[1];
    else if (title) current.title = title[1];
    else current.lines.push(line);
  }
  return entries.map(({ lines, ...entry }) => ({ ...entry, brief: lines.join('\n').replace(/<!--[\s\S]*?-->/g, '').trim().replace(/\s*\n\s*/g, '') }));
}

export const SHEET_LABELS = 'docs/agent-work/character-sheet-labels.json';

// Keep every character and enemy master on the locked style and, for a character, on its
// canonical design sheet 01 (GAME_DESIGN_INVENTORY.md). Returns why a brief may not be
// approved, or null. Checked on the brief as written, before a large reference is shrunk.
export function briefConsistencyError(brief, labels) {
  const where = `${brief.id} ${brief.version}`;
  if (brief.kind !== MASTER_TYPE || !/^(char|enemy)-/.test(brief.id)) return null;
  if (!labels?.styleAnchor || !labels?.canonicalSheet01) return `${where}: ${SHEET_LABELS} has no styleAnchor or canonicalSheet01.`;
  // In-game sprites are 3 heads tall (Human 2026-12-13); only the design sheets keep the undeformed style.
  const game = /^char-([a-z]+)-game-/.exec(brief.id)?.[1];
  if (game) {
    if (!labels.gameStyleAnchor || !brief.brief.includes(labels.gameStyleAnchor)) return `${where}: a game sprite brief must name the game style (${labels.gameStyleAnchor}).`;
    const sheet = labels.canonicalSheet01[game];
    if (!sheet) return `${where}: ${game} has no canonical design sheet 01 yet; make sheet 01 first.`;
    // The first frame follows one picture with the style sample (the current in-game Yui) beside
    // sheet 01 of the person (compose-game-style-reference.lua); sheet 01 alone lost the cute look
    // (Human 2026-12-14). Later frames may follow that person's own game frames.
    const sample = `docs/agent-work/refs/yorunoshirube-char-${game}-game-reference.png`;
    const yuiRecord = game === 'yui' && brief.reference === sheet; // Yui v01, made before the sample was decided
    if (!yuiRecord && brief.reference !== sample && !brief.reference?.startsWith(`docs/agent-work/originals/yorunoshirube-char-${game}-game-`)) {
      return `${where}: attach the game reference (${sample}) or a game frame of ${game}.`;
    }
    return null;
  }
  if (!brief.brief.includes(labels.styleAnchor)) return `${where}: the brief must name the locked style (${labels.styleAnchor}).`;
  if (brief.brief.includes('デフォルメ')) return `${where}: the locked style is not deformed (Human 2026-12-08).`;
  const person = /^char-([a-z]+)-/.exec(brief.id)?.[1];
  if (!person || /^char-[a-z]+-design-sheet-01-/.test(brief.id)) return null;
  const canonical = labels.canonicalSheet01[person];
  if (!canonical) return `${where}: ${person} has no canonical design sheet 01 yet; make sheet 01 first.`;
  if (brief.reference !== canonical) return `${where}: attach the canonical design sheet 01 (${canonical}).`;
  return null;
}

export function rangeToPatch(range, sizePx) {
  if (range === undefined) return null;
  if (range === '全体') {
    const [width, height] = sizePx ?? [];
    if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height)) throw new Error('全体 needs the deliverable size.');
    return { x: 0, y: 0, width, height, featherPx: 0, cropToAspect: true, basis: `${width}×${height}の画面全体を置き換える。原本の縦横比が違う場合は中央を切り出してから縮小する。` };
  }
  const numbers = range.split(/\s*[,，]\s*/).map(Number);
  if (numbers.length !== 4 || !numbers.every(n => Number.isSafeInteger(n) && n >= 0) || !numbers[2] || !numbers[3]) {
    throw new Error(`範囲 must be 全体 or x,y,width,height: ${range}`);
  }
  const [x, y, width, height] = numbers;
  return { x, y, width, height, basis: `${x},${y}から幅${width}×高さ${height}の範囲に合成する。` };
}

// The first brief newer than its asset's current approved version. One version at a
// time: while any listed asset's current version is unfinished (neither processed nor
// recorded as no image), nothing else is approved, a new master row included.
export function nextBrief(briefs, queue) {
  const current = id => {
    const row = queue?.assets?.find(asset => asset.id === id);
    const run = row?.progress?.approvedRun;
    if (![...PATCH_TYPES, MASTER_TYPE].includes(row?.type) || !run) return { row };
    const candidate = row.progress[`candidate${run.version.toUpperCase()}`];
    return { row, run, finished: candidate?.status === 'no-image' || candidate?.processing?.pngSha256 !== undefined };
  };
  for (const brief of briefs) {
    const { row, run, finished } = current(brief.id);
    if (run && !finished) {
      const newer = briefs.find(other => other.id === brief.id && versionNumber(other.version) > versionNumber(run.version));
      return { waiting: newer ?? { id: brief.id, version: run.version }, row };
    }
  }
  for (const brief of briefs) {
    const { row, run } = current(brief.id);
    // A master row is created by its first brief.
    if (!row && brief.kind === MASTER_TYPE) return { brief, row: null };
    // A part row from before the brief queue (no approved run yet) starts with a brief that names its range.
    if (!run && PATCH_TYPES.includes(row?.type) && brief.range !== undefined) return { brief, row };
    if (!run || versionNumber(brief.version) <= versionNumber(run.version)) continue;
    return { brief, row };
  }
  return null;
}

// Rewrite only the asset's generate text, queue state and approvedRun block, as text,
// so the rest of the work table keeps its formatting.
export function applyBrief(text, brief, row, { referenceSha256, date }) {
  if (!brief.brief) throw new Error(`${brief.id} ${brief.version}: the brief is empty.`);
  if (brief.brief.length > BRIEF_MAX) throw new Error(`${brief.id} ${brief.version}: the brief is longer than ${BRIEF_MAX} characters.`);
  if (!row) return addMasterRow(text, brief, { referenceSha256, date });
  const previous = row.progress.approvedRun;
  const approvedRun = row.type === MASTER_TYPE
    ? masterNextRun(brief, previous, { referenceSha256, date })
    : patchRun(brief, row, previous, { referenceSha256, date });
  return replaceApprovedRun(text, brief, row, previous, approvedRun);
}

// The next version of a master original: kept as is, so no patch.
function masterNextRun(brief, previous, { referenceSha256, date }) {
  if (!previous) throw new Error(`${brief.id} ${brief.version}: a master row without an approved run cannot take a new version.`);
  return masterRun(brief, { referenceSha256, date });
}

// A part row's run: the brief's range (or the previous run's), finished by the row's dot standard.
function patchRun(brief, row, previous, { referenceSha256, date }) {
  let patch = rangeToPatch(brief.range, row.deliverables?.[0]?.sizePx) ?? previous?.patch;
  if (!patch) throw new Error(`${brief.id} ${brief.version}: the first brief of a row needs 範囲.`);
  // A transparent sheet cell is replaced outright.
  if (row.deliverables?.[0]?.alpha === 'required' && brief.range !== undefined) {
    patch = { ...patch, featherPx: 0, cropToAspect: true };
  }
  // The row's measured dot standard (grid and alpha edges of the current production image)
  // decides how the candidate is finished, so a replaced part matches the rest.
  const dot = row.dotStandard;
  if (dot) {
    const { alphaThreshold, alphaFloor, pixelScale, fitSubject, maxColors, ...rest } = patch;
    patch = { ...rest,
      ...(dot.fitSubject && { fitSubject: dot.fitSubject }),
      ...(dot.pixelScale > 1 && { pixelScale: dot.pixelScale }),
      ...(dot.alphaFloor !== undefined && { alphaFloor: dot.alphaFloor }),
      ...(dot.alphaThreshold !== undefined && { alphaThreshold: dot.alphaThreshold }),
      ...(dot.maxColors !== undefined && { maxColors: dot.maxColors }) };
  } else if (row.deliverables?.[0]?.alpha === 'required' && patch.alphaThreshold === undefined && patch.alphaFloor === undefined) {
    patch = { ...patch, alphaThreshold: 128 };
  }
  return {
    version: brief.version,
    count: 1,
    driveFileName: `yorunoshirube-${brief.id}-${brief.version}.png`,
    scope: `${date} ${BRIEFS} の指示（Human が記入）から自動で承認。一度だけ生成し、採用は外部QA後に Human が判断する。`,
    ...(brief.reference && { referenceImage: { path: brief.reference, sha256: referenceSha256, delivery: 'Chrome拡張がGitHubから取得しSHA-256一致を確認して投稿に添付する。ChatGPTにGitHubの画像を開かせない。' } }),
    patch,
    retry: '画像が出た場合は元チャットで保存のみ確認し、保存できない場合も同じ版を再生成しない。',
  };
}

// Rewrite the row's generate, queue state and approvedRun as text.
function replaceApprovedRun(text, brief, row, previous, approvedRun) {
  const rowStart = text.indexOf(`      "id": ${JSON.stringify(brief.id)},`);
  const rowEnd = text.indexOf('\n    }', rowStart);
  if (rowStart === -1 || rowEnd === -1 || text.indexOf(`      "id": ${JSON.stringify(brief.id)},`, rowStart + 1) !== -1) {
    throw new Error(`Cannot locate the unique work-table row ${brief.id}.`);
  }
  let rowText = text.slice(rowStart, rowEnd);
  const replaceOnce = (pattern, replacement, label) => {
    const matches = rowText.match(new RegExp(pattern.source, 'gm'));
    if (matches?.length !== 1) throw new Error(`Cannot locate ${label} of ${brief.id}.`);
    rowText = rowText.replace(pattern, replacement);
  };
  replaceOnce(/^      "generate": ".*",$/m, `      "generate": ${JSON.stringify(brief.brief)},`, 'generate');
  replaceOnce(/^      "queueStatus": "[a-z-]+",$/m, '      "queueStatus": "revise",', 'queueStatus');
  replaceOnce(/^        "state": "[a-z-]+",$/m, '        "state": "revise",', 'progress.state');
  const block = '        "approvedRun": ' + JSON.stringify(approvedRun, null, 2).replaceAll('\n', '\n        ');
  if (previous) {
    const runStart = rowText.indexOf('        "approvedRun": {');
    const runEnd = rowText.indexOf('\n        }', runStart);
    if (runStart === -1 || runEnd === -1 || rowText.indexOf('        "approvedRun": {', runStart + 1) !== -1) {
      throw new Error(`Cannot locate approvedRun of ${brief.id}.`);
    }
    rowText = rowText.slice(0, runStart) + block + rowText.slice(runEnd + '\n        }'.length);
  } else {
    // First brief of an older row: open the approved run at the top of progress, and mark the
    // row as approved for one candidate per version, as the extension requires.
    replaceOnce(/^      "progress": \{\n/m, `      "progress": {\n${block},\n`, 'progress');
    if (row.activation === undefined) {
      replaceOnce(/^      "queueStatus": "revise",$/m, '      "queueStatus": "revise",\n      "activation": "human-approved-single-candidate",', 'queueStatus');
    }
  }
  const next = text.slice(0, rowStart) + rowText + text.slice(rowEnd);

  // Nothing but this row's generate, queueStatus, progress.state and approvedRun (and, on a
  // first brief, its activation) may change.
  const before = JSON.parse(text);
  const after = JSON.parse(next);
  const strip = table => JSON.stringify({ ...table, assets: table.assets.map(asset => {
    if (asset.id !== brief.id) return asset;
    const { generate, queueStatus, progress, activation, ...rest } = asset;
    const { state, approvedRun: run, ...otherProgress } = progress ?? {};
    return { ...rest, ...(previous && { activation }), progress: otherProgress };
  }) });
  if (strip(before) !== strip(after)) throw new Error('The work-table rewrite changed more than the approved run.');
  const written = after.assets.find(asset => asset.id === brief.id);
  if (JSON.stringify(written.progress.approvedRun) !== JSON.stringify(approvedRun) || written.generate !== brief.brief ||
      (!previous && written.activation !== (row.activation ?? 'human-approved-single-candidate'))) {
    throw new Error('The work-table rewrite did not produce the approved run.');
  }
  return next;
}

const referenceImage = (brief, referenceSha256) => brief.reference && { referenceImage: { path: brief.reference, sha256: referenceSha256, delivery: 'Chrome拡張がGitHubから取得しSHA-256一致を確認して投稿に添付する。ChatGPTにGitHubの画像を開かせない。' } };

// The approved run of a master original, kept as is (no patch).
const masterRun = (brief, { referenceSha256, date }) => ({
  version: brief.version,
  count: 1,
  driveFileName: `yorunoshirube-${brief.id}-${brief.version}.png`,
  scope: `${date} ${BRIEFS} の指示（Claude がレビューして記入、Human が一括採用を決定）から自動で承認。一度だけ生成する。`,
  ...referenceImage(brief, referenceSha256),
  retry: '画像が出た場合は元チャットで保存のみ確認し、保存できない場合も同じ版を再生成しない。',
});

// Append a new master row (first version) at the end of the work table's assets.
function addMasterRow(text, brief, { referenceSha256, date }) {
  if (brief.kind !== MASTER_TYPE || !/^[a-z0-9-]+$/.test(brief.id)) throw new Error(`${brief.id}: a new row needs 種類: master and a lowercase id.`);
  const row = {
    id: brief.id,
    type: MASTER_TYPE,
    title: brief.title ?? brief.id,
    generate: brief.brief,
    finish: '生成した原本をそのまま保存する。縮小・合成・透過の加工はしない。',
    queueStatus: 'revise',
    activation: 'human-approved-single-candidate',
    progress: {
      state: 'revise',
      approvedRun: masterRun(brief, { referenceSha256, date }),
    },
  };
  const end = text.indexOf('\n  ],\n  "commonChecks"');
  if (end === -1 || text.indexOf(`"id": ${JSON.stringify(brief.id)},`) !== -1) throw new Error(`Cannot append the row ${brief.id}.`);
  const block = ',\n    ' + JSON.stringify(row, null, 2).replaceAll('\n', '\n    ');
  const next = text.slice(0, end) + block + text.slice(end);
  const before = JSON.parse(text);
  const after = JSON.parse(next);
  if (JSON.stringify({ ...after, assets: after.assets.slice(0, -1) }) !== JSON.stringify(before) ||
      JSON.stringify(after.assets.at(-1)) !== JSON.stringify(row)) {
    throw new Error('Appending the row changed more than the new row.');
  }
  return next;
}

// Record a master original kept as is: candidate<V> with storage and a minimal processing
// record, inserted just before the row's approvedRun.
export function recordStoredOriginal(text, id, version, { path, sha256, sizeBytes, width, height }) {
  const key = `candidate${version.toUpperCase()}`;
  const candidate = {
    version,
    storage: { status: 'verified', provider: 'git', candidateKey: path.split('/').pop(), path, sizeBytes, sha256 },
    processing: { status: 'stored-original', sizePx: [width, height], pngSha256: sha256 },
  };
  const rowStart = text.indexOf(`      "id": ${JSON.stringify(id)},`);
  const rowEnd = text.indexOf('\n    }', rowStart);
  const runStart = text.indexOf('        "approvedRun": {', rowStart);
  if (rowStart === -1 || runStart === -1 || runStart > rowEnd || text.slice(rowStart, rowEnd).includes(`"${key}":`)) {
    throw new Error(`Cannot place ${key} in the row ${id}.`);
  }
  const block = `        "${key}": ` + JSON.stringify(candidate, null, 2).replaceAll('\n', '\n        ') + ',\n';
  const next = text.slice(0, runStart) + block + text.slice(runStart);
  const row = JSON.parse(next).assets.find(asset => asset.id === id);
  if (JSON.stringify(row.progress[key]) !== JSON.stringify(candidate) || row.progress.approvedRun.version !== version) {
    throw new Error('The stored-original record did not land in the expected row.');
  }
  return next;
}
