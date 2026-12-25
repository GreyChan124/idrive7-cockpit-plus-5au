'use strict';
/**
 * sync_readme_features.js — keep the README "功能列表 / Feature list" section in sync with each release.
 *
 * Usage:
 *   node release/sync_readme_features.js --version 0.10.11 [--notes docs/releases/v0.10.11.md]
 *
 * Source of the feature bullets:
 *   1. docs/releases/v<version>.md (bilingual: "## 中文" / "## English" sections), when present.
 *   2. Otherwise the tagged commit message (first line + body bullets).
 *
 * README updates are idempotent: an existing "### v<version>" block is replaced in place,
 * otherwise the new release is inserted at the top, so the newest release always shows first.
 * Strict Node 8.16.2 (ES2017) compatible, zero dependencies.
 */

const fs = require('fs');
const path = require('path');
const childProcess = require('child_process');

const START_MARK = '<!-- FEATURE_LIST_START -->';
const END_MARK = '<!-- FEATURE_LIST_END -->';

function parseArgs(argv) {
    const out = {};
    for (let i = 0; i < argv.length; i++) {
        const a = argv[i];
        if (a === '--version') out.version = argv[++i];
        else if (a === '--notes') out.notes = argv[++i];
        else if (a === '--root') out.root = argv[++i];
    }
    return out;
}

function pickSection(md, lang) {
    let s = String(md || '').replace(/\r\n/g, '\n');
    s = s.replace(/^# .*\n+/, '');
    if (lang === 'zh') {
        const m = s.match(/##\s*中文\s*\n([\s\S]*?)(?=\n##\s*English\b|$)/);
        if (m) s = m[1];
    } else {
        const m = s.match(/##\s*English\s*\n([\s\S]*)$/);
        if (m) s = m[1];
    }
    return s;
}

// Keep the bullet list (feature list) from a release-notes section; drop prose headings/paragraphs.
function extractBullets(section) {
    const lines = String(section || '').split('\n');
    const kept = [];
    let inBullet = false;
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (inBullet && /^\s{2,}[-*]\s+/.test(line)) {
            kept.push(line); // nested sub-bullet of the previous bullet, keep indentation
        } else if (/^\s{0,3}[-*]\s+/.test(line)) {
            inBullet = true;
            kept.push(line.replace(/^\s{0,3}[-*]\s+/, '- '));
        } else if (inBullet && /^\s{2,}\S/.test(line)) {
            kept.push(line); // indented continuation of the previous bullet
        } else if (!line.trim()) {
            if (inBullet) kept.push('');
        } else {
            inBullet = false;
        }
    }
    // Collapse blank runs and trim leading/trailing blanks.
    const out = [];
    for (let i = 0; i < kept.length; i++) {
        if (!kept[i] && (!out.length || !out[out.length - 1])) continue;
        out.push(kept[i]);
    }
    while (out.length && !out[out.length - 1]) out.pop();
    return out.join('\n');
}

function bulletsFromCommitMessage(root) {
    let raw = '';
    try {
        raw = childProcess.execSync('git log -1 --format=%B', { cwd: root, encoding: 'utf8' });
    } catch (e) { /* not a git checkout */ }
    const lines = String(raw || '').replace(/\r\n/g, '\n').split('\n').map((l) => l.trim()).filter(Boolean);
    if (!lines.length) return '- Release update.';
    const subject = lines[0];
    const bullets = ['- **' + subject + '**'];
    for (let i = 1; i < lines.length; i++) {
        const l = lines[i];
        if (/^(Co-Authored-By:|Signed-off-by:)/i.test(l)) continue;
        const clean = l.replace(/^[-*]\s*/, '');
        if (clean) bullets.push('- ' + clean);
    }
    return bullets.join('\n');
}

function readNotes(root, notesRel) {
    if (!notesRel) return null;
    const p = path.isAbsolute(notesRel) ? notesRel : path.join(root, notesRel);
    if (!fs.existsSync(p)) return null;
    return fs.readFileSync(p, 'utf8');
}

function upsertReadme(readmePath, version, bullets) {
    if (!fs.existsSync(readmePath)) return false;
    let s = fs.readFileSync(readmePath, 'utf8');
    const si = s.indexOf(START_MARK);
    const ei = s.indexOf(END_MARK);
    if (si < 0 || ei < 0 || ei < si) {
        throw new Error(path.basename(readmePath) + ': missing ' + START_MARK + ' / ' + END_MARK + ' markers');
    }
    const before = s.slice(0, si + START_MARK.length);
    const inner = s.slice(si + START_MARK.length, ei);
    const after = s.slice(ei);

    // Split the marker block into "### v..." release blocks.
    const parts = inner.split(/(?=^### v)/m);
    const heading = '### v' + version;
    const kept = [];
    for (let i = 0; i < parts.length; i++) {
        const part = parts[i];
        if (!part.trim()) continue;
        if (part.indexOf(heading + '\n') === 0 || part.indexOf(heading + ' ') === 0 || part.trim() === heading) continue;
        kept.push(part.trim());
    }
    const block = heading + '\n\n' + bullets.trim();
    const merged = [block].concat(kept).join('\n\n');
    const next = before + '\n' + merged + '\n' + after;
    if (next === s) return false;
    fs.writeFileSync(readmePath, next, 'utf8');
    return true;
}

function main() {
    const args = parseArgs(process.argv.slice(2));
    const root = args.root ? path.resolve(args.root) : path.resolve(__dirname, '..');
    const version = String(args.version || '').replace(/^v/, '');
    if (!version) {
        console.error('sync_readme_features: --version <x.y.z> is required');
        process.exit(2);
    }
    const notes = readNotes(root, args.notes);
    let zhBullets = '';
    let enBullets = '';
    if (notes) {
        zhBullets = extractBullets(pickSection(notes, 'zh'));
        enBullets = extractBullets(pickSection(notes, 'en'));
    }
    if (!zhBullets) zhBullets = bulletsFromCommitMessage(root);
    if (!enBullets) enBullets = zhBullets;

    const changedZh = upsertReadme(path.join(root, 'README.md'), version, zhBullets);
    const changedEn = upsertReadme(path.join(root, 'README_EN.md'), version, enBullets);
    console.log('sync_readme_features: v' + version + ' -> README.md ' + (changedZh ? 'updated' : 'unchanged') +
        ', README_EN.md ' + (changedEn ? 'updated' : 'unchanged'));
}

if (require.main === module) main();

module.exports = { extractBullets, pickSection, bulletsFromCommitMessage, upsertReadme, START_MARK, END_MARK };
