import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { checkDirectory } from './checker.js';

async function fixture(t, files) {
  const root = await mkdtemp(path.join(tmpdir(), 'markdown-links-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  for (const [name, content] of Object.entries(files)) {
    await mkdir(path.dirname(path.join(root, name)), { recursive: true });
    await writeFile(path.join(root, name), content);
  }
  return root;
}

test('resolves nested, root-relative, encoded and image paths', async t => {
  const root = await fixture(t, {
    'docs/readme.md': '[home](/README.md#start)\n[space](<../a b.txt>)\n![image](../image.svg)',
    'README.md': '# Start', 'a b.txt': 'hello', 'image.svg': '<svg/>',
  });
  assert.deepEqual(await checkDirectory(root), { files: 2, checked: 3, problems: [] });
});

test('reports missing files and malformed encoding with source lines', async t => {
  const root = await fixture(t, { 'README.md': '# Title\n\n[bad](missing.md)\n[encoding](%ZZ)' });
  const result = await checkDirectory(root);
  assert.equal(result.problems.length, 2);
  assert.equal(result.problems[0].line, 3);
  assert.equal(result.problems[1].reason, 'Invalid URL encoding');
});

test('skips remote links, anchors, inline code, fenced code and dependencies', async t => {
  const root = await fixture(t, {
    'README.md': '[web](https://example.com) [mail](mailto:a@example.com) [section](#title)\n`[code](missing)`\n```md\n[example](missing)\n```\n',
    'node_modules/package/README.md': '[ignored](missing)',
    '.git/note.md': '[ignored](missing)',
  });
  assert.deepEqual(await checkDirectory(root), { files: 1, checked: 0, problems: [] });
});

test('CLI produces JSON and distinguishes broken links from invalid usage', async t => {
  const root = await fixture(t, { 'README.md': '[broken](no-file)' });
  const cli = fileURLToPath(new URL('./cli.js', import.meta.url));
  const broken = spawnSync(process.execPath, [cli, root, '--json'], { encoding: 'utf8' });
  assert.equal(broken.status, 1);
  assert.equal(JSON.parse(broken.stdout).problems.length, 1);
  const invalid = spawnSync(process.execPath, [cli, '--unknown'], { encoding: 'utf8' });
  assert.equal(invalid.status, 2);
});
