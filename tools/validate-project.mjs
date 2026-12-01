import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { CONFIG } from '../src/config.js';
import { LEVELS, LEVEL_BY_ID } from '../src/levels/index.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];
const notes = [];
const fail = (message) => errors.push(message);
const ok = (message) => notes.push(message);
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const exists = (p) => fs.existsSync(path.join(ROOT, p));
const walk = (dir) => fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((entry) => {
  const rel = path.posix.join(dir, entry.name);
  return entry.isDirectory() ? walk(rel) : [rel];
});

const jsFiles = walk('src').filter((p) => p.endsWith('.js'));
for (const file of jsFiles) {
  const result = spawnSync(process.execPath, ['--check', path.join(ROOT, file)], { encoding: 'utf8' });
  if (result.status !== 0) fail(`Syntax check failed: ${file}\n${result.stderr || result.stdout}`);
}
ok(`${jsFiles.length} JavaScript modules pass syntax checks`);

function declaredExports(text) {
  const names = new Set();
  for (const match of text.matchAll(/\bexport\s+(?:async\s+)?(?:const|let|var|function|class)\s+([A-Za-z_$][\w$]*)/g)) names.add(match[1]);
  for (const match of text.matchAll(/\bexport\s*\{([^}]+)\}/g)) {
    for (const item of match[1].split(',')) {
      const parts = item.trim().split(/\s+as\s+/);
      if (parts[0]) names.add((parts[1] || parts[0]).trim());
    }
  }
  if (/\bexport\s+default\b/.test(text)) names.add('default');
  return names;
}

for (const file of jsFiles) {
  const text = read(file);
  const importRe = /\bimport\s+(?:([\s\S]*?)\s+from\s+)?['"]([^'"]+)['"];?/g;
  for (const match of text.matchAll(importRe)) {
    const clause = (match[1] || '').trim();
    const spec = match[2];
    if (!spec.startsWith('.')) continue;
    const target = path.posix.normalize(path.posix.join(path.posix.dirname(file), spec));
    if (!exists(target)) {
      fail(`Unresolved local import in ${file}: ${spec}`);
      continue;
    }
    const targetText = read(target);
    const exports = declaredExports(targetText);
    const named = clause.match(/\{([^}]+)\}/);
    if (named) {
      for (const token of named[1].split(',')) {
        const sourceName = token.trim().split(/\s+as\s+/)[0].trim();
        if (sourceName && !exports.has(sourceName)) fail(`Missing named export "${sourceName}" from ${spec} imported by ${file}`);
      }
    }
    if (/^\s*[^,{]+,/.test(clause) || (clause && !clause.startsWith('{') && !clause.startsWith('*'))) {
      if (!exports.has('default')) fail(`Missing default export from ${spec} imported by ${file}`);
    }
  }
}
ok('Relative imports resolve and named exports are present');

const assetSource = read('src/core/assets.js');
const textureSource = assetSource.split('export const MODEL_MANIFEST')[0];
const textureRecords = [...textureSource.matchAll(/^\s{2}([a-z0-9_]+):\s*\{\s*\n\s*file:\s*'([^']+)'/gm)];
const textureKeys = new Set(textureRecords.map((m) => m[1]));
if (textureKeys.size !== 18) fail(`Expected 18 texture manifest entries; found ${textureKeys.size}`);
for (const [, key, file] of textureRecords) {
  const full = `assets/textures/${file}`;
  if (!exists(full)) fail(`Texture file missing: ${full}`);
  else {
    const buf = fs.readFileSync(path.join(ROOT, full));
    if (buf.length < 24 || buf.toString('hex', 0, 8) !== '89504e470d0a1a0a') fail(`Invalid PNG: ${full}`);
    else {
      const width = buf.readUInt32BE(16); const height = buf.readUInt32BE(20);
      if (width > 1024 || height > 1024) fail(`Texture exceeds 1024px: ${full} (${width}x${height})`);
    }
  }
}
const usedTextureKeys = new Set();
for (const file of jsFiles) {
  const text = read(file);
  for (const match of text.matchAll(/(?:getTexture|getSurfaceMaterial)\(\s*['"]([a-z0-9_]+)['"]|(?:texture|floorTexture|wallTexture|ceilingTexture)\s*:\s*['"]([a-z0-9_]+)['"]/g)) {
    const key = match[1] || match[2];
    if (key) usedTextureKeys.add(key);
  }
}
for (const key of usedTextureKeys) if (!textureKeys.has(key)) fail(`Unknown texture key used: ${key}`);
ok(`${textureKeys.size} bundled texture files verified; all literal texture references are declared`);

const audioSource = read('src/core/audio.js');
const audioBlock = audioSource.split('export class AudioManager')[0];
const audioRecords = [...audioBlock.matchAll(/^\s{2}([a-z0-9_]+):\s*\{\s*file:\s*'([^']+)'/gm)];
const audioKeys = new Set(audioRecords.map((m) => m[1]));
if (audioKeys.size !== 24) fail(`Expected 24 sound entries; found ${audioKeys.size}`);
for (const [, key, file] of audioRecords) {
  const full = `assets/sounds/${file}`;
  if (!exists(full)) fail(`Sound file missing: ${full}`);
  else if (fs.statSync(path.join(ROOT, full)).size < 1000) fail(`Sound file unexpectedly small: ${full}`);
}
const usedAudioKeys = new Set();
for (const file of jsFiles) {
  const text = read(file);
  for (const match of text.matchAll(/(?:audio\.)?play\(\s*['"]([a-z0-9_]+)['"]|setAmbience\(\s*['"]([a-z0-9_]+)['"]|setAlarm\(\s*['"]([a-z0-9_]+)['"]/g)) {
    for (const value of match.slice(1)) if (value) usedAudioKeys.add(value);
  }
}
for (const key of usedAudioKeys) if (!audioKeys.has(key)) fail(`Unknown sound key used: ${key}`);
ok(`${audioKeys.size} sound files verified; literal sound references are declared`);

const dialogueSource = read('src/story/dialogue.js');
const dialogueBlock = dialogueSource.split('export class DialogueManager')[0];
const dialogueKeys = new Set([...dialogueBlock.matchAll(/^\s{2}([a-z0-9_]+):\s*\[/gm)].map((m) => m[1]));
const usedDialogueKeys = new Set();
for (const file of jsFiles) {
  const text = read(file);
  for (const match of text.matchAll(/(?:playKey\(\s*|introDialogue\s*:\s*|dialogueKey\s*:\s*)['"]([a-z0-9_]+)['"]/g)) usedDialogueKeys.add(match[1]);
}
for (const key of usedDialogueKeys) if (!dialogueKeys.has(key)) fail(`Unknown dialogue key used: ${key}`);
ok(`${dialogueKeys.size} dialogue scripts declared; literal references resolve`);

const configPaths = new Set();
for (const file of jsFiles) for (const match of read(file).matchAll(/\bCONFIG((?:\.[A-Za-z_$][\w$]*)+)/g)) configPaths.add(match[1].slice(1));
for (const dotted of configPaths) {
  let value = CONFIG;
  for (const part of dotted.split('.')) {
    if (value == null) { fail(`Unknown CONFIG path: CONFIG.${dotted}`); break; }
    if (typeof value !== 'object' && typeof value !== 'function') break;
    if (!(part in value)) { fail(`Unknown CONFIG path: CONFIG.${dotted}`); break; }
    value = value[part];
  }
}
ok(`${configPaths.size} CONFIG paths resolve`);

if (LEVELS.length !== 17) fail(`Expected 17 ordered levels; found ${LEVELS.length}`);
if (LEVELS[0]?.id !== 'lobby' || LEVELS.at(-1)?.id !== 'ending') fail('Campaign must start at lobby and finish at ending');
const ids = new Set(LEVELS.map((level) => level.id));
if (ids.size !== LEVELS.length) fail('Campaign contains duplicate level IDs');
for (let i = 0; i < LEVELS.length; i++) {
  const level = LEVELS[i];
  if (!Array.isArray(level.spawn?.pos) || level.spawn.pos.length !== 3 || !level.spawn.pos.every(Number.isFinite)) fail(`Invalid spawn in ${level.id}`);
  if (i > 0 && i < LEVELS.length - 1) {
    if (!level.exit?.nextLevelId) fail(`Missing exit chain in ${level.id}`);
    else if (level.exit.nextLevelId !== LEVELS[i + 1].id) fail(`Exit from ${level.id} should lead to ${LEVELS[i + 1].id}, found ${level.exit.nextLevelId}`);
  }
  if (level.exit && !LEVEL_BY_ID.has(level.exit.nextLevelId)) fail(`Unknown nextLevelId in ${level.id}: ${level.exit.nextLevelId}`);
  const buttonIds = new Set((level.buttons || []).map((x) => x.id));
  const receiverIds = new Set((level.lasers?.receivers || []).map((x) => x.id));
  const validSignals = new Set([...buttonIds, ...receiverIds, 'boss_defeated']);
  for (const d of level.doors || []) for (const signal of d.linkedInputs || []) if (!validSignals.has(signal)) fail(`Door ${d.id} in ${level.id} links to missing signal ${signal}`);
  for (const p of level.platforms || []) for (const signal of p.linkedInputs || []) if (!validSignals.has(signal)) fail(`Platform ${p.id} in ${level.id} links to missing signal ${signal}`);
  for (const block of level.geometry || []) {
    if (!Array.isArray(block.pos) || block.pos.length !== 3 || !block.pos.every(Number.isFinite)) fail(`Invalid geometry position in ${level.id}`);
    if (!Array.isArray(block.size) || block.size.length !== 3 || !block.size.every((n) => Number.isFinite(n) && n > 0)) fail(`Invalid geometry size in ${level.id}`);
  }
}
ok('17 campaign areas have valid spawns, sequential exits and linked puzzle signals');

const html = read('index.html');
const localPaths = [...html.matchAll(/(?:src|href)=["']([^"']+)["']/g)].map((m) => m[1]).filter((p) => !/^(?:https?:|data:|#)/i.test(p));
for (const p of localPaths) {
  if (p.startsWith('/') || p.split('/').some((part) => part === '..')) fail(`Local HTML path must stay relative: ${p}`);
  if (p !== p.toLowerCase()) fail(`Local HTML path must be lowercase: ${p}`);
  if (!exists(p.replace(/^\.\//, ''))) fail(`HTML references missing file: ${p}`);
}
for (const version of ['three@0.164.1', '@dimforge/rapier3d-compat@0.12.0', 'lil-gui@0.19.2']) if (!html.includes(version)) fail(`Missing pinned import-map package ${version}`);
if (!html.includes('three/addons/')) fail('Missing Three.js addons import-map entry');
ok('HTML paths and pinned import map verified');

for (const fontPath of ['assets/fonts/noto-mono-regular.woff2', 'assets/fonts/ofl-1.1.txt']) if (!exists(fontPath)) fail(`Font/license file missing: ${fontPath}`);
for (const optionalModel of ['assets/playermodel.glb', 'assets/portalgun.glb']) if (!exists(optionalModel)) notes.push(`Optional model not bundled (procedural fallback available): ${optionalModel}`);

if (errors.length) {
  console.error(`\nPortalLab validation failed (${errors.length} issue${errors.length === 1 ? '' : 's'}):`);
  for (const error of errors) console.error(`- ${error}`);
  process.exitCode = 1;
} else {
  console.log('PortalLab validation passed.');
}
for (const note of notes) console.log(`- ${note}`);
