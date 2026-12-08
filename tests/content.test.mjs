// 內容一致性：影片卡、操作說明截圖、施工中字樣（#0284 恢復 TDR 與功能總覽後加入）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const json = (p) => JSON.parse(read(p));
const videos = json('src/data/videos.json');
const policy = json('guard/policy.json');
const manualImages = json('src/data/manual-images.json');
const manual = read('src/content/docs/tools/pcb-si/manual.mdx');
const base = '/automation-tools-site';

test('every video has a thumbnail file listed in the image policy', () => {
  for (const v of videos) {
    const path = `public/video-thumbs/${v.youtubeId}.webp`;
    assert.ok(existsSync(new URL(path, root)), `missing ${path}`);
    assert.ok(policy.approvedImages.includes(`${base}/video-thumbs/${v.youtubeId}.webp`), `policy lacks ${v.youtubeId}`);
  }
});

// 本次恢復後不應留下施工中影片；日後要再下架，連同這條測試一起改。
test('no video is still marked under construction', () => {
  assert.deepEqual(videos.filter((v) => v.construction).map((v) => v.label), []);
});

test('tool-guide list carries the overview, TDR and eye-diagram videos', () => {
  const guide = (ep) => videos.find((v) => v.tool === 'pcb-si' && v.series === 'tool-guide' && v.episode === ep);
  assert.equal(guide(0)?.youtubeId, '1V3cFN6bOoE');
  assert.equal(guide(23)?.youtubeId, 'GtbciwpU_KQ');
  assert.equal(guide(24)?.youtubeId, 'xgZeK0-bo_4');
  assert.equal(guide(24)?.titleZh, 'IBIS 眼圖與自訂眼罩');
});

test('pages and components no longer say under construction', () => {
  for (const p of [
    'src/content/docs/index.mdx',
    'src/content/docs/tools/pcb-si/index.mdx',
    'src/content/docs/tools/pcb-si/manual.mdx',
    'src/content/docs/tools/pcb-si/videos.mdx',
    'src/components/FeatureTable.astro',
    'src/components/TaskLinks.astro',
  ]) {
    assert.doesNotMatch(read(p), /施工中|under construction/i, p);
  }
});

test('manual screenshots exist, have dimensions and are approved', () => {
  for (const [, file] of manual.matchAll(/<ManualShot file="([^"]+)"/g)) {
    assert.ok(manualImages[file], `manual-images.json lacks ${file}`);
    assert.ok(existsSync(new URL(`public/manual/pcb-si/${file}`, root)), `missing image ${file}`);
    assert.ok(policy.approvedImages.includes(`${base}/manual/pcb-si/${file}`), `policy lacks ${file}`);
  }
});

test('TDR section uses v1.1.1 results and links its video', () => {
  const s = manual.split('## 11. TDR')[1]?.split('\n## ')[0] ?? '';
  assert.match(s, /<ManualShot file="v111-e23-tdr-result\.webp"/);
  assert.match(s, /<VideoLink ep="EP23" \/>/);
  assert.match(s, /187\.8 mm/);
  // v1.0.4 讀值、B 法與介電常數欄已在 v1.1.0 移除（#0269／EP23 v04 禁用清單）。
  assert.doesNotMatch(s, /70\.27|75\.32|B 法|method B|介電常數|dielectric constant/i);
});

// Agent 模式介紹頁：只自用、未開放於試用版（Jeff 2026-11-18／2026-12-08 決定）；只寫產品支援的 Claude Code 與 Codex。
const agentPath = 'src/content/docs/tools/pcb-si/agent-mode.mdx';

test('agent mode page states Beta, not in the trial, and how to ask', () => {
  assert.ok(existsSync(new URL(agentPath, root)), `missing ${agentPath}`);
  const page = read(agentPath);
  assert.match(page, /Beta/);
  assert.match(page, /目前未開放於試用版/);
  assert.match(page, /not included in the trial/i);
  assert.match(page, /有需求請聯絡/);
  assert.match(page, /<Link to="\/tools\/pcb-si\/support\/"/);
  // 產品只產生 Claude Code 與 Codex 的設定；不得寫成已可下載使用。
  assert.doesNotMatch(page, /Claude Desktop/);
  assert.doesNotMatch(page, /<GetTool|立即下載|download now/i);
});

test('agent mode screenshots exist, have dimensions and are approved', () => {
  const page = read(agentPath);
  const files = [...page.matchAll(/<ManualShot file="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(files.length >= 4, 'expected at least four screenshots');
  for (const file of files) {
    assert.ok(manualImages[file], `manual-images.json lacks ${file}`);
    assert.ok(existsSync(new URL(`public/manual/pcb-si/${file}`, root)), `missing image ${file}`);
    assert.ok(policy.approvedImages.includes(`${base}/manual/pcb-si/${file}`), `policy lacks ${file}`);
  }
});

test('sidebar links the agent mode page', () => {
  assert.match(read('astro.config.mjs'), /link: '\/tools\/pcb-si\/agent-mode\/'/);
});
